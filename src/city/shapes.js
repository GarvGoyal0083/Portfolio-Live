import * as THREE from 'three';

// Building blocks for the models. In all of them `y` is the BOTTOM of the shape, so things are
// easy to stack: something that stands on the ground has y = 0.

/** A box: width, height, depth, then its place. `turn` rotates it around the vertical axis. */
export const box = (w, h, d, x, y, z, turn = 0) =>
  new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y + h / 2, z);

/** A cylinder. Give a different `topRadius` for a cone or a cup. */
export const tube = (radius, h, x, y, z, topRadius = radius, sides = 20) =>
  new THREE.CylinderGeometry(topRadius, radius, h, sides).translate(x, y + h / 2, z);

export const ball = (radius, x, y, z) => new THREE.SphereGeometry(radius, 16, 12).translate(x, y + radius, z);

/** A thin bar between two points [x, y, z], for ropes, poles and legs. */
export function bar(from, to, thickness = 0.1) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const geometry = new THREE.CylinderGeometry(thickness / 2, thickness / 2, a.distanceTo(b), 8);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return geometry.applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray());
}

/** A simple person, about one floor high. */
export const person = (x, z, y = 0) => [
  tube(0.2, 0.75, x, y, z, 0.15, 10), // legs and body
  ball(0.17, x, y + 0.72, z),
];

/** A bench for parks and gardens. */
export const bench = (x, z, turn = 0) => [box(1.5, 0.1, 0.5, x, 0.35, z, turn), box(1.2, 0.35, 0.3, x, 0, z, turn)];

/**
 * A building with floor lines and rows of windows on the front and back.
 * Returns parts by colour: { building, slab, window }.
 */
export function house({ width, floors, depth, x, z, floorHeight = 1.35, columns = Math.round(width / 1.7), y = 0 }) {
  const height = floors * floorHeight;
  const building = [box(width, height, depth, x, y, z)];
  const slab = [];
  const window = [];
  for (let f = 0; f <= floors; f++) slab.push(box(width + 0.36, 0.2, depth + 0.36, x, y + f * floorHeight - 0.1, z));
  const step = width / columns;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < columns; c++) {
      const wx = x - width / 2 + step * (c + 0.5);
      window.push(box(step * 0.56, floorHeight * 0.5, depth + 0.08, wx, y + f * floorHeight + floorHeight * 0.32, z));
    }
  }
  return { building, slab, window };
}

/** Puts several { colour: [shapes] } objects together into one. */
export function combine(...groups) {
  const all = {};
  for (const group of groups) {
    for (const [colour, shapes] of Object.entries(group)) {
      all[colour] = [...(all[colour] ?? []), ...shapes];
    }
  }
  return all;
}
