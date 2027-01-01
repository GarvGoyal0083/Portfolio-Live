import * as THREE from 'three';
import { COLORS } from '../settings.js';
import { STOPS } from '../stops.js';
import { drive } from '../drive.js';
import { keepDrawing } from '../view.js';

// Two cities share the loop: the realistic one (Home to Hostel Escape) and the white one (all
// other stops). Only one of them is drawn at a time. This file says which one, and lets the haze
// close in around the car while they change places, so nobody sees it happen.

const HAZE_COLOR = '#F1E8DA'; // warm, also in styles.css (--haze) and blender/city.py
const warmHaze = new THREE.Color(HAZE_COLOR);
const whiteHaze = new THREE.Color(COLORS.background);

const progressOf = (id) => STOPS.find((stop) => stop.id === id).progress;
// [point of the lap, where the haze starts, where it hides everything], in metres from the camera
const HAZE = [
  [progressOf('home'), 58, 138],
  [progressOf('about'), 54, 132],
  [progressOf('ambey-pc'), 48, 122],
  [progressOf('hostel-canteen'), 48, 122],
  [progressOf('hostel-escape'), 44, 116],
];
const THICK = [3, 20]; // while the cities change places: only the red car can be seen
const CLOSING = 0.034; // the haze closes and opens again within this part of the lap
const FULL = 0.006; // and stays closed this long on both sides of the change

const AFTER_THE_HOSTEL = 0.53; // the normal place for the change

// The parts that are loaded while the visitor is already driving. Somebody who scrolls faster than a part
// loads drives in closed haze until it is there.
//   closing = the haze closes between these two points of the lap
//   change  = where the white city starts if a file of this part is missing
//   cleared = grows from 0 to 1 when the waiting is over
const PARTS = {
  shop: { state: 'loading', closing: [0.026, 0.054], change: 0.06, cleared: 0 }, // college and computer shop
  south: { state: 'loading', closing: [0.276, 0.306], change: 0.312, cleared: 0 }, // canteen and hostel
};
const CLEARING = 1.3; // seconds until the haze is open again

/**
 * The current state.
 *   ready = the first part of the realistic city can be shown
 *   shown = the realistic city is on the screen right now
 *   end   = where on the lap it ends
 */
export const real = { ready: false, shown: false, end: AFTER_THE_HOSTEL };

let lastTime = 0;

/** This part ('shop' or 'south') can be shown. */
export function partIsReady(name) {
  PARTS[name].state = 'ready';
  keepDrawing();
}

export const isReady = (name) => PARTS[name].state === 'ready';

/** It can't be loaded: the white city starts before it. */
export function partIsMissing(name) {
  PARTS[name].state = 'missing';
  real.end = Math.min(real.end, PARTS[name].change);
  keepDrawing();
}

/** Is the haze closed because of this part right now? */
export const isWaitingFor = (name) => waitingFor(PARTS[name], drive.progress) > 0;

/** How much the haze has to hide a part that is not there yet, from 0 to 1. */
const waitingFor = ({ closing }, progress) => (progress < AFTER_THE_HOSTEL ? smooth(progress, ...closing) : 0);

/** Opens the haze slowly when a part has arrived. */
function clearUp() {
  const now = performance.now();
  for (const part of Object.values(PARTS)) {
    if (part.state === 'loading' || part.cleared === 1) continue;
    part.cleared = Math.min(part.cleared + Math.min((now - lastTime) / 1000, 0.05) / CLEARING, 1);
    keepDrawing();
  }
  lastTime = now;
}

/** What the materials of the realistic city read. */
export const haze = {
  hazeColor: { value: new THREE.Color(HAZE_COLOR) },
  hazeRange: { value: new THREE.Vector2(58, 138) },
  sunTurned: { value: 0 }, // 0 = the sun of the first stops, 1 = the sun of the canteen and the hostel
};

const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;

