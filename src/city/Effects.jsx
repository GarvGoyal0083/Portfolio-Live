import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer, FXAA, N8AO, TiltShift2 } from '@react-three/postprocessing';
import { drive } from './drive.js';
import { real } from './real/mood.js';

// Extra polish for fast graphics cards only (see CityScene.jsx). This file is loaded separately,
// so all other devices never download it.
//   N8AO       = soft ambient occlusion: gentle shade in corners, like a real paper model
//   TiltShift2 = slight blur at the top and bottom, which makes the city look like a miniature
//   FXAA       = smooth edges (a cheap method, so the scene stays fluid)
export default function Effects() {
  const { gl, camera, invalidate } = useThree();
  const composer = useRef();
  const occlusion = useRef();
  const [prepared, setPrepared] = useState(false);
  const [inWhiteCity, setInWhiteCity] = useState(!real.shown); // the realistic city doesn't need them

  // The effects are big programs for the graphics card. Prepare them in the background and
  // switch them on afterwards, so the picture doesn't freeze.
  useEffect(() => {
    let cancelled = false;
    const scene = new THREE.Scene();
    const shape = new THREE.PlaneGeometry();
    for (const pass of composer.current.passes) {
      for (const value of Object.values(pass)) {
        const material = value?.isMaterial ? value : value?.material;
        if (material?.isMaterial) scene.add(new THREE.Mesh(shape, material));
      }
    }
    // Most effects draw into a hidden picture, the last one draws on the screen.
    const hiddenPicture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    gl.setRenderTarget(hiddenPicture);
    const first = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    Promise.all([first, gl.compileAsync(scene, camera)])
      .catch(() => {})
      .then(() => {
        hiddenPicture.dispose();
        if (!cancelled) setPrepared(true);
      });
    return () => {
      cancelled = true;
    };
  }, [gl, camera]);

  // Draw one new picture with the effects, also when nothing moves.
  useEffect(() => invalidate(), [invalidate, prepared]);

  // From high above the shade in the corners is too small to see, but it costs a lot of time
  // with so many buildings. It switches off while the red Services page covers the screen.
  useFrame(() => {
    if (inWhiteCity === real.shown) setInWhiteCity(!real.shown);
    if (occlusion.current) occlusion.current.enabled = drive.progress < 0.855;
  });

  return (
    <EffectComposer ref={composer} multisampling={0} enabled={prepared && inWhiteCity}>
      <N8AO
        ref={occlusion}
        quality="performance"
        halfRes
        aoRadius={2.6}
        distanceFalloff={1}
        intensity={2}
        color="black"
      />
      <TiltShift2 blur={0.09} taper={0.7} start={[0, 0.46]} end={[1, 0.46]} samples={5} />
      <FXAA />
    </EffectComposer>
  );
}
