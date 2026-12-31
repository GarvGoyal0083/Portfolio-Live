import { AtStop, Model, Sign } from '../Model.jsx';
import { COLORS } from '../settings.js';
import { box, combine, house, person, tube } from '../shapes.js';
import { projects } from '../../data/projects.js';

const project = projects.find((p) => p.id === 'ambey-pc');
const W = 13; // width of the shop

// Small computers for the shop window
const smallLaptop = (x, y, z) => ({
  slab: [box(0.9, 0.06, 0.6, x, y, z)],
  grey: [box(0.9, 0.6, 0.06, x, y + 0.05, z - 0.3)],
});
const smallMonitor = (x, y, z) => ({
  glass: [box(1.1, 0.7, 0.08, x, y + 0.3, z)],
  slab: [box(0.4, 0.08, 0.3, x, y, z), box(0.1, 0.3, 0.1, x, y, z)],
});

// Jai Ambey Computer: a shop with a glass front, a red signboard and a big laptop on the roof.
const makeShop = () =>
  combine(
    house({ width: W, floors: 1, depth: 8, x: 0, z: -15, floorHeight: 2.6, y: 3.7, columns: 6 }), // upper floor
    {
      building: [
        box(W, 3.7, 0.4, 0, 0, -18.8), // back wall
        box(0.5, 3.7, 8, -W / 2 + 0.25, 0, -15), // side walls
        box(0.5, 3.7, 8, W / 2 - 0.25, 0, -15),
        ...person(-7.8, -8.6),
        ...person(3.4, -9),
        ...person(4.1, -8.6),
      ],
      window: [box(W - 1, 3.5, 0.1, 0, 0.1, -16.5)], // darker inside of the shop
      slab: [
        box(W + 1, 0.2, 10, 0, 0, -14.6), // pavement in front
        box(5.4, 1, 1.2, -3.3, 0.2, -12.4), // display tables
        box(3.4, 1, 1.2, 4, 0.2, -12.4),
        box(0.2, 3.5, 0.2, -0.3, 0.2, -11.1), // door frame
        box(0.2, 3.5, 0.2, 1.9, 0.2, -11.1),
      ],
      red: [box(W + 0.5, 1.7, 0.5, 0, 3.2, -10.95)], // signboard
      grey: [tube(0.05, 1.4, -5.6, 6.4, -13), tube(0.05, 1.4, 5.6, 6.4, -13)],
    },
    smallLaptop(-5, 1.2, -12.2),
    smallLaptop(-3.6, 1.2, -12.2),
    smallMonitor(-2, 1.2, -12.4),
    smallMonitor(3.4, 1.2, -12.4),
    smallLaptop(4.9, 1.2, -12.2)
  );

// The giant laptop. Its screen shows a simple web shop.
const makeLaptop = () => ({
  slab: [box(8.4, 0.35, 5.2, 0, 0, 0), box(7.6, 4.5, 0.06, 0, 0, 0).rotateX(-0.22).translate(0, 0.62, -2.42)],
  grey: [
    box(8.4, 5.3, 0.3, 0, 0, 0).rotateX(-0.22).translate(0, 0.25, -2.6), // lid
    ...Array.from({ length: 4 }, (_, row) => box(7.2, 0.06, 0.42, 0, 0.35, -1.5 + row * 0.58)), // key rows
    box(2.4, 0.05, 1.3, 0, 0.35, 1.55), // touchpad
  ],
});
const makeScreen = () => ({
  red: [box(7.6, 0.7, 0.05, 0, 3.8, 0), box(1.5, 0.4, 0.05, -2.75, 0.55, 0)],
  window: [
    box(3, 0.4, 0.05, -2, 2.9, 0),
    box(2.4, 0.22, 0.05, -2.3, 2.4, 0),
    box(2.4, 0.22, 0.05, -2.3, 2.05, 0),
    ...[0.5, 2.6].flatMap((x) => [box(1.8, 1.3, 0.05, x, 2, 0), box(1.8, 1.3, 0.05, x, 0.4, 0)]),
  ],
});

export default function ComputerShop() {
  return (
    <AtStop id="ambey-pc">
      <Model make={makeShop} />
      <Sign
        text={project.title}
        width={W}
        height={1.5}
        background={COLORS.red}
        color="#FFFFFF"
        textSize={0.62}
        position={[0, 4.05, -10.68]}
      />
      <group position={[0, 6.45, -14.2]}>
        <Model make={makeLaptop} />
        <group position={[0, 0.66, -2.36]} rotation={[-0.22, 0, 0]}>
          <Model make={makeScreen} />
        </group>
      </group>
    </AtStop>
  );
}
