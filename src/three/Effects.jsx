import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

// Post-processing = effects applied to the finished image.
// Bloom makes bright things (screens, cyan lights) glow. Only used on 'high' quality,
// and this file is lazy-loaded, so phones never even download it.
export default function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={1.3} luminanceThreshold={0.5} luminanceSmoothing={0.2} radius={0.75} />
      <Vignette eskil={false} offset={0.25} darkness={0.7} />
    </EffectComposer>
  );
}
