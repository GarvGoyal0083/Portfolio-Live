import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AtStop, Model } from '../Model.jsx';
import { COLORS } from '../settings.js';
import { ball, bench, box, combine, house, person, tube } from '../shapes.js';

// About: a college campus. A main building with columns, two wings around a courtyard,
// and a red flag, because this is where I study.
const makeCampus = () => {
  const columns = [-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => tube(0.22, 4, x, 0.6, -21.4));
  const trees = [-11.5, -6.5, 6.5, 11.5].flatMap((x) => [ball(1.05, x, 1.5, -7.4)]);
  const trunks = [-11.5, -6.5, 6.5, 11.5].map((x) => tube(0.1, 1.7, x, 0, -7.4));
  return combine(
    house({ width: 20, floors: 4, depth: 6, x: 0, z: -26 }), // main building
    house({ width: 6, floors: 3, depth: 13, x: -13, z: -19 }), // left wing
    house({ width: 6, floors: 3, depth: 13, x: 13, z: -19 }), // right wing
    {
      slab: [
        ...columns,
        box(8, 0.7, 3.4, 0, 4.6, -21.9), // roof of the entrance
        box(8, 0.2, 3.6, 0, 0.4, -21.7), // steps
        box(8.8, 0.2, 4.6, 0, 0.2, -21.3),
        box(9.6, 0.2, 5.6, 0, 0, -20.9),
        box(5, 2.6, 4, 0, 5.4, -26), // small tower on top
        box(5.6, 0.25, 4.6, 0, 8, -26),
        ...trees,
      ],
      road: [box(3, 0.05, 14, 0, 0.01, -11.5)], // path from the road to the door
      grey: [tube(0.09, 5.5, 0, 8.2, -26), ...trunks, ...bench(-3.4, -12), ...bench(3.4, -12), ...bench(-3.4, -9), ...bench(3.4, -9)],
      building: [...person(-0.8, -14), ...person(0.5, -15.2), ...person(4.8, -13.5), ...person(-1, -8)],
    }
  );
};

function Flag() {
  const flag = useRef();
  // a gentle wave: every point of the cloth moves a little, more at the loose end
  useFrame(({ clock }) => {
    const points = flag.current.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i) + 1.7;
      points.setZ(i, Math.sin(x * 2 - clock.elapsedTime * 4) * 0.11 * x);
    }
    points.needsUpdate = true;
  });
  return (
    <mesh ref={flag} position={[1.75, 12.5, -26]} castShadow frustumCulled={false}>
      <planeGeometry args={[3.4, 2, 12, 1]} />
      <meshLambertMaterial color={COLORS.red} emissive={COLORS.red} emissiveIntensity={0.35} side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function Campus() {
  return (
    <AtStop id="about">
      <Model make={makeCampus} />
      <Flag />
    </AtStop>
  );
}
