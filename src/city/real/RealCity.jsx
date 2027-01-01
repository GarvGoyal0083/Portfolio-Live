import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AtStop } from '../Model.jsx';
import { Flag } from '../models/Campus.jsx';
import { makeStrip, ROAD_LENGTH } from '../road.js';
import { drive } from '../drive.js';
import { keepDrawing } from '../view.js';
import { loadPicture, loadShapes, loadTiles } from './load.js';
import { makeMaterials } from './materials.js';
import { haze, real, secondPartIsReady } from './mood.js';
import places from './places.json';

// The realistic city from Home to Jai Ambey Computer. It was modelled in Blender (see the blender folder)
// and comes in two parts: "home" is needed for the first view, "shop" (with the road to it) is loaded after that.
// If anything is missing or takes too long, the white city from City.jsx is shown instead.

const LONGEST_WAIT = 12; // seconds for the first part
const HOME_ENDS = 0.265; // from this point of the lap on, nothing of the first part can be seen

const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Slow or small devices, and visitors who want to save data, get the simple white city. */
function isWeak(gl) {
  const { hardwareConcurrency = 4, deviceMemory = 4, connection } = navigator;
  return (
    hardwareConcurrency < 4 ||
    deviceMemory < 3 ||
    Boolean(connection?.saveData) ||
    gl.capabilities.maxTextureSize < 4096 ||
    typeof DecompressionStream === 'undefined'
  );
}

/** Tells every leaf card of a tree on which side of the tree it is (see LEAVES in materials.js). */
function markSides({ geometry }) {
  const { index, attributes: { position } } = geometry;
  geometry.computeBoundingBox();
  const middle = geometry.boundingBox.getCenter(new THREE.Vector3());
  // the corners of one card are connected by its triangles
  const card = Array.from({ length: position.count }, (_, i) => i);
  const find = (i) => (card[i] === i ? i : (card[i] = find(card[i])));
  for (let i = 0; i < index.count; i += 3) {
    for (const k of [1, 2]) card[find(index.getX(i + k))] = find(index.getX(i));
  }
  const sums = card.map(() => new THREE.Vector4());
  const point = new THREE.Vector3();
  card.forEach((_, i) => {
    point.fromBufferAttribute(position, i).sub(middle);
    sums[find(i)].add(new THREE.Vector4(point.x, point.y, point.z, 1));
  });
  const outwards = new Float32Array(card.flatMap((_, i) => sums[find(i)].clone().divideScalar(sums[find(i)].w).toArray().slice(0, 3)));
  geometry.setAttribute('outwards', new THREE.BufferAttribute(outwards, 3));
}

/** One shape, drawn at many places in a single step. */
function copies(shape, material, count, place) {
  const mesh = new THREE.InstancedMesh(shape.geometry.clone(), material, count);
  const shade = new Float32Array(count * 3);
  const helper = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const light = place(helper, i);
    helper.updateMatrix();
    mesh.setMatrixAt(i, matrix.multiplyMatrices(helper.matrix, shape.matrixWorld));
    shade.set(light, i * 3);
  }
  mesh.geometry.setAttribute('shade', new THREE.InstancedBufferAttribute(shade, 3));
  mesh.computeBoundingSphere();
  return mesh;
}

