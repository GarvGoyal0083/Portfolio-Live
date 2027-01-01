import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getStopFrame, makePlace } from './road.js';
import { getShot } from './stops.js';
import { drive, needsToDrive, updateDrive } from './drive.js';
import { keepDrawing, updateView } from './view.js';
import { real, sunlight, turnSun, updateMood } from './real/mood.js';

const UP = new THREE.Vector3(0, 1, 0);
const SUN_TURN = THREE.MathUtils.degToRad(-52); // the sun stands to the left of the camera ...
const SUN_HEIGHT = Math.tan(THREE.MathUtils.degToRad(22)); // ... and low, for long shadows

const HIGH = 0.87; // from this point of the lap on, the camera is high above the city

// Filled again for every picture. Making new objects each time would cause small hiccups,
// because the browser has to clean up the old ones.
const place = makePlace();
const shot = {};
const target = new THREE.Vector3();
const toSun = new THREE.Vector3();

/**
 * Moves the camera along the outside of the loop while the page scrolls, like a film camera
 * on rails. The sun turns with it, so every stop is well lit and has long shadows.
 */
export default function CameraAndSun({ isPhone, strong, reducedMotion }) {
  const { camera, size, scene, invalidate } = useThree();
  const sun = sunlight;
  const shadows = useRef({ skipped: false, drawnAt: 0 }).current;

  // Start drawing when scrolling (or a page that changed its height) means that the car has to
  // move. In all other cases nothing is drawn, for example while Services covers the city.
  useEffect(() => {
    const check = () => {
      if (needsToDrive(reducedMotion)) invalidate();
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    const pageHeight = new ResizeObserver(check);
    pageHeight.observe(document.body);
    return () => {
      window.removeEventListener('scroll', check);
      pageHeight.disconnect();
    };
  }, [invalidate, reducedMotion]);

  // -1 = runs before the car and the models, so they already use the new position
  useFrame((_, delta) => {
    const moving = updateDrive(Math.min(delta, 0.05), reducedMotion);
    if (moving) keepDrawing();
    getShot(drive.progress, isPhone, shot);
    updateMood(drive.progress, isPhone, shot, scene.fog.color); // realistic or white city? how thick is the haze?
    scene.background.copy(scene.fog.color);
    const { position, forward, outside } = getStopFrame(drive.progress, place);

    // Where the camera stands and what it looks at
    target.copy(position).addScaledVector(outside, -shot.lookAt[1]).setY(shot.lookAt[0]);
    camera.position
      .copy(position)
      .addScaledVector(outside, shot.distance)
      .addScaledVector(forward, shot.sideways)
      .setY(shot.height);
    camera.lookAt(target);

    // On a narrower screen, use a wider lens so the subject still fits.
    const { width, height } = size;
    const wider = Math.max(1, shot.aspect / (width / height));
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(shot.fov / 2)) * wider));

    // Where the fog is completely white there is nothing to see, so the camera's view ends there.
    // Everything behind it is not drawn at all.
    [scene.fog.near, scene.fog.far] = shot.fog;
    camera.far = Math.max(shot.fog[1], 62); // at least as far as my car, which has no fog

    // Move the picture sideways without turning the camera (like a shift lens),
    // so the subject sits on the right and leaves room for the text on the left.
    camera.setViewOffset(
      width,
      height,
      (0.5 - shot.subjectAt[0]) * width,
      (0.5 - shot.subjectAt[1]) * height,
      width,
      height
    ); // this also updates the lens settings from above
    updateView(camera);

    // The sun: turned away from the camera direction, always at the same height
    toSun.copy(camera.position).sub(target).setY(0).normalize().applyAxisAngle(UP, SUN_TURN);
    toSun.setY(SUN_HEIGHT).normalize();
    turnSun(drive.progress, toSun);
    sun.current.position.copy(target).addScaledVector(toSun, 200);
    sun.current.target.position.copy(target);
    sun.current.target.updateMatrixWorld();
    const area = sun.current.shadow.camera;
    // (in the realistic city Car.jsx does this, because only the car throws a live shadow there)
    if (!real.shown && area.right !== shot.shadows) {
      area.left = area.bottom = -shot.shadows;
      area.right = area.top = shot.shadows;
      area.updateProjectionMatrix();
    }

    // During the climb at the end, the sun throws the shadows of the whole city. That takes long, and
    // from so high nobody can see them change between two pictures. So every second picture
    // uses the shadows of the one before. After a jump, and when the car stops, they are always new.
    const near = Math.abs(drive.progress - shadows.drawnAt) < 0.005;
    shadows.skipped = moving && drive.progress > HIGH && near && !shadows.skipped;
    if (!shadows.skipped) shadows.drawnAt = drive.progress;
    sun.current.shadow.autoUpdate = !shadows.skipped;
  }, -1);

  const mapSize = strong ? 2048 : 1536;
  return (
    <>
      {/* soft light from the whole sky, slightly darker from below */}
      <hemisphereLight args={['#FFFFFF', '#DDE1E6', 1.42]} />
      <directionalLight
        ref={sun}
        intensity={3.7}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        shadow-radius={strong ? 3 : 2.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.07}
      >
        <orthographicCamera attach="shadow-camera" args={[-50, 50, 50, -50, 1, 480]} />
      </directionalLight>
    </>
  );
}
