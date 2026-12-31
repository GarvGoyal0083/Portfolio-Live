import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { wasMoving } from './view.js';

const PICTURES = 60; // look at this many pictures at a time (about one second)
const LATE = 0.02; // seconds: 60 pictures per second means 0.0167 for each one

/**
 * Watches how smooth the drive is.
 *   onSlow   = too many late pictures for two seconds: make the city easier to draw
 *   onSmooth = everything was on time for a while: a sharper picture may be possible
 */
export default function Quality({ onSlow, onSmooth }) {
  // Starts below zero, because the very first pictures are always a bit slower.
  const count = useRef({ pictures: -PICTURES, late: 0, slow: 0, smooth: 0 }).current;

  // -2 = runs before everything else
  useFrame((_, delta) => {
    // After a pause the time since the last picture says nothing about the speed.
    if (!wasMoving() || delta > 0.25) return;
    count.pictures++;
    if (count.pictures > 0 && delta > LATE) count.late++;
    if (count.pictures < PICTURES) return;

    const late = count.late / PICTURES;
    count.pictures = count.late = 0;
    count.slow = late > 0.15 ? count.slow + 1 : 0;
    count.smooth = late < 0.03 ? count.smooth + 1 : 0;
    if (count.slow === 2) {
      count.slow = 0;
      count.pictures = -PICTURES / 2; // the change itself takes a moment
      onSlow();
    } else if (count.smooth === 5) {
      count.smooth = 0;
      onSmooth();
    }
  }, -2);
  return null;
}

/**
 * How long does this device need for one picture, in milliseconds? Draws the city five times
 * and takes the middle value. Reading one pixel makes the browser wait until the picture is done.
 */
export async function measureSpeed(gl, scene, camera) {
  const context = gl.getContext();
  const pixel = new Uint8Array(4);
  const times = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    gl.render(scene, camera);
    context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, pixel);
    times.push(performance.now() - start);
    await new Promise((resolve) => setTimeout(resolve, 0)); // let the page react in between
  }
  return times.sort((a, b) => a - b)[2];
}