/** A tuft of dry grass: an upright rectangle, 1 m wide, with its picture from the sheet. */
function makeTuft() {
  const [x, y, width, height] = places.grassPicture;
  const [left, right, top, bottom] = [x, x + width, y, y + height].map((v) => v / 2048);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 0.47, 0, -0.5, 0.47, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([left, bottom, right, bottom, right, top, left, top], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return new THREE.Mesh(geometry);
}

/** The ground: reaches far beyond its picture, there it is plain sand in the haze. */
function makeSoil(from, height) {
  const to = 400;
  const geometry = new THREE.BufferGeometry();
  const corners = [[from, to], [to, to], [to, -to], [from, -to]];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([x, z]) => [x, height, z]), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flat(), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

// The ground is drawn last and from top to bottom: what is hidden behind something else costs nothing then.
const ORDER = { road: 1, path: 1, shopSoil: 2, homeSoil: 3 };

/** Loads one part of the city. `shared` = what both parts need. The result is a list of meshes. */
async function loadPart(name, isPhone, shared) {
  const isHome = name === 'home';
  const [[tiles, sheet], shapes, light, ground, letters] = await Promise.all([
    shared.pictures,
    loadShapes(name, isPhone),
    loadPicture(`${name}-light`, isPhone, { sharp: false }),
    loadPicture(`${name}-ground`, isPhone, { soft: true }),
    isHome && loadPicture('letters-light', isPhone, { sharp: false }),
  ]);
  for (const key in shapes) {
    if (!key.startsWith('tree')) continue;
    if (key.endsWith('leaf')) markSides(shapes[key]);
    shared.trees[key] = shapes[key];
  }

  const reveal = { value: isHome ? 1 : 0 };
  const materials = makeMaterials({ tiles, sheet, reveal, light, ground, letters, area: places.ground[name], isHome });
  const meshes = [];
  for (const key in shapes) {
    if (key.startsWith('tree')) continue;
    const mesh = shapes[key];
    mesh.material = materials[key];
    meshes.push(mesh);
  }
  const soil = new THREE.Mesh(makeSoil(isHome ? -400 : places.ground.shop[0], isHome ? 0 : 0.006), materials.soil);
  soil.name = `${name}Soil`;
  meshes.push(soil);

  for (const kind of [0, 1, 2]) {
    const here = places.trees.filter((tree) => tree[5] === kind && tree[7] === (isHome ? 0 : 1));
    if (!here.length) continue;
    for (const part of ['bark', 'leaf']) {
      const mesh = copies(shared.trees[`tree${kind}-${part}`], materials[part], here.length, (o, i) => {
        const [x, y, z, size, turn, , light] = here[i];
        o.position.set(x, y, z);
        o.rotation.y = turn;
        o.scale.setScalar(size);
        return [light, light, light];
      });
      meshes.push(mesh);
    }
  }

  const tufts = places[`${name}Grass`].filter((_, i) => !isPhone || i % 2); // phones get half of them
  meshes.push(
    copies(shared.tuft, materials.grass, tufts.length, (o, i) => {
      const [x, y, z, size, turn, ...light] = tufts[i];
      o.position.set(x, y, z);
      o.rotation.y = turn;
      o.scale.setScalar(size);
      return [1.5, 1.35, 1].map((tint, k) => tint * light[k] ** 2);
    })
  );

  for (const mesh of meshes) {
    mesh.renderOrder = ORDER[mesh.name] ?? 0;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false; // nothing here ever moves
  }
  return { meshes, reveal, textures: [light, ground, letters].filter(Boolean) };
}

/** Catches the live shadow of the red car. Only the piece of road around the car is drawn. */
function CarShadow() {
  const ref = useRef();
  const LENGTH = 0.34; // of the lap, a bit more than the realistic part
  const START = -0.07; // the car arrives from before Home
  const STEPS = Math.round((LENGTH - START) * ROAD_LENGTH * 2); // one step is half a metre
  const strips = useMemo(
    // [from, to, height]: the lane of the car, the kerb, the footpath
    () => [[-2.53, 1.2, 0.036], [-2.75, -2.53, 0.205], [-4.24, -2.75, 0.171]].map(([from, to, y]) => makeStrip(from, to, y, START, LENGTH, STEPS)),
    [STEPS]
  );
  const material = useMemo(() => new THREE.ShadowMaterial({ color: '#1C1410', fog: false }), []);
  useFrame(() => {
    ref.current.visible = real.shown;
    if (!real.shown) return;
    const step = Math.round(((drive.car - START) / (LENGTH - START)) * STEPS);
    for (const strip of strips) strip.setDrawRange(Math.max(step - 10, 0) * 6, 20 * 6);
    material.opacity = 0.62 * (1 - THREE.MathUtils.smoothstep(40, ...haze.hazeRange.value)); // it disappears in thick haze
  });
  return (
    <group ref={ref}>
      {strips.map((geometry, i) => (
        <mesh key={i} geometry={geometry} receiveShadow renderOrder={2} frustumCulled={false}>
          <primitive object={material} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

/**
 *   start     = the first view is on the screen, so the second part can be loaded
 *   onDecided = called with true when the first part is there, or with false for the white city
 */
export default function RealCity({ isPhone, start, onDecided }) {
  const { gl } = useThree();
  const group = useMemo(() => new THREE.Group(), []);
  const firstPart = useMemo(() => new THREE.Group(), []);
  const shared = useRef({ trees: {}, tuft: makeTuft() }).current;
  const growing = useRef(null); // the second part while it comes out of the haze

  useEffect(() => {
    group.add(firstPart);
    if (isWeak(gl)) return onDecided(false);
    let open = true;
    const decide = (answer) => {
      if (open) onDecided(answer);
      open = false;
    };
    const timer = setTimeout(() => decide(false), LONGEST_WAIT * 1000);
    const first = async () => {
      // the pictures for both parts and the shapes of the first part are asked for at the same time
      shared.pictures = Promise.all([loadTiles(isPhone), loadPicture('sheet', isPhone, { color: true })]);
      return loadPart('home', isPhone, shared);
    };
    first()
      .then((part) => {
        if (!open) return;
        firstPart.add(...part.meshes);
        real.ready = true;
        decide(true);
      })
      .catch(() => decide(false));
    return () => {
      open = false;
      clearTimeout(timer);
      real.ready = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The second part: in small steps, so the drive stays smooth meanwhile.
  useEffect(() => {
    if (!start || !real.ready) return;
    let cancelled = false;
    const add = async () => {
      const part = await loadPart('shop', isPhone, shared);
      for (const texture of part.textures) {
        await pause();
        if (cancelled) return;
        gl.initTexture(texture);
      }
      growing.current = { ...part, waiting: [...part.meshes] };
      keepDrawing();
    };
    add().catch(() => {}); // then the white city starts soon after Home (see mood.js)
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  useFrame((_, delta) => {
    group.visible = real.shown;
    firstPart.visible = drive.progress < HOME_ENDS;
    const part = growing.current;
    if (!part) return;
    keepDrawing();
    if (part.waiting.length) {
      group.add(part.waiting.pop()); // one shape per picture
      return;
    }
    part.reveal.value = Math.min(part.reveal.value + Math.min(delta, 0.05) / 1.2, 1);
    if (part.reveal.value < 1) return;
    growing.current = null;
    secondPartIsReady();
  });

  return (
    <>
      <primitive object={group} />
      <CarShadow />
      <OnlyInRealCity>
        <AtStop id="about">
          <Flag />
        </AtStop>
      </OnlyInRealCity>
    </>
  );
}

function OnlyInRealCity({ children }) {
  const ref = useRef();
  useFrame(() => (ref.current.visible = real.shown));
  return <group ref={ref}>{children}</group>;
}
