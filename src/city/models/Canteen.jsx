import { useMemo } from 'react';
import * as THREE from 'three';
import { AtStop, Model } from '../Model.jsx';
import { COLORS } from '../settings.js';
import { box, combine, person, tube } from '../shapes.js';

const W = 12; // width of the counter

const table = (x, z) => ({
  slab: [tube(0.95, 0.1, x, 0.95, z)],
  grey: [tube(0.07, 0.95, x, 0, z), tube(0.4, 0.06, x, 0, z)],
  // three stools and two small glasses
  building: [0.6, 2.7, 4.8].map((a) => tube(0.32, 0.6, x + Math.cos(a) * 1.55, 0, z + Math.sin(a) * 1.55)),
  window: [tube(0.09, 0.24, x - 0.3, 1.05, z, 0.12), tube(0.09, 0.24, x + 0.25, 1.05, z + 0.2, 0.12)],
});

// The striped awning: red and white strips side by side, sloping down to the front.
const stripes = (offset) =>
  Array.from({ length: 6 }, (_, i) => {
    const width = W / 12 + 0.06;
    const x = -W / 2 + (i * 2 + offset + 0.5) * width - 0.05;
    return [
      box(width, 0.14, 4.2, 0, 0, 0).rotateX(0.36).translate(x, 4.5, -11.6),
      box(width, 0.7, 0.14, x, 3.08, -9.68), // the part that hangs down
    ];
  });

// Hostel Canteen: a counter with a red and white awning, tables, and people having a break.
const makeCanteen = () =>
  combine(
    {
      building: [
        box(W, 5.2, 0.4, 0, 0, -17.6), // back wall
        box(0.4, 5.2, 4.2, -W / 2, 0, -15.6),
        box(0.4, 5.2, 4.2, W / 2, 0, -15.6),
        ...person(-3.6, -14.8, 0.25), // behind the counter
        ...person(1.2, -14.8, 0.25),
        ...person(-1.4, -11.8),
        ...person(-7.4, -7.4),
      ],
      slab: [
        box(W + 0.8, 0.25, 5.2, 0, 5.2, -15.6), // roof
        box(W, 1.35, 1, 0, 0, -13.3), // counter
        box(W + 0.3, 0.14, 1.4, 0, 1.35, -13.3),
        box(W - 1, 0.1, 0.6, 0, 2.2, -17.2), // shelves
        box(W - 1, 0.1, 0.6, 0, 3.2, -17.2),
        ...stripes(1),
      ],
      red: stripes(0),
      window: [
        ...Array.from({ length: 9 }, (_, i) => tube(0.22, 0.6, -4.8 + i * 1.2, 2.3, -17.2)), // jars
        ...Array.from({ length: 9 }, (_, i) => tube(0.2, 0.5, -4.8 + i * 1.2, 3.3, -17.2)),
        tube(0.4, 0.8, 3.4, 1.49, -13.3), // tea pot
      ],
      grey: [
        tube(0.07, 3.8, -W / 2 + 0.2, 0, -9.8),
        tube(0.07, 3.8, W / 2 - 0.2, 0, -9.8),
        box(1, 0.7, 0.6, -0.6, 1.49, -13.3), // the till
      ],
    },
    table(-8.6, -9.4),
    table(-3.4, -6.4),
    table(1.4, -7)
  );

/** The giant glass of chai: a ribbed glass, like in every tea shop. */
function ChaiGlass() {
  const { glass, chai } = useMemo(() => {
    // A ribbed ring that gets wider towards the top
    const ribbed = (bottom, top, height, depth) => {
      const geometry = new THREE.CylinderGeometry(top, bottom, height, 96, 1, true).translate(0, height / 2, 0);
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const bump = 1 + Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 16) * depth;
        p.setX(i, p.getX(i) * bump);
        p.setZ(i, p.getZ(i) * bump);
      }
      geometry.computeVertexNormals();
      return geometry;
    };
    // The glass only starts above the tea. White glass in front of it would make the red look pink.
    return { glass: ribbed(2.3, 2.5, 1.5, 0.025), chai: ribbed(1.75, 2.3, 5.2, 0.025) };
  }, []);

  return (
    <group position={[9.6, 0, -11]}>
      <Model
        make={useMemo(
          () => () => ({
            slab: [tube(3, 0.3, 0, 0, 0, 3.3, 48), tube(1.75, 0.35, 0, 0.3, 0, 1.75, 48)], // saucer and thick bottom
            red: [tube(2.25, 0.06, 0, 5.8, 0, 2.25, 48)], // the surface of the tea
          }),
          []
        )}
      />
      <mesh geometry={chai} position={[0, 0.65, 0]} castShadow>
        <meshLambertMaterial color={COLORS.red} emissive={COLORS.red} emissiveIntensity={0.2} />
      </mesh>
      <mesh geometry={glass} position={[0, 5.85, 0]} castShadow>
        <meshLambertMaterial color="#FFFFFF" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function Canteen() {
  return (
    <AtStop id="hostel-canteen">
      {/* a bit to the left, so the big glass has room on the right */}
      <group position={[-2.6, 0, 0]}>
        <Model make={makeCanteen} />
        <ChaiGlass />
      </group>
    </AtStop>
  );
}
