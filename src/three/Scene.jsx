import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { SceneContext } from './SceneContext.js';
import { setLoadProgress } from '../lib/loadingStore.js';
import { SCENE_THEMES } from './colors.js';
import Lights from './Lights.jsx';
import DeskSetup from './DeskSetup.jsx';
import FloatingSymbols from './FloatingSymbols.jsx';
import Starfield from './Starfield.jsx';
import CameraRig from './CameraRig.jsx';

// Bloom is loaded separately, only when quality is 'high'.
const Effects = lazy(() => import('./Effects.jsx'));

// This line runs as soon as the 3D code (three.js etc.) has finished downloading.
setLoadProgress(60);

/**
 * Keeps its children hidden until all their shaders are compiled, then shows them.
 *
 * Why: before the graphics card can draw a material, it must compile a small program
 * (a "shader") for it. Done the normal way, that happens in the first frame and can
 * freeze a phone for ~0.5 s. `compileAsync` compiles them in the background instead,
 * so the page stays responsive while the loading bar finishes.
 */
function CompileGate({ children, onReady }) {
  const group = useRef();
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let cancelled = false;
    gl.compileAsync(scene, camera)
      .catch(() => {}) // if anything goes wrong, just show the scene anyway
      .then(() => {
        if (cancelled) return;
        group.current.visible = true;
        // wait one frame so the scene has really been drawn before we say "done"
        requestAnimationFrame(() => onReady());
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <group ref={group} visible={false}>
      {children}
    </group>
  );
}

/**
 * The full-screen 3D background.
 * Props:
 *   quality       'high' | 'low'
 *   reducedMotion true = no floating / parallax
 *   onDecline     called if the frame rate is poor, so the app can switch to 'low'
 */
export default function Scene({ quality, theme = 'dark', reducedMotion, onDecline }) {
  const high = quality === 'high';
  const palette = SCENE_THEMES[theme]; // colours for the current dark/light theme
  const [ready, setReady] = useState(false);

  const handleReady = () => {
    setReady(true);
    setLoadProgress(100); // tells the loading screen to fade out
  };

  return (
    <SceneContext.Provider value={{ quality, reducedMotion, theme, palette }}>
      <Canvas
        // dpr = pixel density. Capping it keeps phones with very sharp screens fast.
        dpr={high ? [1, 2] : [1, 1.25]}
        gl={{ antialias: high, powerPreference: 'high-performance' }}
        camera={{ fov: 40, near: 0.1, far: 150, position: [0, 1.7, 7] }}
        onCreated={({ gl }) => {
          // Speed trick: by default three.js asks the graphics card to report errors for
          // every shader, which makes the page wait. We only need that while developing.
          gl.debug.checkShaderErrors = import.meta.env.DEV;
          setLoadProgress(85);
        }}
      >
        <color attach="background" args={[palette.background]} />
        <fog attach="fog" args={[palette.background, 12, 40]} />

        {/* If FPS stays low for a while, drop to the light scene automatically. */}
        {ready && <PerformanceMonitor onDecline={onDecline} />}

        <CameraRig />
        <Lights />

        <CompileGate onReady={handleReady}>
          <DeskSetup />
          <FloatingSymbols />
          <Starfield />
        </CompileGate>

        {/* Bloom glow: desktop only, added after the scene is showing */}
        {/* (skipped in light theme: glow would wash out a bright background) */}
        {high && ready && theme === 'dark' && (
          <Suspense fallback={null}>
            <Effects />
          </Suspense>
        )}
      </Canvas>
    </SceneContext.Provider>
  );
}
