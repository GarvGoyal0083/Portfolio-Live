import * as THREE from 'three';
import { getStop } from '../stops.js';
import { makeTorchMaterials } from './materials.js';

// The guard of the hostel. He walks up and down the yard, and his torch shines around the end of the rope.

const TORCH = new THREE.Vector3(-0.69, 0.86, 0.14); // where the light starts (he stands at 0, 0 and looks to -x)
const SPOT = new THREE.Vector3(-5.1, 0.05, 0.1); // the middle of the bright place on the ground

/** A cone from the torch to the ground. */
function makeBeam() {
  const length = TORCH.distanceTo(SPOT);
  const cone = new THREE.CylinderGeometry(0.04, 0.95, length, 28, 1, true); // the thin end is at the top
  cone.translate(0, -length / 2, 0);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), SPOT.clone().sub(TORCH).normalize());
  return cone.applyQuaternion(turn).translate(...TORCH);
}

/** `geometry` and `matrix` come from the file of this part, `material` is the one for small things. */
export function makeGuard(geometry, matrix, material, reveal) {
  const light = makeTorchMaterials(reveal);
  const body = new THREE.Mesh(geometry, material);
  body.applyMatrix4(matrix);
  const beam = new THREE.Mesh(makeBeam(), light.beam);
  beam.renderOrder = 7;
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2).scale(2.2, 1, 1.25), light.spot);
  spot.position.copy(SPOT);
  spot.renderOrder = 6;

  const guard = new THREE.Group();
  guard.add(body, beam, spot);
  walk(guard, 0);
  return guard;
}

const stop = getStop('hostel-escape');
const place = new THREE.Matrix4().makeRotationY(stop.angle).setPosition(stop.position);

/** Puts him where he is at this time, in seconds. */
export function walk(guard, time) {
  if (!guard.children.length) return; // not loaded yet
  const step = Math.sin(time * 0.35);
  guard.position.set(4.3 + step * 1.6, 0, -9).applyMatrix4(place);
  guard.rotation.y = stop.angle - 0.3 + Math.sin(time * 0.35 * 2.1) * 0.22;
}
