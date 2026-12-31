import { useMemo } from 'react';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { makeSymbolTexture } from './textures.js';
import { useSceneSettings } from './SceneContext.js';
import Floaty from './Floaty.jsx';

const SYMBOLS = ['</>', '{ }', '( )', '=>', ';', '#', '[ ]', '&&', 'py', '01', '++', '<?>', 'fn', '//'];

// Glowing code symbols floating around the desk. Billboard = always faces the camera.
export default function FloatingSymbols() {
  const { quality, palette } = useSceneSettings();
  const count = quality === 'high' ? SYMBOLS.length : 8;

  // Bright cyan (values above 1 make it glow under bloom).
  const glow = useMemo(() => new THREE.Color(palette.symbols).multiplyScalar(palette.symbolBoost), [palette]);

  // Place symbols on a loose ring around the desk using the golden angle,
  // which spreads points evenly without looking like a grid.
  const items = useMemo(
    () =>
      SYMBOLS.slice(0, count).map((text, i) => {
        const angle = i * 2.39996;
        const radius = 2.6 + (i % 3) * 0.7;
        return {
          text,
          position: [Math.cos(angle) * radius, 0.6 + ((i * 0.37) % 1) * 2.2, Math.sin(angle) * radius - 0.6],
          scale: 0.35 + (i % 4) * 0.08,
          speed: 1 + (i % 5) * 0.3,
        };
      }),
    [count]
  );

  return items.map((item) => (
    <group key={item.text} position={item.position}>
      <Floaty speed={item.speed} rotationIntensity={0.2} floatIntensity={1.2}>
        <Billboard>
          <mesh scale={[item.scale * 2, item.scale, 1]}>
            <planeGeometry />
            <meshBasicMaterial
              map={makeSymbolTexture(item.text)}
              color={glow}
              transparent
              opacity={0.85}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </Billboard>
      </Floaty>
    </group>
  ));
}
