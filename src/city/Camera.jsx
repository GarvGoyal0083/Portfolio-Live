import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getStopFrame } from './road.js';
import { getShot } from './stops.js';
import { drive, updateDrive } from './drive.js';

const UP = new THREE.Vector3(0, 1, 0);
const SUN_TURN = THREE.MathUtils.degToRad(-52); // the sun stands to the left of the camera ...
const SUN_HEIGHT = Math.tan(THREE.MathUtils.degToRad(22)); // ... and low, for long shadows

/**
 * Moves the camera along the outside of the loop while the page scrolls, like a film camera
 * on rails. The sun turns with it, so every stop is well lit and has long shadows.
 */
export default function CameraAndSun({ isPhone, strong, reducedMotion }) {
  const { camera, size, scene } = useThree();
  const sun = useRef();

  // -1 = runs before everything else, so the car already uses the new position
  useFrame((_, delta) => {
    updateDrive(Math.min(delta, 0.05), reducedMotion);
    const shot = getShot(drive.progress, isPhone);
    const { position, forward, outside } = getStopFrame(drive.progress);

    // Where the camera stands and what it looks at
    const target = position.clone().addScaledVector(outside, -shot.lookAt[1]).setY(shot.lookAt[0]);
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

    // Move the picture sideways without turning the camera (like a shift lens),
    // so the subject sits on the right and leaves room for the text on the left.
    camera.setViewOffset(
      width,
      height,
      (0.5 - shot.subjectAt[0]) * width,
      (0.5 - shot.subjectAt[1]) * height,
      width,
      height
    );
    camera.updateProjectionMatrix();

    if (scene.fog) [scene.fog.near, scene.fog.far] = shot.fog;

    // The sun: turned away from the camera direction, always at the same height
    const toSun = camera.position.clone().sub(target).setY(0).normalize().applyAxisAngle(UP, SUN_TURN);
    toSun.setY(SUN_HEIGHT).normalize();
    sun.current.position.copy(target).addScaledVector(toSun, 200);
    sun.current.target.position.copy(target);
    sun.current.target.updateMatrixWorld();
    const area = sun.current.shadow.camera;
    if (area.right !== shot.shadows) {
      area.left = area.bottom = -shot.shadows;
      area.right = area.top = shot.shadows;
      area.updateProjectionMatrix();
    }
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
