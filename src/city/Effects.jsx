import { EffectComposer, FXAA, N8AO, TiltShift2 } from '@react-three/postprocessing';

// Extra polish for strong devices only. This file is loaded separately, so phones never download it.
//   N8AO       = soft ambient occlusion: gentle shade in corners, like a real paper model
//   TiltShift2 = slight blur at the top and bottom, which makes the city look like a miniature
//   FXAA       = smooth edges (a cheap method, so the scene stays fluid)
export default function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <N8AO quality="performance" halfRes aoRadius={2.6} distanceFalloff={1} intensity={2} color="black" />
      <TiltShift2 blur={0.09} taper={0.7} start={[0, 0.46]} end={[1, 0.46]} samples={5} />
      <FXAA />
    </EffectComposer>
  );
}
