import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Grid, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ACCENT, DESK, METAL, PLASTIC } from './colors.js';
import { makeCodeTexture } from './textures.js';
import { useSceneSettings } from './SceneContext.js';
import Floaty from './Floaty.jsx';

// Everything here is built from simple shapes (boxes, cylinders, capsules) in code,
// so there are no 3D model files to download. "flatShading" gives the low-poly look.

/* ---------- Desk: a tabletop on four legs ---------- */
function Desk() {
  const legs = [
    [-1.9, -0.76, -0.9],
    [1.9, -0.76, -0.9],
    [-1.9, -0.76, 0.9],
    [1.9, -0.76, 0.9],
  ];
  return (
    <group>
      <mesh>
        <boxGeometry args={[4.2, 0.12, 2.1]} />
        <meshStandardMaterial color={DESK} roughness={0.7} flatShading />
      </mesh>
      {/* thin glowing strip along the front edge */}
      <mesh position={[0, -0.02, 1.056]}>
        <boxGeometry args={[4.2, 0.015, 0.01]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      {legs.map((p, i) => (
        <mesh key={i} position={p}>
          <boxGeometry args={[0.1, 1.4, 0.1]} />
          <meshStandardMaterial color={METAL} roughness={0.5} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Screen: a glowing plane showing scrolling fake code ---------- */
function CodeScreen({ args, seed, position }) {
  const { reducedMotion } = useSceneSettings();
  const texture = useMemo(() => makeCodeTexture({ seed }), [seed]);

  // Slowly scroll the code upward each frame (skipped for reduced motion).
  useFrame((_, delta) => {
    if (!reducedMotion) texture.offset.y -= delta * 0.025;
  });

  return (
    <mesh position={position}>
      <planeGeometry args={args} />
      {/* toneMapped=false keeps the colours bright enough to trigger the bloom glow */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

/* ---------- Monitor ---------- */
function Monitor() {
  return (
    <group position={[0.25, 0.06, -0.55]}>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.6, 0.04, 0.35]} />
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.34, -0.05]}>
        <boxGeometry args={[0.08, 0.62, 0.08]} />
        <meshStandardMaterial color={METAL} metalness={0.7} roughness={0.4} />
      </mesh>
      <group position={[0, 1.0, 0]}>
        <mesh>
          <boxGeometry args={[2.0, 1.16, 0.06]} />
          <meshStandardMaterial color={PLASTIC} roughness={0.6} />
        </mesh>
        <CodeScreen args={[1.9, 1.06]} seed={11} position={[0, 0, 0.031]} />
      </group>
    </group>
  );
}

/* ---------- Laptop (base + opened lid) ---------- */
function Laptop() {
  return (
    <group position={[-1.3, 0.06, 0.15]} rotation={[0, 0.45, 0]}>
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[1.0, 0.05, 0.68]} />
        <meshStandardMaterial color="#2A313C" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* the lid pivots from the back edge of the base */}
      <group position={[0, 0.05, -0.34]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.34, -0.015]}>
          <boxGeometry args={[1.0, 0.68, 0.03]} />
          <meshStandardMaterial color="#2A313C" metalness={0.5} roughness={0.4} />
        </mesh>
        <CodeScreen args={[0.92, 0.6]} seed={42} position={[0, 0.34, 0.001]} />
      </group>
    </group>
  );
}

/* ---------- Keyboard: one board + 56 keys drawn with a single InstancedMesh ---------- */
function Keyboard() {
  const keysRef = useRef();
  const positions = useMemo(() => {
    const list = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 14; col++) {
        list.push([-0.585 + col * 0.09, 0.035, -0.135 + row * 0.09]);
      }
    }
    return list;
  }, []);

  // Instancing = draw many copies of one shape in a single GPU call (much faster).
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach((p, i) => {
      dummy.position.set(...p);
      dummy.updateMatrix();
      keysRef.current.setMatrixAt(i, dummy.matrix);
    });
    keysRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group position={[0.25, 0.06, 0.45]}>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[1.34, 0.025, 0.42]} />
        <meshStandardMaterial color={METAL} roughness={0.6} />
      </mesh>
      <instancedMesh ref={keysRef} args={[undefined, undefined, positions.length]}>
        <boxGeometry args={[0.072, 0.025, 0.072]} />
        <meshStandardMaterial color="#2E3742" roughness={0.5} emissive={ACCENT} emissiveIntensity={0.08} />
      </instancedMesh>
    </group>
  );
}

/* ---------- Gaming controller (floats above the desk) ---------- */
function ControllerMaterial() {
  return <meshStandardMaterial color="#1E2530" roughness={0.45} flatShading />;
}

