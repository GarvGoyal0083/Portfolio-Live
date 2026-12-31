import { useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getRoadPoint } from './road.js';

// How the camera films the Home stop. It stands outside the loop and looks in.
//   distance / height = how far from the road and how high it stands
//   sideways          = steps along the road, so we see the letters at an angle
//   lookAt            = [height, how far inside the loop] of the point it looks at
//   aspect            = the screen shape (width / height) this was designed for
//   subjectAt         = where that point sits on the screen (0.5, 0.5 is the middle)
const HOME = {
  desktop: { distance: 43, height: 20, sideways: -15, lookAt: [3, 9], subjectAt: [0.7, 0.55], fov: 32, aspect: 1.6 },
  phone: { distance: 47, height: 22, sideways: -12, lookAt: [3, 9], subjectAt: [0.51, 0.66], fov: 36, aspect: 0.92 },
};

const SHADOW_AREA = 52; // the sun only draws shadows this far around the subject

/**
 * Camera and sun together. The sun always stands behind the camera's left shoulder,
 * low in the sky, so every stop is well lit and has long shadows.
 */
export default function CameraAndSun({ isPhone, strong }) {
  const { camera, size } = useThree();
  const sun = useRef();

  useLayoutEffect(() => {
    const shot = isPhone ? HOME.phone : HOME.desktop;
    const { position, forward, outside } = getRoadPoint(0);

    const target = position.clone().addScaledVector(outside, -shot.lookAt[1]).setY(shot.lookAt[0]);
    camera.position
      .copy(position)
      .addScaledVector(outside, shot.distance)
      .addScaledVector(forward, shot.sideways)
      .setY(shot.height);
    // On a narrower screen, use a wider lens so the letters still fit.
    const { width, height } = size;
    const wider = Math.max(1, shot.aspect / (width / height));
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(shot.fov / 2)) * wider));
    camera.lookAt(target);

    // Move the picture sideways without turning the camera (like a shift lens),
    // so the letters sit on the right and leave room for the text on the left.
    camera.setViewOffset(
      width,
      height,
      (0.5 - shot.subjectAt[0]) * width,
      (0.5 - shot.subjectAt[1]) * height,
      width,
      height
    );
    camera.updateProjectionMatrix();

    // The sun: 50 degrees to the left of the camera, 26 degrees above the ground.
    const toCamera = camera.position.clone().sub(target).setY(0).normalize();
    toCamera.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-50));
    toCamera.setY(Math.tan(THREE.MathUtils.degToRad(26)));
    sun.current.position.copy(target).addScaledVector(toCamera.normalize(), 100);
    sun.current.target.position.copy(target);
    sun.current.target.updateMatrixWorld();
  }, [camera, size, isPhone]);

  const mapSize = strong ? 2048 : 1536;
  return (
    <>
      {/* soft light from the whole sky, slightly darker from below */}
      <hemisphereLight args={['#FFFFFF', '#DDE1E6', 1.75]} />
      <directionalLight
        ref={sun}
        intensity={2.75}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        shadow-radius={strong ? 3 : 2.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-SHADOW_AREA, SHADOW_AREA, SHADOW_AREA, -SHADOW_AREA, 1, 260]}
        />
      </directionalLight>
    </>
  );
}
