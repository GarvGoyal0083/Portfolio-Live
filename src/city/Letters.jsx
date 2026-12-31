import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAP_HEIGHT, LETTERS, WORD_WIDTH } from './letterShapes.js';
import { COLORS, LETTER_DEPTH, LETTER_HEIGHT } from './settings.js';

// Follows a list of drawing commands with a three.js path (see letterShapes.js).
function draw(path, commands) {
  for (const [type, ...n] of commands) {
    if (type === 'M') path.moveTo(...n);
    if (type === 'L') path.lineTo(...n);
    if (type === 'Q') path.quadraticCurveTo(...n);
  }
  path.closePath();
  return path;
}

function makeWord() {
  const scale = LETTER_HEIGHT / CAP_HEIGHT; // font units → city units
  const bevel = 0.09;
  const letters = LETTERS.map(({ x, outline, holes }) => {
    const shape = draw(new THREE.Shape(), outline);
    shape.holes = holes.map((hole) => draw(new THREE.Path(), hole));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: (LETTER_DEPTH - bevel * 2) / scale,
      curveSegments: 6,
      bevelEnabled: true,
      bevelThickness: bevel / scale,
      bevelSize: bevel / scale,
      bevelOffset: -bevel / scale, // keep the real letter size
      bevelSegments: 2,
    });
    return geometry.translate(x, 0, 0);
  });
  const word = mergeGeometries(letters);
  word.translate(-WORD_WIDTH / 2, 0, 0); // centre it
  word.scale(scale, scale, scale);
  return word;
}

/** The huge red GARV that stands beside the road like a row of buildings. */
export default function Letters(props) {
  const geometry = useMemo(makeWord, []);
  return (
    <mesh geometry={geometry} castShadow receiveShadow {...props}>
      {/* a little light of its own, so the front is exactly our red */}
      <meshLambertMaterial color={COLORS.red} emissive={COLORS.red} emissiveIntensity={0.2} />
    </mesh>
  );
}
