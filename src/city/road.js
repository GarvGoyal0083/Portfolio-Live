import * as THREE from 'three';
import { ROAD_POINTS } from './settings.js';

// The road loop as a smooth curve.
// `progress` goes from 0 to 1 for one full lap (0 and 1 are both Home).
export const roadCurve = new THREE.CatmullRomCurve3(
  ROAD_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true, // closed
  'centripetal'
);
roadCurve.arcLengthDivisions = 400;
export const ROAD_LENGTH = roadCurve.getLength();

// Keep progress between 0 and 1, so -0.1 means "just before the end of the lap".
const wrap = (progress) => ((progress % 1) + 1) % 1;

/** An empty result for the two functions below. */
export const makePlace = () => ({
  position: new THREE.Vector3(),
  forward: new THREE.Vector3(),
  outside: new THREE.Vector3(),
  angle: 0,
});

// Two helper points that are used again and again
const before = new THREE.Vector3();
const after = new THREE.Vector3();

/**
 * Where is this point of the lap, which way does the road go, and which way is outside the loop?
 * Code that runs for every picture passes its own `place`, so no new objects are made.
 */
export function getRoadPoint(progress, place = makePlace()) {
  const t = roadCurve.getUtoTmapping(wrap(progress));
  roadCurve.getPoint(t, place.position);
  // the direction from a tiny bit before to a tiny bit after this point
  roadCurve.getPoint(Math.max(t - 0.0001, 0), before);
  roadCurve.getPoint(Math.min(t + 0.0001, 1), after);
  place.forward.copy(after).sub(before).normalize();
  place.outside.set(-place.forward.z, 0, place.forward.x);
  return place;
}

/**
 * A calm version of the same thing, used for the camera and the stops: small bends are
 * smoothed out. `angle` turns an object so its front looks out of the loop, to the camera.
 */
export function getStopFrame(progress, place = makePlace()) {
  roadCurve.getPointAt(wrap(progress), place.position);
  roadCurve.getPointAt(wrap(progress - 0.022), before);
  roadCurve.getPointAt(wrap(progress + 0.022), after);
  place.forward.copy(after).sub(before).normalize();
  place.outside.set(-place.forward.z, 0, place.forward.x);
  place.angle = Math.atan2(-place.forward.z, place.forward.x);
  return place;
}

// 400 points along the road, used for quick "how far is this from the road?" checks.
const samples = Array.from({ length: 400 }, (_, i) => roadCurve.getPointAt(i / 400));

/** Distance from [x, z] to the middle of the road. */
export function distanceToRoad(x, z) {
  let nearest = Infinity;
  for (const p of samples) nearest = Math.min(nearest, (p.x - x) ** 2 + (p.z - z) ** 2);
  return Math.sqrt(nearest);
}

/** Is [x, z] inside the loop? (Counts how often a line to the right crosses the road.) */
export function isInsideLoop(x, z) {
  let inside = false;
  for (let i = 0, j = samples.length - 1; i < samples.length; j = i++) {
    const a = samples[i];
    const b = samples[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

/**
 * Builds a flat strip that follows the road, like a long ribbon.
 * `from` and `to` are distances from the middle of the road (positive = outside the loop).
 * `start` and `end` are progress values, so it can also be a short piece (the dashes).
 */
export function makeStrip(from, to, y, start = 0, end = 1, steps = 300) {
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const { position, outside } = getRoadPoint(start + ((end - start) * i) / steps);
    for (const side of [from, to]) {
      vertices.push(position.x + outside.x * side, y, position.z + outside.z * side);
    }
    if (i < steps) {
      const n = i * 2;
      indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
