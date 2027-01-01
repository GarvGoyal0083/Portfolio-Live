import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { onDrive } from './drive.js';
import { wasMoving } from './view.js';

const PICTURES = 60; // look at this many pictures at a time (about one second)
const LATE = 0.02; // seconds: 60 pictures per second means 0.0167 for each one
const PARKED = 250; // milliseconds: the car has not moved for this long

/**
 * Watches how smooth the drive is.
 *   onSlow   = too many late pictures for two seconds: make the city easier to draw
 *   onSmooth = everything was on time for a while: a sharper picture may be possible
 *
 * The change itself stops the picture for about 0.1 seconds. So it waits until the car is parked,
 * where nobody sees it. Only when half of the pictures are late, it happens at once.
 */
export default function Quality({ onSlow, onSmooth }) {
  // Starts below zero, because the very first pictures are always a bit slower.
  const count = useRef({ pictures: -PICTURES, late: 0, slow: 0, smooth: 0 }).current;
  const plan = useRef({ next: null, timer: 0 }).current; // next = 'slow', 'smooth' or nothing
  const actions = useRef();
  actions.current = { slow: onSlow, smooth: onSmooth };

  const change = () => {
    const { next } = plan;
    plan.next = null;
    clearTimeout(plan.timer);
    count.pictures = -PICTURES / 2; // the change itself takes a moment
    actions.current[next]();
  };
  // Starts waiting again whenever the car moves
  const wait = () => {
    clearTimeout(plan.timer);
    if (plan.next) plan.timer = setTimeout(change, PARKED);
  };
  useEffect(() => {
    const stopListening = onDrive(wait);
    return () => {
      stopListening();
      clearTimeout(plan.timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      plan.next = 'slow';
      if (late > 0.5) change();
      else wait();
    } else if (count.smooth === 5) {
      count.smooth = 0;
      plan.next = plan.next === 'slow' ? null : 'smooth'; // smooth again: no need to change anything
      wait();
    }
  }, -2);
  return null;
}

/**
 * How long does this device need for one picture, in milliseconds? Draws the city five times
 * and takes the middle value (`which` = 2; 0 is the fastest picture). Reading one pixel makes the browser wait until the picture is done.
 */
export async function measureSpeed(gl, scene, camera, which = 2) {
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
  return times.sort((a, b) => a - b)[which];
}
