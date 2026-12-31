import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sections } from '../data/site.js';
import { useSceneSettings } from './SceneContext.js';

// ------------------------------------------------------------
// Camera "stops", one per page section (same order as `sections` in data/site.js).
//   pos  = where the camera stands
//   look = the point it looks at
// While you scroll between two sections, the camera glides between their stops.
// ------------------------------------------------------------
const DESKTOP_STOPS = [
  { pos: [1.2, 2.1, 9.4], look: [-2.55, 0.5, 0] }, // home: wide shot, desk sits on the right (text on the left)
  { pos: [-3.6, 1.6, 3.4], look: [0.9, 0.8, -0.4] }, // about: side view of the monitor
  { pos: [-0.2, 1.3, 3.0], look: [-1.3, 0.55, 0.1] }, // projects: close to the laptop
  { pos: [1.5, 5.4, 3.4], look: [0, 0, 0] }, // services: top-down view of the whole desk
  { pos: [3.0, 0.9, 2.9], look: [1.4, 0.4, 0.4] }, // contact: close-up of the controller
];

// On tall phone screens the desk needs more room, so we pull the camera back.
const MOBILE_STOPS = DESKTOP_STOPS.map((stop, i) => {
  if (i === 0) return { pos: [0, 3.4, 12.5], look: [0, 2.3, 0] }; // home: desk in the lower half, text above
  const look = new THREE.Vector3(...stop.look);
  const pos = new THREE.Vector3(...stop.pos).sub(look).multiplyScalar(1.6).add(look);
  return { pos: pos.toArray(), look: stop.look };
});

// Smoothstep = ease in/out, so the camera doesn't start and stop abruptly.
const ease = (t) => t * t * (3 - 2 * t);

export default function CameraRig() {
  const { camera, size } = useThree();
  const { reducedMotion } = useSceneSettings();

  const mouse = useRef({ x: 0, y: 0 });
  const sectionTops = useRef([]);
  const currentLook = useRef(new THREE.Vector3());
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const isMobile = size.width / size.height < 0.9;
  const stops = isMobile ? MOBILE_STOPS : DESKTOP_STOPS;

  // Remember where each section starts on the page (re-measured when the layout changes).
  useEffect(() => {
    const measure = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      sectionTops.current = sections.map(({ id }) => {
        const el = document.getElementById(id);
        const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
        // Cap at the max scroll so the last stop is reachable even if the last section is short.
        return Math.min(top, maxScroll);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Track the mouse as -1..1 on both axes (only real mice, not touch).
  useEffect(() => {
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Start exactly at the first stop, so there is no swoop on page load.
  useEffect(() => {
    camera.position.set(...stops[0].pos);
    currentLook.current.set(...stops[0].look);
    camera.lookAt(currentLook.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Runs every frame (~60 times a second).
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1); // avoid big jumps after switching tabs
    const tops = sectionTops.current;
    const y = window.scrollY;

    // 1. Which two sections are we between, and how far (t = 0..1)?
    let index = 0;
    while (index < tops.length - 1 && y >= tops[index + 1]) index++;
    const next = Math.min(index + 1, stops.length - 1);
    const span = (tops[next] ?? 0) - (tops[index] ?? 0);
    const t = span > 0 ? ease(THREE.MathUtils.clamp((y - tops[index]) / span, 0, 1)) : 0;

    // 2. Blend between the two stops.
    targetPos.fromArray(stops[index].pos).lerp(tmp.fromArray(stops[next].pos), t);
    targetLook.fromArray(stops[index].look).lerp(tmp.fromArray(stops[next].look), t);

    // 3. Mouse parallax: nudge the camera a little towards the cursor.
    if (!reducedMotion) {
      targetPos.x += mouse.current.x * 0.45;
      targetPos.y += -mouse.current.y * 0.25;
    }

    // 4. Move smoothly towards the target ("damping"). Reduced motion = snap faster, no drift.
    const k = reducedMotion ? 1 : 1 - Math.exp(-3.5 * delta);
    camera.position.lerp(targetPos, k);
    currentLook.current.lerp(targetLook, k);
    camera.lookAt(currentLook.current);
  });

  return null;
}
