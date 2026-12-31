import { useMemo } from 'react';
import * as THREE from 'three';
import { AtStop, Model } from '../Model.jsx';
import { makeCarShapes } from '../Car.jsx';
import { bar, box, combine, person, tube } from '../shapes.js';

const SCREEN = { width: 17, height: 9.4, y: 2.6, z: -31 };

// The rows of cars: [x, z, turn]. They all look at the screen.
const CARS = [-9.5, -12.8, -16.1, -19.4].flatMap((z, row) =>
  Array.from({ length: 5 }, (_, i) => [-7.6 + i * 3.8 + (row % 2) * 0.5, z])
).filter((_, i) => i !== 6 && i !== 13); // two free places look more natural

// Shadow_Gaming: a drive-in cinema. The screen is a big red video with a white play button.
const makeCinema = () => {
  const { width, height, y, z } = SCREEN;
  const play = new THREE.Shape();
  play.moveTo(-1.25, -1.7);
  play.lineTo(1.9, 0);
  play.lineTo(-1.25, 1.7);
  play.closePath();
  const button = new THREE.ExtrudeGeometry(play, { depth: 0.3, bevelEnabled: false });
  return combine(
    {
      red: [box(width, height, 0.4, 0, y, z)],
      slab: [
        button.translate(0, y + height / 2, z + 0.2),
        box(width + 1, 0.5, 0.8, 0, y - 0.5, z), // frame around the screen
        box(width + 1, 0.5, 0.8, 0, y + height, z),
        box(0.5, height, 0.8, -width / 2 - 0.25, y, z),
        box(0.5, height, 0.8, width / 2 + 0.25, y, z),
        box(width * 0.3, 0.22, 0.1, -width * 0.29, y + 0.7, z + 0.22), // the video's progress line
      ],
      window: [box(width * 0.58, 0.22, 0.1, width * 0.15, y + 0.7, z + 0.22)],
      road: [box(25, 0.04, 23, 0, 0.01, -17.6)], // the parking area
      grey: [-7, -2.4, 2.4, 7].flatMap((x) => [
        bar([x, 0, z - 0.2], [x, y, z - 0.2], 0.4),
        bar([x, y + 5, z - 0.3], [x, 0, z - 4.5], 0.25), // supports behind the screen
      ]),
    },
    {
      // snack stand
      building: [box(3.4, 2.4, 2.6, 13, 0, -11), ...person(10.6, -10.2), ...person(10.2, -11.4)],
      slab: [box(4, 0.2, 3.4, 13, 2.4, -10.8), box(0.5, 0.12, 2, 11.2, 1.2, -11)],
      window: [box(0.1, 0.9, 1.9, 11.28, 1.35, -11)],
      grey: CARS.map(([x, z]) => tube(0.05, 1.1, x + 1.5, 0, z)), // speaker posts
    }
  );
};

/** All parked cars, glued together per colour, so 18 cars are only a few objects to draw. */
const makeParkedCars = () => {
  const { paint, glass, tyres, rims } = makeCarShapes();
  const park = (shape) =>
    CARS.map(([x, z]) => shape.clone().rotateY(Math.PI / 2).translate(x, 0, z)); // front to the screen
  return { slab: park(paint), glass: park(glass), tyre: park(tyres), window: park(rims) };
};

export default function DriveIn() {
  const makeAll = useMemo(() => () => combine(makeCinema(), makeParkedCars()), []);
  return (
    <AtStop id="shadow-gaming">
      <Model make={makeAll} />
    </AtStop>
  );
}
