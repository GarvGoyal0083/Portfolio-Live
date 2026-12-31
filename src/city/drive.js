import { STOPS } from './stops.js';

// "Scroll to drive": turns the scroll position of the page into a place on the road.
//
// Every stop on the page is an element with data-stop="its id". When the top of that element
// reaches the top of the window, the car is exactly at that stop. In between, it drives.
// An element with data-pause (the red Services page) covers the city, so the car waits meanwhile.

// The current state. The car, the camera and the mini-map all read this.
export const drive = { progress: 0 };

// Where the car waits while Services covers the screen: a bit after the last project.
const PAUSE_AT = 0.86;

/** A list of { y, progress, isStop }: "at scroll position y the car is at this progress". */
function getMarks() {
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const marks = [];
  for (const { id, progress } of STOPS) {
    const element = document.querySelector(`[data-stop="${id}"]`);
    if (!element) return null;
    marks.push({ y: Math.min(element.getBoundingClientRect().top + window.scrollY, end), progress, isStop: true });
  }
  const pause = document.querySelector('[data-pause]');
  if (pause) {
    const box = pause.getBoundingClientRect();
    marks.push({ y: box.top + window.scrollY, progress: PAUSE_AT }); // now it covers the whole screen ...
    marks.push({ y: box.bottom + window.scrollY - window.innerHeight, progress: PAUSE_AT }); // ... until here
  }
  return marks.sort((a, b) => a.y - b.y);
}

/** Where should the car be for the current scroll position? */
function getTarget(reducedMotion) {
  const marks = getMarks();
  if (!marks) return 0;
  const y = window.scrollY;

  let i = 0;
  while (i < marks.length - 2 && y >= marks[i + 1].y) i++;
  const from = marks[i];
  const to = marks[i + 1];
  const t = Math.min(Math.max((y - from.y) / Math.max(to.y - from.y, 1), 0), 1);

  // Less movement wanted: jump from stop to stop, no gliding.
  if (reducedMotion) {
    const nearest = t > 0.5 ? to : from;
    if (nearest.isStop) return nearest.progress;
    return STOPS.at(y < nearest.y + 1 ? -2 : -1).progress; // around Services: last project, then Contact
  }

  // Stay parked for the first part (time to read), then speed up and brake softly.
  const wait = from.isStop ? 0.18 : 0;
  const driving = Math.max((t - wait) / (1 - wait), 0);
  const eased = driving * driving * driving * (driving * (driving * 6 - 15) + 10);
  return from.progress + (to.progress - from.progress) * eased;
}

/** Called for every picture: moves the drive a bit closer to where the scroll says it should be. */
export function updateDrive(delta, reducedMotion) {
  const target = getTarget(reducedMotion);
  if (reducedMotion) drive.progress = target;
  else drive.progress += (target - drive.progress) * (1 - Math.exp(-5 * delta));
}
