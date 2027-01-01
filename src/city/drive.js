import { STOPS } from './stops.js';

// "Scroll to drive": turns the scroll position of the page into a place on the road.
//
// Every stop on the page is an element with data-stop="its id". When the top of that element
// reaches the top of the window, the car is exactly at that stop. In between, it drives.
// If a text is longer than the window, the car also waits until you have scrolled to its end.
// An element with data-pause (the red Services page) covers the city, so the car waits meanwhile.

// The current state. The car, the camera and the mini-map all read this.
// car = where my red car is: a little further, and further back while it arrives.
export const drive = { progress: 0, car: 0 };

// Functions that want to know when the car has moved (the mini-map)
const listeners = new Set();
export function onDrive(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Where the car waits while Services covers the screen: a bit after the last project.
const PAUSE_AT = 0.86;

/** A list of { y, progress, isStop }: "at scroll position y the car is at this progress". */
function measure() {
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const marks = [];
  for (const { id, progress } of STOPS) {
    const element = document.querySelector(`[data-stop="${id}"]`);
    if (!element) return null;
    // scroll-margin-top (used on phones) means: the stop is reached a bit earlier
    const early = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
    const top = Math.max(Math.min(element.getBoundingClientRect().top + window.scrollY - early, end), 0);
    // the scroll position where the end of the text comes into view
    const textEnd = element.firstElementChild.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
    if (textEnd > top + 1) marks.push({ y: top, progress });
    marks.push({ y: Math.min(Math.max(top, textEnd), end), progress, isStop: true });
  }
  const pause = document.querySelector('[data-pause]');
  if (pause) {
    const box = pause.getBoundingClientRect();
    marks.push({ y: box.top + window.scrollY - 1, progress: PAUSE_AT, isPause: true }); // now it covers the whole screen ...
    marks.push({ y: box.bottom + window.scrollY - window.innerHeight, progress: PAUSE_AT, isPause: true }); // ... until here
  }
  return marks.sort((a, b) => a.y - b.y);
}

// Measuring takes a little time, so it only happens again when the page changes its size
// (for example when the window is resized or some details open).
let marks = null;
let covered = false; // does Services cover the whole city right now?
const forget = () => (marks = null);
window.addEventListener('resize', forget);
new ResizeObserver(forget).observe(document.body);

/** Where should the car be for the current scroll position? */
function getTarget(reducedMotion) {
  marks ??= measure();
  if (!marks) return 0;
  const y = window.scrollY;

  let i = 0;
  while (i < marks.length - 2 && y >= marks[i + 1].y) i++;
  const from = marks[i];
  const to = marks[i + 1];
  covered = Boolean(from.isPause && to.isPause);
  const t = Math.min(Math.max((y - from.y) / Math.max(to.y - from.y, 1), 0), 1);

  // Less movement wanted: jump from stop to stop, no gliding.
  if (reducedMotion) {
    if (from.isPause && !to.isPause) return t > 0.5 ? to.progress : STOPS.at(-2).progress; // after Services
    if (to.isPause) return STOPS.at(-2).progress; // before and during Services: the last project
    return t > 0.5 ? to.progress : from.progress;
  }

  // Stay parked for the first part (time to read), then speed up and brake softly.
  const wait = from.isStop ? 0.18 : 0;
  const driving = Math.max((t - wait) / (1 - wait), 0);
  const eased = driving * driving * driving * (driving * (driving * 6 - 15) + 10);
  return from.progress + (to.progress - from.progress) * eased;
}

/** Is the car somewhere else than the scroll position says? */
export const needsToDrive = (reducedMotion) => getTarget(reducedMotion) !== drive.progress;

/**
 * Called for every picture: moves the drive a bit closer to where the scroll says it should be.
 * Returns true while the car is still on its way.
 */
export function updateDrive(delta, reducedMotion) {
  const target = getTarget(reducedMotion);
  const missing = target - drive.progress;
  if (missing === 0) return false;

  // Go there at once if only a few millimetres are missing, or if nobody can see the car.
  const arrived = reducedMotion || covered || Math.abs(missing) < 0.00002;
  drive.progress = arrived ? target : drive.progress + missing * (1 - Math.exp(-5 * delta));
  listeners.forEach((listener) => listener());
  return !arrived;
}
