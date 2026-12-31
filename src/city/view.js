import { Frustum, Matrix4, Sphere } from 'three';
import { invalidate } from '@react-three/fiber';

// The city is only drawn when something moves. When the car is parked and nothing on the screen
// moves, the last picture simply stays, and the graphics card can rest.

let moving = false;

/** Something moves right now, so draw one more picture after this one. */
export function keepDrawing() {
  moving = true;
  invalidate();
}

/** Did the previous picture ask for this one? (Called once per picture, by Quality.jsx.) */
export function wasMoving() {
  const answer = moving;
  moving = false;
  return answer;
}

// The space that the camera can see. These objects are used again for every picture.
const visibleSpace = new Frustum();
const matrix = new Matrix4();
const ball = new Sphere();

/** The camera calls this after it has moved. */
export function updateView(camera) {
  camera.updateMatrixWorld();
  visibleSpace.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}

/** Can the camera see this object? `radius` is its size in metres. */
export function isOnScreen(object, radius) {
  for (let part = object; part; part = part.parent) if (!part.visible) return false; // hidden stop
  ball.center.setFromMatrixPosition(object.matrixWorld);
  ball.radius = radius;
  return visibleSpace.intersectsSphere(ball);
}
