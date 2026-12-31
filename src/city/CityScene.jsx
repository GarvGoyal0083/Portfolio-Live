import { lazy, Suspense, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { COLORS } from './settings.js';
import City from './City.jsx';
import Letters from './Letters.jsx';
import Car from './Car.jsx';
import CameraAndSun from './Camera.jsx';
import { AtStop } from './Model.jsx';
import Campus from './models/Campus.jsx';
import ComputerShop from './models/ComputerShop.jsx';
import Canteen from './models/Canteen.jsx';
import Hostel from './models/Hostel.jsx';
import OpenWorld from './models/OpenWorld.jsx';
import DriveIn from './models/DriveIn.jsx';

const Effects = lazy(() => import('./Effects.jsx'));

// The city is built in this order, one part at a time.
const PARTS = [
  City,
  () => (
    <AtStop id="home">
      <Letters position={[0, 0.02, -11.5]} />
    </AtStop>
  ),
  Campus,
  ComputerShop,
  Canteen,
  Hostel,
  OpenWorld,
  DriveIn,
];

// A short break, so the browser can react to scrolling and clicks between two pieces of work.
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

// Draws every object once, also the ones that are hidden or behind the camera. This sends all
// shapes to the graphics card while the page is still loading, so the drive has no hiccups later.
async function warmUp(gl, scene, camera) {
  const before = [];
  const meshes = [];
  scene.traverse((object) => {
    before.push([object, object.visible, object.frustumCulled]);
    if (object.isMesh) meshes.push(object);
    object.visible = !object.isMesh;
    object.frustumCulled = false;
  });
  for (let i = 0; i < meshes.length; i += 6) {
    const few = meshes.slice(i, i + 6);
    few.forEach((mesh) => (mesh.visible = true));
    gl.render(scene, camera);
    few.forEach((mesh) => (mesh.visible = false));
    await pause();
  }
  for (const [object, visible, frustumCulled] of before) Object.assign(object, { visible, frustumCulled });
}

// Prepares all materials in the background first, and reports when the city can be shown.
// Until then nothing is drawn (see frameloop below). Without this the page would freeze,
// because the browser has to wait for the graphics card.
function ReadySignal({ effects, onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    const prepare = async () => {
      await gl.compileAsync(scene, camera);
      if (effects) {
        // With effects, the city is first drawn into a hidden picture, not on the screen.
        // That needs a second version of the materials.
        const hiddenPicture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
        gl.setRenderTarget(hiddenPicture);
        const prepared = gl.compileAsync(scene, camera);
        gl.setRenderTarget(null);
        await prepared;
        hiddenPicture.dispose();
      }
      if (!cancelled) await warmUp(gl, scene, camera);
    };
    prepare()
      .catch(() => {}) // if it fails, three.js simply prepares everything while drawing
      .then(() => !cancelled && onReady());
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, onReady]);
  return null;
}

/**
 * The 3D city.
 *   isPhone       = small screen: camera further away, small shadows, pixel ratio max 1.5
 *   strong        = powerful device: adds ambient occlusion and tilt-shift blur
 *   reducedMotion = the visitor asked their device for less movement
 *   onReady       = called once the city can be shown
 */
export default function CityScene({ isPhone, strong, reducedMotion, onReady }) {
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false); // true once the picture turns out not to be smooth
  const effects = strong && !slow;

  // Build the next part of the city after a short break.
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    if (built === PARTS.length) return;
    const timer = setTimeout(() => setBuilt(built + 1), 0);
    return () => clearTimeout(timer);
  }, [built]);

  const handleReady = useState(() => () => {
    setReady(true);
    onReady();
  })[0];

  return (
    <Canvas
      frameloop={ready ? 'always' : 'never'}
      flat // no colour correction, so our red stays exactly our red
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={slow ? 1 : isPhone ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // Checking every material for mistakes takes long, so only do it while developing.
        gl.debug.checkShaderErrors = import.meta.env.DEV;
      }}
      camera={{ near: 1, far: 520 }}
    >
      <color attach="background" args={[COLORS.background]} />
      {/* white fog: hides where the city ends. The camera sets the
          distance for every stop, so the red things in front always stay pure red. */}
      <fog attach="fog" args={[COLORS.background, 70, 150]} />

      {/* Too few pictures per second? Then switch off the extra effects. */}
      {ready && <PerformanceMonitor bounds={() => [40, 60]} flipflops={0} onDecline={() => setSlow(true)} />}

      <CameraAndSun isPhone={isPhone} strong={strong} reducedMotion={reducedMotion} />
      {PARTS.slice(0, built).map((Part, i) => (
        <Part key={i} />
      ))}
      <Car start={ready} reducedMotion={reducedMotion} />

      {built === PARTS.length && <ReadySignal effects={effects} onReady={handleReady} />}
      {effects && ready && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  );
}
