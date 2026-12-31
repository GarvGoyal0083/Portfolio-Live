import { Float } from '@react-three/drei';
import { useSceneSettings } from './SceneContext.js';

// Wraps objects so they bob gently up and down.
// If the user prefers reduced motion, it renders a plain (still) group instead.
export default function Floaty({ children, speed = 1.4, rotationIntensity = 0.3, floatIntensity = 0.5 }) {
  const { reducedMotion } = useSceneSettings();
  if (reducedMotion) return <group>{children}</group>;
  return (
    <Float speed={speed} rotationIntensity={rotationIntensity} floatIntensity={floatIntensity} floatingRange={[-0.06, 0.06]}>
      {children}
    </Float>
  );
}
