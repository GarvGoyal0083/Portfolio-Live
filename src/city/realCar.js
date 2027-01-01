import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { COLORS } from './settings.js';
import { getRoadPoint, makePlace, ROAD_LENGTH } from './road.js';
import redCarAddress from './car.glb?url';
import policeCarAddress from './police.glb?url';

// The detailed cars: my red car and the two police cars. The shapes come from car.glb and
// police.glb, the colours and the movement from this file. The front points to +x. Until they are
// loaded, or if they can't be loaded, the simple cars from Car.jsx drive instead.

// Sizes in metres. They have to fit both models.
const WHEEL_RADIUS = 0.264;
const WHEEL_X = 1.098; // from the middle of the car to the front and rear wheels
const WHEEL_Z = { red: 0.67, police: 0.621 }; // ... and to the left and right wheels
const ROAD_HEIGHT = 0.03; // the road lies this high, so the tyres stand exactly on it

// Movement
const STEERING = 2.2; // the front wheels turn this much more than needed, so you can see it
const MAX_STEERING = 0.45; // all angles are in radians: 0.1 is about 6 degrees
const MAX_LEAN = 0.04; // to the side in bends
const MAX_DIP = 0.022; // nose down when braking

// What the glossy parts reflect: a "photo studio" with a dark floor, a grey sky and bright lamps.
// It is a small program for the graphics card. `direction` is where the reflection comes from, and
// the result is how bright the studio is there. Only the car uses it, so the white city stays matte.
// (three.js can also make reflections from a picture, but preparing that froze the page for 0.1 s.)
const STUDIO = /* glsl */ `
  uniform float shine;

  // a lamp: 1 inside the rectangle, 0 outside, with soft edges
  float lamp(vec2 point, vec2 middle, vec2 size, float soft) {
    vec2 edge = 1.0 - smoothstep(size - soft, size + soft, abs(point - middle));
    return edge.x * edge.y;
  }

  vec3 studio(vec3 direction, float roughness) {
    vec3 d = normalize(inverseTransformDirection(direction, viewMatrix));
    float soft = 1.2 + roughness * 12.0;
    float light = mix(0.1, 0.34, smoothstep(-0.03, 0.03, d.y)); // floor, and a light strip above it
    light = mix(light, 0.17, smoothstep(0.05, 0.16, d.y)); // sky
    if (d.y > 0.0) {
      light += 4.0 * lamp(d.xz / d.y * 16.0, vec2(0.0, 5.0), vec2(8.0, 2.5), soft); // above
      light += 3.5 * lamp(d.xy / max(abs(d.z), 0.01) * 22.0, vec2(0.0, 8.0), vec2(17.0, 1.5), soft); // left, right
      light += 2.2 * lamp(d.zy / max(abs(d.x), 0.01) * 24.0, vec2(0.0, 9.0), vec2(2.5, 4.0), soft); // front, back
    }
    return vec3(light * shine);
  }
`;
const ADD_REFLECTIONS = /* glsl */ `
  #include <lights_fragment_maps>
  radiance += studio(reflect(-geometryViewDir, geometryNormal), material.roughness);
  iblIrradiance += vec3(0.9 * shine); // soft light from all sides
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += studio(reflect(-geometryViewDir, geometryClearcoatNormal), material.clearcoatRoughness);
  #endif
`;

