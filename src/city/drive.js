import { STOPS } from './stops.js';

// "Scroll to drive": turns the scroll position of the page into a place on the road.
//
// Every stop on the page is an element with data-stop="its id". When the top of that element
// reaches the top of the window, the car is exactly at that stop. In between, it drives.

// The current state. The car, the camera and (later) the mini-map all read this.
export const drive = { progress: 0 };

const position = (element) => element.getBoundingClientRect().top + window.scrollY;

/** Where should the car be for the current scroll position? */
function getTarget(reducedMotion) {
  const elements = STOPS.map((stop) => document.querySelector(`[data-stop="${stop.id}"]`));
  if (elements.some((element) => !element)) return 0;
  const end = document.documentElement.scrollHeight - window.innerHeight;
  const tops = elements.map((element) => Math.min(position(element), end));
  const y = window.scrollY;

  let i = 0;
  while (i < tops.length - 2 && y >= tops[i + 1]) i++;
  const t = Math.min(Math.max((y - tops[i]) / Math.max(tops[i + 1] - tops[i], 1), 0), 1);

  // Less movement wanted: jump from stop to stop, no gliding.
  if (reducedMotion) return STOPS[t > 0.5 ? i + 1 : i].progress;

  // Stay parked for the first part (time to read), then speed up and brake softly.
  const driving = Math.max((t - 0.18) / 0.82, 0);
  const eased = driving * driving * driving * (driving * (driving * 6 - 15) + 10);
  return STOPS[i].progress + (STOPS[i + 1].progress - STOPS[i].progress) * eased;
}

/** Called for every picture: moves the drive a bit closer to where the scroll says it should be. */
export function updateDrive(delta, reducedMotion) {
  const target = getTarget(reducedMotion);
  if (reducedMotion) drive.progress = target;
  else drive.progress += (target - drive.progress) * (1 - Math.exp(-5 * delta));
}
