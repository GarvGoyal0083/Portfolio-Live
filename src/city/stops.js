import { getStopFrame } from './road.js';

// The stops of the drive, in order. Each one says where it is and how it is filmed.
//
//   id       = the same id as the section on the page
//   progress = where on the lap (0 = start, 1 = back at the start)
//   clear    = [along the road, away from the road] free space for the stop, in metres
//   desktop / phone = the camera. Anything left out is taken from the BASE settings below.
//
// Camera settings:
//   distance / height = how far from the road and how high the camera is
//   sideways          = steps along the road, so we see things at an angle
//   lookAt            = [height, how far inside the loop] of the point it looks at
//   subjectAt         = where that point sits on the screen (0.5, 0.5 is the middle)
//   fov               = lens: a smaller number zooms in
//   aspect            = the screen shape (width / height) it was designed for
//   fog               = [where the white fog starts, where everything is white]
//   shadows           = how far around the subject the sun draws shadows

const BASE_DESKTOP = {
  distance: 33,
  height: 14,
  sideways: -12,
  lookAt: [3.4, 13],
  subjectAt: [0.69, 0.57],
  fov: 32,
  aspect: 1.6,
  fog: [50, 84],
  shadows: 46,
};
const BASE_PHONE = {
  ...BASE_DESKTOP,
  distance: 36,
  height: 17,
  sideways: -9,
  subjectAt: [0.5, 0.6],
  fov: 36,
  aspect: 0.92,
};

const stop = (id, progress, clear, desktop = {}, phone = {}) => ({
  id,
  progress,
  clear,
  desktop: { ...BASE_DESKTOP, ...desktop },
  phone: { ...BASE_PHONE, ...phone },
});

const HOME_VIEW = { sideways: -15, lookAt: [3, 9], fog: [66, 106], shadows: 54 };
const TOWER_VIEW = { distance: 45, height: 19, lookAt: [8.5, 12], fog: [72, 112], shadows: 56 };
const CINEMA_VIEW = { distance: 32, height: 17, lookAt: [4.5, 18], fog: [66, 86], shadows: 50 };
const HOSTEL_VIEW = { distance: 27, height: 11, lookAt: [4.2, 13] };

export const STOPS = [
  stop(
    'home',
    0,
    [27, 22],
    { ...HOME_VIEW, distance: 43, height: 20.5, subjectAt: [0.685, 0.6] },
    { ...HOME_VIEW, distance: 47, height: 22, sideways: -12, subjectAt: [0.51, 0.7] }
  ),
  stop('about', 0.135, [21, 34], { lookAt: [3.6, 14], fog: [68, 98], subjectAt: [0.68, 0.5] }, { fog: [72, 102] }),
  stop('ambey-pc', 0.255, [15, 26], { sideways: -17, fog: [57, 88], subjectAt: [0.69, 0.53] }, { fog: [62, 92] }),
  stop('hostel-canteen', 0.37, [17, 26], { sideways: -20, fog: [64, 92], subjectAt: [0.69, 0.55] }, { fog: [66, 94] }),
  stop('hostel-escape', 0.48, [18, 27], { ...HOSTEL_VIEW, subjectAt: [0.67, 0.47] }, { ...HOSTEL_VIEW, distance: 31, height: 13 }),
  stop('open-world', 0.595, [20, 30], { ...TOWER_VIEW, subjectAt: [0.69, 0.55] }, { ...TOWER_VIEW, distance: 50, height: 22 }),
  stop('shadow-gaming', 0.775, [22, 38], { ...CINEMA_VIEW, subjectAt: [0.67, 0.44] }, { ...CINEMA_VIEW, distance: 37, height: 20 }),
  // Back at the letters, now from high above.
  stop(
    'contact',
    1,
    [0, 0],
    { distance: 105, height: 128, sideways: -30, lookAt: [0, 42], subjectAt: [0.63, 0.52], fov: 37, fog: [215, 330], shadows: 130 },
    { distance: 128, height: 170, sideways: -20, lookAt: [0, 42], subjectAt: [0.51, 0.56], fov: 52, fog: [265, 390], shadows: 130 }
  ),
];

// Where each stop stands in the city (used to place models and keep their space free).
const frames = STOPS.map((s) => ({ ...s, ...getStopFrame(s.progress) }));
export const getStop = (id) => frames.find((s) => s.id === id);

/** The point [x, z] as seen from a stop: along = left/right on the road, inward = into the loop. */
export function seenFrom({ position, forward, outside }, x, z) {
  const dx = x - position.x;
  const dz = z - position.z;
  return {
    along: dx * forward.x + dz * forward.z,
    inward: -(dx * outside.x + dz * outside.z),
  };
}

/** Is [x, z] in the free space of any stop? `margin` makes the space a little bigger. */
export function isAtStop(x, z, margin = 0) {
  return frames.some((frame) => {
    const { along, inward } = seenFrom(frame, x, z);
    return Math.abs(along) < frame.clear[0] + margin && inward > -5 && inward < frame.clear[1] + margin;
  });
}

/**
 * Is [x, z] behind the text of a stop? The text covers the left third of the screen, so this
 * area starts at the camera and gets wider the further you look. It stays free of buildings,
 * trees and lamps. Behind the headline of Home it goes all the way to the other side.
 */
export function isBehindText(x, z) {
  return frames.some((frame) => {
    if (frame.id === 'contact') return false;
    const { along, inward } = seenFrom(frame, x, z);
    const { distance, sideways } = frame.desktop;
    const fromCamera = inward + distance;
    const right = sideways + 2.5;
    return inward > -8 && inward < (frame.id === 'home' ? 85 : 34) && along < right && along > right - fromCamera * 0.72;
  });
}

const mix = (a, b, t) => a + (b - a) * t;

/**
 * The camera settings for any point of the lap: a blend of the stop before and the stop after.
 * They are written into `shot`, so no new objects are made for every picture.
 */
export function getShot(progress, isPhone, shot) {
  let next = 0;
  while (next < STOPS.length - 1 && STOPS[next].progress < progress) next++;
  const from = STOPS[Math.max(next - 1, 0)];
  const to = STOPS[next];
  const span = to.progress - from.progress;
  const t = span ? (progress - from.progress) / span : 1;
  const smooth = t * t * (3 - 2 * t);
  const a = isPhone ? from.phone : from.desktop;
  const b = isPhone ? to.phone : to.desktop;
  for (const key in a) {
    if (Array.isArray(a[key])) {
      shot[key] ??= [];
      for (let i = 0; i < a[key].length; i++) shot[key][i] = mix(a[key][i], b[key][i], smooth);
    } else {
      shot[key] = mix(a[key], b[key], smooth);
    }
  }
}
