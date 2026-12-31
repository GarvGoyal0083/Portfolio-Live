import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS, LANE_OFFSET } from './settings.js';
import { getRoadPoint, ROAD_LENGTH } from './road.js';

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

/** The small red car. Its model is built from a few cut-out shapes. */
export function CarModel({ color = COLORS.red, wheelsRef }) {
  const parts = useMemo(() => {
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const roof = box(0.92, 0.07, 1.16, -0.42, 1.44, 0);
    return {
      paint: mergeGeometries([makeBody(), roof.toNonIndexed()]),
      glass: makeCabin(0.06, 1.24, 1.42),
      lights: mergeGeometries([
        box(0.08, 0.14, 0.34, 1.62, 0.64, 0.48),
        box(0.08, 0.14, 0.34, 1.62, 0.64, -0.48),
      ]),
      tyre: new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.26, 24).rotateX(Math.PI / 2),
      rim: new THREE.CylinderGeometry(0.19, 0.19, 0.28, 20).rotateX(Math.PI / 2),
    };
  }, []);

  return (
    <>
      <mesh geometry={parts.paint} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh geometry={parts.glass} castShadow>
        <meshStandardMaterial color={COLORS.glass} roughness={0.3} />
      </mesh>
      <mesh geometry={parts.lights}>
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <group ref={wheelsRef}>
        {[
          [-WHEEL_X, 0.66],
          [-WHEEL_X, -0.66],
          [WHEEL_X, 0.66],
          [WHEEL_X, -0.66],
        ].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, WHEEL_RADIUS, z]}>
            <mesh geometry={parts.tyre} castShadow>
              <meshStandardMaterial color={COLORS.tyre} roughness={0.9} />
            </mesh>
            <mesh geometry={parts.rim}>
              <meshStandardMaterial color="#E6E8EB" roughness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

const PARKED = 1.5 / ROAD_LENGTH; // the parking spot in front of the letters
const ARRIVAL_DISTANCE = 26; // it drives in from this far away ...
const ARRIVAL_SECONDS = 2.8; // ... in this time

/** My car on the road. When the page opens it drives up to GARV and stops. */
export default function Car({ start, reducedMotion }) {
  const car = useRef();
  const wheels = useRef();
  const time = useRef(0);

  useFrame((_, delta) => {
    if (start) time.current += Math.min(delta, 0.05);
    const t = reducedMotion ? 1 : Math.min(time.current / ARRIVAL_SECONDS, 1);
    const remaining = ARRIVAL_DISTANCE * (1 - t) ** 3; // fast first, then braking gently

    const { position, forward, outside } = getRoadPoint(PARKED - remaining / ROAD_LENGTH);
    car.current.position.copy(position).addScaledVector(outside, -LANE_OFFSET);
    car.current.rotation.y = Math.atan2(-forward.z, forward.x);
    // turn the wheels as far as the car has driven
    for (const wheel of wheels.current.children) wheel.rotation.z = remaining / WHEEL_RADIUS;
  });

  return (
    <group ref={car}>
      <CarModel wheelsRef={wheels} />
    </group>
  );
}
