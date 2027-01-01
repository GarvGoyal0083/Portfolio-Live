import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from './settings.js';
import City from './City.jsx';
import Letters from './Letters.jsx';
import Car from './Car.jsx';
import { loadRealCar } from './realCar.js';
import CameraAndSun from './Camera.jsx';
import { makeShadowsFaster } from './shadows.js';
import Quality, { measureSpeed } from './Quality.jsx';
import { AtStop } from './Model.jsx';
import Campus from './models/Campus.jsx';
import ComputerShop from './models/ComputerShop.jsx';
import Canteen from './models/Canteen.jsx';
import Hostel from './models/Hostel.jsx';
import OpenWorld from './models/OpenWorld.jsx';
import DriveIn from './models/DriveIn.jsx';

makeShadowsFaster();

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

// The sharpness of the picture (pixel ratio), best first. Not smooth? Then one step down.
// Fast graphics cards start at 1.75. The others start at 1.5: that is still sharp, and Intel UHD
// graphics can draw it 60 times per second, also in the climb at the end.
const SHARPNESS = [1.5, 1.25, 1];
const SHARPNESS_FAST = [1.75, ...SHARPNESS];

// The extra effects make a picture take about 4 times as long. So they only switch on when
// the device draws the plain city in less than this many milliseconds.
const FAST = 2;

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

// Loads the detailed red car while the city is being built. It gives the car to onLoad when it can be
// shown without a hiccup. If the file is missing, the simple car just stays.
function CarLoader({ onLoad }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    loadRealCar()
      .then(async (car) => {
        await gl.compileAsync(car.model, camera, scene);
        if (!cancelled) onLoad(car);
      })
      .catch(() => {
        if (!cancelled) onLoad(null);
      });
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, onLoad]);
  return null;
}

// Prepares all materials in the background first, and reports when the city can be shown.
// Until then nothing is drawn (see frameloop below). Without this the page would freeze,
// because the browser has to wait for the graphics card.
function ReadySignal({ strong, onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    const prepare = async () => {
      await gl.compileAsync(scene, camera);
      if (!cancelled) await warmUp(gl, scene, camera);
      const fast = !cancelled && strong && (await measureSpeed(gl, scene, camera)) < FAST;
      if (fast) {
        // With effects, the city is first drawn into a hidden picture, not on the screen.
        // That needs a second version of the materials.
        const hiddenPicture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
        gl.setRenderTarget(hiddenPicture);
        const prepared = gl.compileAsync(scene, camera);
        gl.setRenderTarget(null);
        await prepared;
        hiddenPicture.dispose();
      }
      return fast;
    };
    prepare()
      .catch(() => false) // if it fails, three.js simply prepares everything while drawing
      .then((fast) => !cancelled && onReady(fast));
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
 *   strong        = powerful computer: finer shadows. If the graphics card is fast too,
 *                   it also gets ambient occlusion and tilt-shift blur
 *   reducedMotion = the visitor asked their device for less movement
 *   onReady       = called once the city can be shown
 */
export default function CityScene({ isPhone, strong, reducedMotion, onReady }) {
  const [ready, setReady] = useState(false);
  const [fast, setFast] = useState(false); // is the graphics card clearly fast enough for more?
  const [effects, setEffects] = useState(false); // every device starts without them
  const [step, setStep] = useState(0); // which SHARPNESS is used
  const [realCar, setRealCar] = useState(); // the detailed car. null = could not be loaded
  const memory = useRef({ triedSharper: false, keepStep: false }).current;

  // Not smooth: first drop the effects, then make the picture a little less sharp.
  const handleSlow = () => {
    if (memory.triedSharper) memory.keepStep = true; // sharper was too much, so don't try again
    if (effects) setEffects(false);
    else setStep(Math.min(step + 1, steps.length - 1));
  };
  // Smooth for a while: maybe the computer was only busy for a moment. Try one step up again.
  const handleSmooth = () => {
    if (step === 0 || memory.keepStep) return;
    memory.triedSharper = true;
    setStep(step - 1);
  };
  const steps = fast ? SHARPNESS_FAST : SHARPNESS;
  const sharpness = steps[Math.min(step, steps.length - 1)];

  // Build the next part of the city after a short break.
  const [built, setBuilt] = useState(0);
  useEffect(() => {
    if (built === PARTS.length) return;
    const timer = setTimeout(() => setBuilt(built + 1), 0);
    return () => clearTimeout(timer);
  }, [built]);

  const handleReady = useState(() => (isFast) => {
    setFast(isFast);
    setEffects(isFast);
    setReady(true);
    onReady();
  })[0];

  return (
    <Canvas
      frameloop={ready ? 'demand' : 'never'} // demand = only draw when something moves (see view.js)
      flat // no colour correction, so our red stays exactly our red
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, sharpness]}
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

      {ready && <Quality onSlow={handleSlow} onSmooth={handleSmooth} />}

      <CameraAndSun isPhone={isPhone} strong={strong} reducedMotion={reducedMotion} />
      {PARTS.slice(0, built).map((Part, i) => (
        <Part key={i} />
      ))}
      <Car start={ready} realCar={realCar} reducedMotion={reducedMotion} />
      <CarLoader onLoad={setRealCar} />

      {built === PARTS.length && <ReadySignal strong={strong} onReady={handleReady} />}
      {effects && ready && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  );
}
