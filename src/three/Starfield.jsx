import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useSceneSettings } from './SceneContext.js';

// Thousands of tiny points far away = stars. Phones get fewer of them.
export default function Starfield() {
  const { quality, reducedMotion, palette } = useSceneSettings();
  const count = quality === 'high' ? 3000 : 900;
  const ref = useRef();

  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const white = new THREE.Color(palette.stars);
    const cyan = new THREE.Color(palette.sparkles);
    for (let i = 0; i < count; i++) {
      // random point inside a thick spherical shell (radius 20–60)
      const r = 20 + Math.random() * 40;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      // ~15% of stars are tinted with the accent colour
      (Math.random() < 0.15 ? cyan : white).toArray(colors, i * 3);
    }
    return { positions, colors };
  }, [count, palette]);

  // Slowly rotate the whole sky.
  useFrame((_, delta) => {
    if (!reducedMotion && ref.current) ref.current.rotation.y += delta * 0.01;
  });

  return (
    <>
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.14} sizeAttenuation vertexColors transparent opacity={0.9} depthWrite={false} />
      </points>
      {/* glowing dust drifting around the desk */}
      <Sparkles
        count={quality === 'high' ? 70 : 25}
        scale={[7, 4, 5]}
        position={[0, 1, 0]}
        size={2.5}
        speed={reducedMotion ? 0 : 0.3}
        color={palette.sparkles}
        opacity={0.7}
      />
    </>
  );
}
