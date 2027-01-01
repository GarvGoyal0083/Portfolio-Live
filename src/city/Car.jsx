import { useEffect, useMemo, useRef } from 'react';
import { invalidate, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS, LANE_OFFSET } from './settings.js';
import { getRoadPoint, makePlace, ROAD_LENGTH } from './road.js';
import { keepDrawing } from './view.js';
import { drive } from './drive.js';
import { lightTheCar, real } from './real/mood.js';
import { loadRedCar, moveRealCar, useRealCars } from './realCar.js';

const WHEEL_RADIUS = 0.34;
const WHEEL_X = 1.0; // how far the wheels are from the middle of the car

// Cuts a side view (a flat shape) out of thick material: `width` is the width of the car.
function sideView(shape, width, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    curveSegments: 10,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  });
  return geometry.translate(0, 0, -(width - bevel * 2) / 2);
}

// The car seen from the side. The front points to +x.
function makeBody() {
  const s = new THREE.Shape();
  const y = 0.3;
  s.moveTo(-1.62, y);
  s.lineTo(-WHEEL_X - 0.42, y);
  s.absarc(-WHEEL_X, y, 0.42, Math.PI, 0, true); // rear wheel arch
  s.lineTo(WHEEL_X - 0.42, y);
  s.absarc(WHEEL_X, y, 0.42, Math.PI, 0, true); // front wheel arch
  s.lineTo(1.66, y);
  s.quadraticCurveTo(1.74, 0.66, 1.5, 0.74); // nose
  s.quadraticCurveTo(1.1, 0.88, 0.68, 0.92); // bonnet
  s.lineTo(-1.5, 0.96);
  s.quadraticCurveTo(-1.72, 0.92, -1.62, y); // tail
  return sideView(s, 1.5, 0.08);
}
function makeCabin(inset, width, top) {
  const s = new THREE.Shape();
  s.moveTo(-1.38 + inset, 0.9);
  s.quadraticCurveTo(-1.2 + inset, top, -0.78, top);
  s.lineTo(-0.02, top);
  s.quadraticCurveTo(0.3 - inset, top - 0.02, 0.86 - inset, 0.9);
  s.closePath();
  return sideView(s, width, 0.07);
}

const WHEELS = [
  [-WHEEL_X, 0.66],
  [-WHEEL_X, -0.66],
  [WHEEL_X, 0.66],
  [WHEEL_X, -0.66],
];
const makeTyre = () => new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.26, 20).rotateX(Math.PI / 2);
const makeRim = () => new THREE.CylinderGeometry(0.19, 0.19, 0.28, 12).rotateX(Math.PI / 2);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** The shapes of the car, one per colour. The wheels are already in place (for parked cars). */
export function makeCarShapes() {
  const inPlace = (shape) => mergeGeometries(WHEELS.map(([x, z]) => shape.clone().translate(x, WHEEL_RADIUS, z)));
  return {
    paint: mergeGeometries([makeBody(), box(0.92, 0.07, 1.16, -0.42, 1.44, 0).toNonIndexed()]),
    glass: makeCabin(0.06, 1.24, 1.42),
    lights: mergeGeometries([box(0.08, 0.14, 0.34, 1.62, 0.64, 0.48), box(0.08, 0.14, 0.34, 1.62, 0.64, -0.48)]),
    tyres: inPlace(makeTyre()),
    rims: inPlace(makeRim()),
  };
}

/** A car that can drive. `wheelsRef` gives access to the four wheels, so they can turn. */
export function CarModel({ color = COLORS.red, wheelsRef }) {
  const parts = useMemo(() => ({ ...makeCarShapes(), tyre: makeTyre(), rim: makeRim() }), []);
  return (
    <>
      <mesh geometry={parts.paint} castShadow receiveShadow>
        <meshLambertMaterial
          color={color}
          emissive={color === COLORS.red ? COLORS.red : '#000000'}
          emissiveIntensity={0.15}
          fog={color !== COLORS.red} // my car can always be seen, also in the thick haze (see real/mood.js)
        />
      </mesh>
      <mesh geometry={parts.glass} castShadow>
        <meshStandardMaterial color={COLORS.glass} roughness={0.3} />
      </mesh>
      <mesh geometry={parts.lights}>
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <group ref={wheelsRef}>
        {WHEELS.map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, WHEEL_RADIUS, z]}>
            <mesh geometry={parts.tyre} castShadow>
              <meshLambertMaterial color={COLORS.tyre} />
            </mesh>
            <mesh geometry={parts.rim}>
              <meshLambertMaterial color="#E6E8EB" />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

const place = makePlace(); // used again for every picture

/** Puts a car on the left lane at this point of the lap. `shift` moves it to the other side. */
export function placeOnRoad(car, progress, shift = 0) {
  const { position, forward, outside } = getRoadPoint(progress, place);
  car.position.copy(position).addScaledVector(outside, shift - LANE_OFFSET);
  car.rotation.y = Math.atan2(-forward.z, forward.x);
}

const PARKED = 1.5; // metres: the car stops a little after the middle of each stop
const ARRIVAL_DISTANCE = 26; // when the page opens it drives in from this far away ...
const ARRIVAL_SECONDS = 2.8; // ... in this time

/**
 * My red car. It arrives when the page opens, and after that it follows the scroll.
 * While the detailed model from realCar.js is missing, the simple car drives.
 */
export default function Car({ start, reducedMotion }) {
  const [realCar] = useRealCars(loadRedCar);
  const car = useRef();
  const wheels = useRef();
  const time = useRef(0);

  // Ask for the first picture of the arrival, and for a new one when the detailed car is there.
  // After that, the car keeps the drawing going itself.
  useEffect(() => {
    if (start) invalidate();
  }, [start, realCar]);

  useFrame((_, delta) => {
    if (start) time.current += Math.min(delta, 0.05);
    const t = reducedMotion ? 1 : Math.min(time.current / ARRIVAL_SECONDS, 1);
    if (start && t < 1) keepDrawing(); // still arriving
    const remaining = ARRIVAL_DISTANCE * (1 - t) ** 3; // fast first, then braking gently

    const metres = drive.progress * ROAD_LENGTH + PARKED - remaining;
    drive.car = metres / ROAD_LENGTH;
    placeOnRoad(car.current, drive.car);
    if (real.shown) lightTheCar(car.current.position);
    if (realCar) {
      if (moveRealCar(realCar, metres, delta, reducedMotion)) keepDrawing();
    } else {
      // turn the wheels as far as the car has driven
      for (const wheel of wheels.current.children) wheel.rotation.z = -metres / WHEEL_RADIUS;
    }
  });

  return (
    <group ref={car}>
      {realCar ? <primitive object={realCar.model} /> : <CarModel wheelsRef={wheels} />}
    </group>
  );
}
