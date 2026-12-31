import { distanceToRoad, getRoadPoint, isInsideLoop, ROAD_LENGTH } from './road.js';
import { ROAD_WIDTH } from './settings.js';
import { isAtStop, isBehindText } from './stops.js';

// This file decides WHERE everything in the city stands. It returns plain lists of positions;
// City.jsx turns those lists into 3D objects.

// "Random" numbers that are the same on every visit, so the city never changes.
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Buildings near the letters stay low, so GARV is the tallest thing there.
const isBehindLetters = (x, z) => Math.abs(x) < 50 && z > 4;

const CELL = 10; // the city is a grid with one building per 10 x 10 square
export const FLOOR = 1.35; // height of one floor
const CITY_WIDTH = 225; // from the middle to the edge
const CITY_DEPTH = 180;

export function makeCity() {
  const random = makeRandom(20);
  // Every part of the city has the same kinds of lists:
  //   walls = { x, y, z, width, height, depth }, slabs = the floor lines (same format),
  //   tanks = { x, y, z }, trees = { x, z, size }
  // far = only seen from high above. There the floor lines are painted on the walls
  // (see City.jsx), so only the roof is a real slab. That saves thousands of boxes.
  const makeLists = (far) => ({ far, walls: [], slabs: [], tanks: [], trees: [] });
  const inner = makeLists(false); // inside the road loop
  const outer = makeLists(true); // outside of it: only seen from above, at the end
  // Extra buildings that rise out of the ground for the view from above at the end.
  // Before that they are hidden, because they would stand behind the texts or in front of the camera.
  const late = makeLists(true);

  const addBlock = (x, z, width, depth, baseY, floors, to) => {
    to.walls.push({ x, y: baseY + (floors * FLOOR) / 2, z, width, height: floors * FLOOR, depth });
    for (let f = to.far ? floors : 0; f <= floors; f++) {
      to.slabs.push({ x, y: baseY + f * FLOOR, z, width: width + 0.36, height: 0.2, depth: depth + 0.36 });
    }
    return baseY + floors * FLOOR;
  };

  for (let gx = -CITY_WIDTH; gx <= CITY_WIDTH; gx += CELL) {
    for (let gz = -CITY_DEPTH; gz <= CITY_DEPTH; gz += CELL) {
      const x = gx + (random() - 0.5) * 1.6;
      const z = gz + (random() - 0.5) * 1.6;
      const width = 5 + random() * 2.8;
      const depth = 5 + random() * 2.8;
      const tall = random();
      const extra = random();
      if (Math.hypot(x / CITY_WIDTH, z / CITY_DEPTH) > 1) continue; // the city is an oval

      const toRoad = distanceToRoad(x, z);
      const inside = isInsideLoop(x, z);
      const area = inside ? inner : outer;
      // The camera flies just outside the loop, so nothing tall may stand there.
      const nearRoad = ROAD_WIDTH / 2 + 2 + Math.hypot(width, depth) / 2;
      const hidden = inside ? isBehindText(x, z) : toRoad < 54; // 54: the camera drives through there
      if (hidden) {
        if (toRoad > nearRoad && !isAtStop(x, z, 4) && extra > 0.12) {
          addBlock(x, z, width, depth, 0, 2 + Math.floor(tall * 4), late);
        }
        continue;
      }
      if (toRoad < nearRoad || isAtStop(x, z, 4)) {
        if (inside && toRoad > 6 && !isAtStop(x, z, 1.5)) inner.trees.push({ x, z, size: 0.8 + extra * 0.5 });
        continue;
      }
      if (!inside && tall < 0.2) continue; // fewer buildings outside, they are only seen from above
      if (extra < 0.09) {
        // a small park instead of a building
        for (let i = 0; i < 4; i++) {
          area.trees.push({ x: x + (random() - 0.5) * 6, z: z + (random() - 0.5) * 6, size: 0.8 + random() * 0.6 });
        }
        continue;
      }

      let floors = 3 + Math.floor(tall * tall * 9);
      if (isBehindLetters(x, z)) floors = 2 + Math.floor(tall * 2.5);
      else if (Math.abs(x) < 50 && z > -20 && inside) floors = 3 + Math.floor(tall * 4);
      let roof = addBlock(x, z, width, depth, 0, floors, area);
      // tall buildings get a narrower top part
      if (floors > 7) roof = addBlock(x, z, width * 0.66, depth * 0.66, roof, 2 + Math.floor(extra * 4), area);
      if (extra > 0.35) area.tanks.push({ x: x + width * 0.17, y: roof + 0.1, z: z - depth * 0.15 });
    }
  }

  // Street lamps on the inner pavement and trees on both pavements, but never at a stop,
  // so nothing stands in front of the letters and models or behind the text.
  const lamps = []; // { x, z, angle }
  const lampCount = Math.round(ROAD_LENGTH / 12);
  for (let i = 0; i < lampCount; i++) {
    const { position, outside } = getRoadPoint((i + 0.5) / lampCount);
    if (isAtStop(position.x, position.z, 3) || isBehindText(position.x, position.z)) continue;
    const side = -(ROAD_WIDTH / 2 + 0.9);
    lamps.push({
      x: position.x + outside.x * side,
      z: position.z + outside.z * side,
      angle: Math.atan2(-outside.z, outside.x),
    });
  }
  const treeCount = Math.round(ROAD_LENGTH / 5.5);
  for (let i = 0; i < treeCount; i++) {
    const { position, outside } = getRoadPoint((i + random() * 0.5) / treeCount);
    const side = random() > 0.45 ? 1 : -1;
    const away = side * (ROAD_WIDTH / 2 + 3 + random() * 2.5);
    const size = 0.7 + random() * 0.5;
    if (isAtStop(position.x, position.z, 5) || isBehindText(position.x, position.z)) continue;
    inner.trees.push({ x: position.x + outside.x * away, z: position.z + outside.z * away, size });
  }

  // Seen from above, the camera stands on the +z side. Drawing the nearest things first means
  // that the graphics card can skip everything that is hidden behind them.
  for (const part of [outer, late]) {
    for (const list of [part.walls, part.slabs, part.tanks, part.trees]) list.sort((a, b) => b.z - a.z);
  }

  return { inner, outer, late, lamps };
}
