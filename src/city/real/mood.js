import * as THREE from 'three';
import { COLORS } from '../settings.js';
import { STOPS } from '../stops.js';

// Two cities share the loop: the realistic one (Home to Jai Ambey Computer) and the white one (all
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
];
const THICK = [3, 20]; // while the cities change places: only the red car can be seen
const CLOSING = 0.034; // the haze closes and opens again within this part of the lap
const FULL = 0.006; // and stays closed this long on both sides of the change

const AFTER_THE_SHOP = 0.312; // the normal place for the change
const AFTER_HOME = 0.06; // ... if the second part of the city is not there

/**
 * The current state.
 *   ready = the first part of the realistic city can be shown
 *   shown = the realistic city is on the screen right now
 *   end   = where on the lap it ends
 */
export const real = { ready: false, shown: false, end: AFTER_HOME };
let secondPart = false;

/** The campus, the shop and the street between them are ready. */
export const secondPartIsReady = () => (secondPart = true);

/** What the materials of the realistic city read. */
export const haze = {
  hazeColor: { value: new THREE.Color(HAZE_COLOR) },
  hazeRange: { value: new THREE.Vector2(58, 138) },
};

const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;

/** Called for every picture, before anything else uses the camera settings in `shot`. */
export function updateMood(progress, isPhone, shot, color) {
  // The end only moves while nobody can see it: the car stands at Home, or is far away.
  if (secondPart && (progress < 0.015 || progress > 0.4)) real.end = AFTER_THE_SHOP;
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
  // opens quickly at first: as long as the haze ends in front of the road, nothing can be seen anyway
  const open = 1 - (1 - smooth(Math.abs(progress - real.end), FULL, CLOSING)) ** 2.5;
  shot.fog[0] = mix(THICK[0], near, open);
  shot.fog[1] = mix(THICK[1], far, open);
  // from warm to white while nothing else can be seen
  color.copy(warmHaze).lerp(whiteHaze, smooth(progress, real.end - FULL, real.end + FULL));
  haze.hazeColor.value.copy(color);
  haze.hazeRange.value.set(shot.fog[0], shot.fog[1]);
}

// ---------- the sun ----------
export const SUN = new THREE.Vector3(0.7, Math.tan(THREE.MathUtils.degToRad(25)), 0.71).normalize(); // the same as in Blender

const SUNNY = new THREE.Color('#FFE3C2');
const WHITE = new THREE.Color('#FFFFFF');

/** The light for the cars. Camera.jsx puts it into the scene. */
export const sunlight = { current: null };

/**
 * In the realistic city the sun stands still. In the white city it turns with the camera: `direction`
 * is where it would be there. While the haze is closed it moves from one place to the other.
 */
export function turnSun(progress, direction) {
  const t = real.ready ? smooth(progress, real.end - CLOSING, real.end) : 1;
  direction.lerpVectors(SUN, direction, t).normalize();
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