/** Called for every picture, before anything else uses the camera settings in `shot`. */
export function updateMood(progress, isPhone, shot, color) {
  const shown = real.ready && progress < real.end;
  if (shown !== real.shown) {
    real.shown = shown;
    // the page follows: the colour of the top bar, and the haze behind the headline
    document.documentElement.classList.toggle('real-city', shown);
  }
  color.copy(whiteHaze);
  if (!real.ready) return;

  let [near, far] = shot.fog;
  if (shown) {
    let i = 0;
    while (i < HAZE.length - 2 && progress > HAZE[i + 1][0]) i++;
    const t = smooth(progress, HAZE[i][0], HAZE[i + 1][0]);
    const further = isPhone ? 5 : 0; // the camera stands further away on phones
    near = mix(HAZE[i][1], HAZE[i + 1][1], t) + further;
    far = mix(HAZE[i][2], HAZE[i + 1][2], t) + further;
  }
  clearUp();
  let closed = 1 - smooth(Math.abs(progress - real.end), FULL, CLOSING);
  let staysWarm = 0;
  for (const part of Object.values(PARTS)) {
    const waiting = waitingFor(part, progress);
    closed = Math.max(closed, waiting * (1 - smooth(part.cleared, 0.3, 1)));
    staysWarm = Math.max(staysWarm, waiting * (1 - smooth(part.cleared, 0, 0.3)));
  }
  // opens quickly at first: as long as the haze ends in front of the road, nothing can be seen anyway
  const open = 1 - closed ** 2.5;
  shot.fog[0] = mix(THICK[0], near, open);
  shot.fog[1] = mix(THICK[1], far, open);
  // from warm to white while nothing else can be seen
  const white = smooth(progress, real.end - FULL, real.end + FULL);
  // (if the waiting was for nothing, the haze first turns white and then opens)
  color.copy(warmHaze).lerp(whiteHaze, white * (1 - staysWarm));
  haze.hazeColor.value.copy(color);
  haze.hazeRange.value.set(shot.fog[0], shot.fog[1]);
  haze.sunTurned.value = smooth(progress, ...SUN_TURNS);
}

// ---------- the sun ----------
// The same as in Blender. From Home to Jai Ambey Computer the sun stands here ...
export const SUN = new THREE.Vector3(0.7, Math.tan(THREE.MathUtils.degToRad(25)), 0.71).normalize();
// ... and at the canteen and the hostel, where the houses look the other way, it has gone this much further.
const SUN_ANGLE = 2 * Math.atan2(0.71, 0.7);
const SUN_TURNS = [0.285, 0.362]; // it moves slowly between these two points of the lap
const UP = new THREE.Vector3(0, 1, 0);

const realSun = new THREE.Vector3(); // used again for every picture
const SUNNY = new THREE.Color('#FFE3C2');
const WHITE = new THREE.Color('#FFFFFF');

/** The light for the cars. Camera.jsx puts it into the scene. */
export const sunlight = { current: null };

/**
 * In the realistic city the sun only moves once, on the way to the canteen. In the white city it turns with
 * the camera: `direction` is where it would be there. While the haze is closed it moves from one place to the other.
 */
export function turnSun(progress, direction) {
  const t = real.ready ? smooth(progress, real.end - CLOSING, real.end) : 1;
  realSun.copy(SUN).applyAxisAngle(UP, SUN_ANGLE * haze.sunTurned.value);
  direction.lerpVectors(realSun, direction, t).normalize();
  sunlight.current.color.copy(SUNNY).lerp(WHITE, t);
}

/** In the realistic city only the red car throws a live shadow, so all of the shadow picture is for it. */
export function lightTheCar(car) {
  const AROUND = 5; // metres
  const light = sunlight.current;
  const direction = light.position.clone().sub(light.target.position).normalize();
  light.target.position.copy(car);
  light.target.updateMatrixWorld();
  light.position.copy(car).addScaledVector(direction, 200);
  const area = light.shadow.camera;
  if (area.right === AROUND) return;
  area.left = area.bottom = -AROUND;
  area.right = area.top = AROUND;
  area.updateProjectionMatrix();
}