function Controller() {
  return (
    <group position={[1.45, 0.45, 0.45]} rotation={[0.5, -0.5, 0.1]} scale={1.1}>
      <Floaty speed={2} rotationIntensity={0.6} floatIntensity={0.8}>
        <RoundedBox args={[0.7, 0.12, 0.36]} radius={0.05} smoothness={2}>
          <ControllerMaterial />
        </RoundedBox>
        {/* left + right grips */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.26, -0.04, 0.17]} rotation={[1.9, 0, side * -0.3]}>
            <capsuleGeometry args={[0.09, 0.18, 3, 8]} />
            <ControllerMaterial />
          </mesh>
        ))}
        {/* thumbsticks */}
        {[
          [-0.13, 0.08, 0.06],
          [0.1, 0.08, 0.1],
        ].map((p, i) => (
          <mesh key={i} position={p}>
            <cylinderGeometry args={[0.045, 0.05, 0.05, 10]} />
            <meshStandardMaterial color="#0C0F14" roughness={0.8} />
          </mesh>
        ))}
        {/* D-pad: two crossed boxes */}
        <group position={[-0.22, 0.07, -0.04]}>
          <mesh>
            <boxGeometry args={[0.1, 0.02, 0.032]} />
            <meshStandardMaterial color="#0C0F14" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.032, 0.02, 0.1]} />
            <meshStandardMaterial color="#0C0F14" />
          </mesh>
        </group>
        {/* four glowing face buttons */}
        {[
          [0.22, -0.08],
          [0.22, 0.0],
          [0.18, -0.04],
          [0.26, -0.04],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.07, z]}>
            <sphereGeometry args={[0.02, 8, 6]} />
            <meshBasicMaterial color={ACCENT} toneMapped={false} />
          </mesh>
        ))}
        {/* light bar */}
        <mesh position={[0, 0.062, -0.12]}>
          <boxGeometry args={[0.2, 0.01, 0.02]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
      </Floaty>
    </group>
  );
}

/* ---------- Coffee mug ---------- */
function Mug() {
  return (
    <group position={[1.6, 0.17, -0.45]}>
      <mesh>
        <cylinderGeometry args={[0.1, 0.09, 0.22, 8]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.101, 0.098, 0.03, 8]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      <mesh position={[0.11, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.055, 0.016, 6, 10, Math.PI]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

/* ---------- Low-poly plant ---------- */
/* ---------- Gaming PC tower with three spinning RGB fans ---------- */
function Fan({ y }) {
  const blades = useRef();
  const { reducedMotion } = useSceneSettings();
  useFrame((_, delta) => {
    if (!reducedMotion && blades.current) blades.current.rotation.z -= delta * 4;
  });
  return (
    <group position={[0, y, 0]}>
      {/* glowing ring around the fan */}
      <mesh>
        <torusGeometry args={[0.105, 0.012, 6, 24]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      {/* 4 blades that spin */}
      <group ref={blades}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]} position={[0, 0, -0.005]}>
            <boxGeometry args={[0.17, 0.035, 0.005]} />
            <meshStandardMaterial color="#1A2230" emissive={ACCENT} emissiveIntensity={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function PCTower() {
  return (
    <group position={[-1.72, 0.06 + 0.475, -0.6]} rotation={[0, 0.35, 0]}>
      {/* case */}
      <mesh>
        <boxGeometry args={[0.42, 0.95, 0.75]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
      </mesh>
      {/* front panel with the fans */}
      <group position={[0, 0, 0.377]}>
        <mesh>
          <planeGeometry args={[0.36, 0.88]} />
          <meshStandardMaterial color="#0A0E14" roughness={0.6} />
        </mesh>
        <group position={[0, 0, 0.004]}>
          <Fan y={0.27} />
          <Fan y={0} />
          <Fan y={-0.27} />
        </group>
      </group>
      {/* light strips along the front edges */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0, 0.37]}>
          <boxGeometry args={[0.012, 0.92, 0.012]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Neon hexagon "portal" behind the desk (the scene's focal point) ---------- */
function HexPortal() {
  const inner = useRef();
  const { reducedMotion } = useSceneSettings();
  useFrame((_, delta) => {
    if (!reducedMotion && inner.current) inner.current.rotation.z += delta * 0.15;
  });
  return (
    <group position={[0.25, 1.0, -1.6]}>
      {/* a torus with only 6 segments is a hexagon */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[1.7, 0.028, 6, 6]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} />
      </mesh>
      <mesh ref={inner}>
        <torusGeometry args={[1.45, 0.012, 6, 6]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

/* ---------- Floor: dark platform + glowing edge, on top of an endless neon grid ---------- */
function Floor() {
  const { palette } = useSceneSettings();
  return (
    <>
      <group position={[0, -1.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <circleGeometry args={[2.9, 6]} />
          <meshStandardMaterial color={palette.floor} roughness={0.9} />
        </mesh>
        {/* glowing hexagon outline around the platform */}
        <mesh position={[0, 0, 0.002]}>
          <ringGeometry args={[2.84, 2.9, 6]} />
          <meshBasicMaterial color={ACCENT} toneMapped={false} />
        </mesh>
      </group>
      {/* Grid from drei: thin cells + brighter section lines, fading out with distance */}
      <Grid
        position={[0, -1.47, 0]}
        args={[40, 40]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor={palette.gridCell}
        sectionSize={2.5}
        sectionThickness={1.1}
        sectionColor={palette.gridSection}
        fadeDistance={22}
        fadeStrength={1.6}
        infiniteGrid
      />
    </>
  );
}

/* ---------- The whole setup ---------- */
export default function DeskSetup() {
  return (
    <group>
      <Desk />
      <Monitor />
      <Laptop />
      <Keyboard />
      <Mug />
      <PCTower />
      <Controller />
      <HexPortal />
      <Floor />
    </group>
  );
}
