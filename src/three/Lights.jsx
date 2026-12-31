import { ACCENT } from './colors.js';
import { useSceneSettings } from './SceneContext.js';

// Soft overall light + one cool key light + cyan accent lights that make the desk glow.
export default function Lights() {
  const { palette } = useSceneSettings();
  return (
    <>
      <ambientLight intensity={palette.ambient} />
      <hemisphereLight args={['#BFEFFF', '#05070A', 0.5]} />
      {/* main light from the top-left */}
      <directionalLight position={[-4, 6, 4]} intensity={1.4} color="#E8F6FF" />
      {/* cyan glow spilling out of the monitor onto the desk */}
      <pointLight position={[0.2, 1.1, 0.6]} intensity={6} distance={6} decay={2} color={ACCENT} />
      {/* cyan rim light from behind, outlines the objects against the dark */}
      <pointLight position={[0, 2.5, -3]} intensity={14} distance={10} decay={2} color={ACCENT} />
    </>
  );
}
