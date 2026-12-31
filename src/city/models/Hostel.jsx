import { useRef } from 'react';
import * as THREE from 'three';
import { AtStop, Model, useMovement } from '../Model.jsx';
import { ball, bar, box, combine, house, person, tube } from '../shapes.js';

const FLOOR = 1.9; // hostel floors are a bit higher, so the details are easy to see
const WALL = -13.95; // z of the front wall
const ESCAPE = { x: -1.55, floor: 3 }; // the window of the escape (floor 0 = ground floor)

// Hostel Escape: a 5-floor hostel with balconies. From one red window hangs a rope of bedsheets.
const makeHostel = () => {
  const y = ESCAPE.floor * FLOOR;
  // The rope: sheets tied together, each one a bit narrower at the knots and hanging a bit skewed.
  const sheets = Array.from({ length: 6 }, (_, i) => {
    const sway = Math.sin(i * 1.1) * 0.16;
    return {
      sheet: box(1.0 - (i % 2) * 0.1, 0.92, 0.12, 0, 0, 0)
        .rotateZ(Math.sin(i * 1.7) * 0.13)
        .translate(ESCAPE.x + sway, y + 0.35 - (i + 1) * 0.98, WALL + 0.55 + i * 0.09),
      knot: ball(0.2, ESCAPE.x + sway * 0.8, y + 0.2 - i * 0.98, WALL + 0.5 + i * 0.09),
    };
  });
  const balconies = [1, 2, 3, 4].flatMap((floor) =>
    [-6.2, 4.65].map((x) => [
      box(3.6, 0.14, 1.3, x, floor * FLOOR - 0.05, WALL + 0.65),
      box(3.6, 0.75, 0.1, x, floor * FLOOR, WALL + 1.25),
    ])
  );
  return combine(house({ width: 15.5, floors: 5, depth: 8, x: 0, z: WALL - 4, floorHeight: FLOOR, columns: 10 }), {
    slab: [
      ...balconies,
      box(3, 0.2, 1.8, 1.6, 2.1, WALL + 0.9), // roof over the door
      box(9.5, 0.45, 0.3, -6.6, 0, -4.6), // low garden wall with a gap for the gate
      box(6.5, 0.45, 0.3, 7.4, 0, -4.6),
      ...sheets.filter((_, i) => i % 2).map((s) => s.sheet),
      ...sheets.map((s) => s.knot),
      tube(0.8, 1.4, 4.5, 5 * FLOOR, WALL - 5), // water tanks
      tube(0.8, 1.4, 6.4, 5 * FLOOR, WALL - 5),
    ],
    window: [box(1.5, 2, 0.12, 1.6, 0, WALL + 0.05)], // front door
    yard: [box(17, 0.04, 8.8, 0, 0.01, -9.4)], // the dark yard, so the torch light is visible
    red: [box(1.5, 1.35, 0.2, ESCAPE.x, y + 0.42, WALL + 0.04)], // the open window

    grey: [
      ...sheets.filter((_, i) => !(i % 2)).map((s) => s.sheet), // every second sheet is grey
      box(1.8, 0.12, 0.4, ESCAPE.x, y + 0.34, WALL + 0.12), // window sill
      bar([-1.7, 0, -4.6], [-1.7, 1.1, -4.6], 0.2), // gate posts
      bar([4, 0, -4.6], [4, 1.1, -4.6], 0.2),
    ],
    building: [...person(ESCAPE.x + 0.45, WALL + 1.5)], // the one who made it down
  });
};

const makeWarden = () => ({
  glass: [tube(0.3, 1.15, 0, 0, 0, 0.22, 12), box(0.5, 0.1, 0.5, 0, 1.52, 0)], // uniform and cap
  slab: [ball(0.23, 0, 1.12, 0)],
  grey: [bar([0, 0.9, 0], [-0.7, 0.85, 0], 0.13)], // arm with the torch
});

/** The warden walks up and down the yard. The torch light swings around the end of the rope. */
function Warden() {
  const warden = useRef();
  // 7 metres: with the light of the torch
  useMovement('hostel-escape', warden, 7, (time) => {
    warden.current.position.x = 4.3 + Math.sin(time * 0.35) * 1.6;
    warden.current.rotation.y = -0.3 + Math.sin(time * 0.35 * 2.1) * 0.22;
  });
  const LENGTH = 5.6;
  return (
    <group ref={warden} position={[4.3, 0, -9]}>
      <Model make={makeWarden} />
      {/* the light: a see-through cone from the torch, and the bright spot on the ground */}
      <mesh position={[-0.7 - LENGTH / 2, 0.83, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.95, LENGTH, 32, 1, true]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[-4.6, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.1, 1.2, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={1} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function Hostel() {
  return (
    <AtStop id="hostel-escape">
      <Model make={makeHostel} />
      <Warden />
    </AtStop>
  );
}