/** A material that reflects the studio. `shine` is how strong the reflections are. */
function glossy(Material, { shine = 1, ...settings }) {
  const material = new Material(settings);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.shine = { value: shine };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${STUDIO}\nvoid main() {`)
      .replace('#include <lights_fragment_maps>', ADD_REFLECTIONS);
  };
  return material;
}

/** One material for each name that is used in car.glb and police.glb. */
function makeMaterials() {
  const simple = (settings) => glossy(THREE.MeshStandardMaterial, settings);
  return {
    // A bit darker than our red, because the light and the reflections make it brighter again.
    paint: glossy(THREE.MeshPhysicalMaterial, {
      color: '#BB0600',
      roughness: 0.65,
      specularIntensity: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      shine: 0.9,
      emissive: COLORS.red,
      emissiveIntensity: 0.04,
    }),
    glass: simple({ color: '#0B0D11', roughness: 0.04, transparent: true, opacity: 0.62, shine: 1.5 }),
    dark: simple({ color: '#15171B', roughness: 0.55, shine: 0.45 }),
    metal: simple({ color: '#A3A8B0', roughness: 0.28, metalness: 0.9, shine: 1.5 }),
    light: simple({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.75, roughness: 0.2 }),
    brake: simple({ color: '#5A0604', emissive: '#FF5140', emissiveIntensity: 0, roughness: 0.15 }),
    plate: simple({ color: '#F7F8F9', roughness: 0.5, shine: 0.5 }),
    rubber: simple({ color: '#1A1C20', roughness: 0.9, shine: 0.35 }),
    blue: simple({ color: '#2A5596', emissive: '#3D7BE0', emissiveIntensity: 0.2, roughness: 0.15 }), // light bar
  };
}

// Only these throw a shadow. The other parts would cost time, and nobody would see a difference.
const WITH_SHADOW = ['paint', 'rubber'];

/** Puts a car together from the parts of a model file. */
function buildCar(scene, materials, wheelZ) {
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { name } = mesh.userData;
    mesh.material = materials[name];
    mesh.castShadow = WITH_SHADOW.includes(name);
    mesh.receiveShadow = name !== 'glass';
  });

  const model = new THREE.Group();
  model.position.y = ROAD_HEIGHT;
  const body = new THREE.Group(); // leans and dips, while the wheels stay on the road
  body.add(scene.getObjectByName('body'));
  model.add(body);

  // The file has one wheel. Put a copy on each corner: steering > rolling > wheel.
  const wheel = scene.getObjectByName('wheel');
  const steering = [];
  const rolling = [];
  for (const x of [WHEEL_X, -WHEEL_X]) {
    for (const z of [wheelZ, -wheelZ]) {
      const steer = new THREE.Group();
      const roll = new THREE.Group();
      const side = new THREE.Group();
      steer.position.set(x, WHEEL_RADIUS, z);
      if (z < 0) side.rotation.y = Math.PI; // the nice side of the rim looks outwards
      side.add(wheel.clone());
      roll.add(side);
      steer.add(roll);
      model.add(steer);
      rolling.push(roll);
      if (x > 0) steering.push(steer);
    }
  }
  return {
    model,
    body,
    steering,
    rolling,
    brake: materials.brake,
    // what it is doing right now (see moveRealCar)
    now: { metres: null, speed: 0, change: 0, braking: true, steer: 0, lean: 0, dip: 0, glow: 1 },
  };
}

/** Loads a model file and remembers which material each part needs. */
async function loadModel(address) {
  const { scene } = await new GLTFLoader().loadAsync(address);
  scene.traverse((mesh) => {
    if (mesh.isMesh) mesh.userData = { name: mesh.material.name };
  });
  return scene;
}

/** My red car, in a list. Fails (rejects) if the model file is missing. */
export async function loadRedCar() {
  const materials = makeMaterials();
  // It can always be seen, also in the thick haze between the two cities (see real/mood.js).
  for (const name in materials) materials[name].fog = false;
  return [buildCar(await loadModel(redCarAddress), materials, WHEEL_Z.red)];
}

/** Both police cars. They share one model, so the graphics card only gets the shapes once. */
export async function loadPoliceCars() {
  const scene = await loadModel(policeCarAddress);
  const materials = makeMaterials();
  materials.paint.color.set('#E4E7EB');
  materials.paint.emissive.set('#000000');
  // Each car has its own brake lights. Everything else is shared.
  return [scene, scene.clone()].map((copy) =>
    buildCar(copy, { ...materials, brake: makeMaterials().brake }, WHEEL_Z.police)
  );
}

/**
 * Gives you the cars from one of the two functions above as soon as they can be shown without a
 * hiccup. Before that, and if the file is missing, the list is empty: then show the simple car.
 */
export function useRealCars(load) {
  const { gl, scene, camera } = useThree();
  const [cars, setCars] = useState([]);
  useEffect(() => {
    let cancelled = false;
    load()
      .then(async (loaded) => {
        for (const car of loaded) await gl.compileAsync(car.model, camera, scene);
        if (!cancelled) setCars(loaded);
      })
      .catch(() => {}); // the simple car just stays
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, load]);
  return cars;
}

const clamp = THREE.MathUtils.clamp;
const ahead = makePlace(); // used again for every picture
const behind = makePlace();

/** How strong is the bend here? 0 = straight on, 0.05 = a circle of 20 metres. Left is positive. */
function getBend(metres) {
  const a = getRoadPoint((metres + WHEEL_X) / ROAD_LENGTH, ahead).forward;
  const b = getRoadPoint((metres - WHEEL_X) / ROAD_LENGTH, behind).forward;
  return (b.z * a.x - b.x * a.z) / (2 * WHEEL_X);
}

/**
 * Called for every picture: turns the wheels, steers, leans, dips and switches the brake lights.
 * `metres` is how far the car has driven. Returns true while something still moves.
 */
export function moveRealCar(car, metres, delta, reducedMotion) {
  const { now } = car;
  // Visitors who want less movement: a parked car with its brake lights on.
  if (reducedMotion) {
    car.brake.emissiveIntensity = 1.15;
    return false;
  }

  const seconds = Math.max(delta, 0.001);
  const driven = now.metres === null ? 0 : metres - now.metres;
  now.metres = metres;
  // More than 8 metres between two pictures is a jump (after Services), not driving.
  const speed = Math.abs(driven) > 8 ? 0 : driven / seconds;
  const soft = 1 - Math.exp(-7 * Math.min(seconds, 0.05)); // move a part of the way each time
  const change = clamp((Math.abs(speed) - Math.abs(now.speed)) / seconds, -60, 60);
  now.change += (change - now.change) * soft;
  now.speed = speed;

  // The brake lights: on when it gets slower and while it stands, off when it drives on.
  const standing = Math.abs(speed) < 0.4;
  if (standing || now.change < -4) now.braking = true;
  else if (now.change > -1) now.braking = false;

  const bend = getBend(metres);
  const force = bend * speed * speed; // pushes the car to the outside of the bend
  const goal = {
    steer: clamp(Math.atan(bend * 2 * WHEEL_X) * STEERING, -MAX_STEERING, MAX_STEERING),
    lean: MAX_LEAN * Math.tanh(force / 8),
    dip: standing ? 0 : MAX_DIP * Math.tanh(-now.change / 14),
    glow: now.braking ? 1 : 0,
  };
  let moving = false;
  for (const name in goal) {
    const missing = goal[name] - now[name];
    if (Math.abs(missing) < 0.0005) now[name] = goal[name];
    else {
      now[name] += missing * soft;
      moving = true;
    }
  }

  for (const wheel of car.rolling) wheel.rotation.z = -metres / WHEEL_RADIUS;
  for (const wheel of car.steering) wheel.rotation.y = now.steer;
  car.body.rotation.x = now.lean;
  car.body.rotation.z = -now.dip;
  car.brake.emissiveIntensity = now.glow * 1.15;
  return moving;
}
