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

// Prepares all materials in the background first, then reports that the city can be shown.
// Without this the page would freeze for a moment on slower devices.
function ReadySignal({ onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    gl.compileAsync(scene, camera)
      .catch(() => {}) // if it fails, three.js simply prepares them while drawing
      .then(() => !cancelled && onReady());
    return () => {
      cancelled = true;
    };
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
  const handleReady = useState(() => () => {
    setReady(true);
    onReady();
  })[0];

  return (
    <Canvas
      flat // no colour correction, so our red stays exactly our red
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={slow ? 1 : isPhone ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ near: 1, far: 520 }}
    >
      <color attach="background" args={[COLORS.background]} />
      {/* white fog: hides where the city ends. The camera sets the
          distance for every stop, so the red things in front always stay pure red. */}
      <fog attach="fog" args={[COLORS.background, 70, 150]} />

      {/* Too few pictures per second? Then switch off the extra effects. */}
      {ready && <PerformanceMonitor bounds={() => [40, 60]} flipflops={0} onDecline={() => setSlow(true)} />}

      <CameraAndSun isPhone={isPhone} strong={strong} reducedMotion={reducedMotion} />
      <City />
      <AtStop id="home">
        <Letters position={[0, 0.02, -11.5]} />
      </AtStop>
      <Campus />
      <ComputerShop />
      <Canteen />
      <Hostel />
      <OpenWorld />
      <DriveIn />
      <Car start={ready} reducedMotion={reducedMotion} />

      <ReadySignal onReady={handleReady} />
      {effects && ready && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  );
}
