import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS, ROAD_WIDTH } from './settings.js';
import { makeStrip, ROAD_LENGTH } from './road.js';
import { makeCity } from './layout.js';
import { drive } from './drive.js';

/**
 * Draws one shape many times in a single step ("instancing").
 * The graphics card gets the shape once plus a list of places, which is much
 * faster than hundreds of separate meshes.
 *   items = the list, place = a function that puts a helper object where item N belongs
 */
function Copies({ items, place, geometry, color, castShadow = true }) {
  const ref = useRef();
  useLayoutEffect(() => {
    if (!items.length) return;
    const helper = new THREE.Object3D();
    items.forEach((item, i) => {
      helper.position.set(0, 0, 0);
      helper.rotation.set(0, 0, 0);
      helper.scale.set(1, 1, 1);
      place(helper, item);
      helper.updateMatrix();
      ref.current.setMatrixAt(i, helper.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items, place]);

  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={castShadow} receiveShadow>
      <meshLambertMaterial color={color} />
    </instancedMesh>
  );
}

// How each kind of thing is placed
const placeBox = (o, b) => {
  o.position.set(b.x, b.y, b.z);
  o.scale.set(b.width, b.height, b.depth);
};
const placeTank = (o, t) => o.position.set(t.x, t.y, t.z);
const placeTree = (o, t) => {
  o.position.set(t.x, 0, t.z);
  o.scale.setScalar(t.size);
};
const placeLamp = (o, l) => {
  o.position.set(l.x, 0, l.z);
  o.rotation.y = l.angle;
};

// The small shapes, each built once from simple parts
function makeShapes() {
  const move = (geometry, x, y, z) => geometry.translate(x, y, z);
  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    // round water tank on a low base, like on Indian roofs
    tank: mergeGeometries([
      move(new THREE.BoxGeometry(1.5, 0.5, 1.5), 0, 0.25, 0),
      move(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 16), 0, 1.05, 0),
      move(new THREE.CylinderGeometry(0.2, 0.62, 0.22, 16), 0, 1.71, 0),
    ]),
    treeTop: move(new THREE.SphereGeometry(1.15, 14, 10), 0, 2.5, 0),
    trunk: move(new THREE.CylinderGeometry(0.09, 0.12, 1.6, 6), 0, 0.8, 0),
    // pole, arm over the road, lamp head
    lamp: mergeGeometries([
      move(new THREE.CylinderGeometry(0.05, 0.08, 4.4, 8), 0, 2.2, 0),
      move(new THREE.BoxGeometry(1.5, 0.07, 0.07), 0.7, 4.36, 0),
      move(new THREE.BoxGeometry(0.6, 0.09, 0.2), 1.35, 4.3, 0),
    ]),
  };
}

function Road() {
  const { surface, dashes, kerbs } = useMemo(() => {
    const half = ROAD_WIDTH / 2;
    // white dashes along the middle: each one is a very short strip
    const count = Math.round(ROAD_LENGTH / 4);
    const pieces = Array.from({ length: count }, (_, i) =>
      makeStrip(-0.07, 0.07, 0.05, i / count, (i + 0.42) / count, 3)
    );
    return {
      surface: makeStrip(-half, half, 0.03),
      dashes: mergeGeometries(pieces),
      kerbs: mergeGeometries([
        makeStrip(half, half + 1.5, 0.16),
        makeStrip(-half - 1.5, -half, 0.16),
      ]),
    };
  }, []);

  return (
    <>
      <mesh geometry={surface} receiveShadow>
        <meshLambertMaterial color={COLORS.road} />
      </mesh>
      <mesh geometry={dashes} receiveShadow>
        <meshLambertMaterial color="#FFFFFF" />
      </mesh>
      <mesh geometry={kerbs} receiveShadow>
        <meshLambertMaterial color={COLORS.kerb} />
      </mesh>
    </>
  );
}

/**
 * One part of the city (see layout.js). The floor lines and tanks of far away parts throw no
 * shadows: from high above nobody can see those, and leaving them out keeps the view smooth.
 */
function Buildings({ lists, shapes, far = false }) {
  return (
    <>
      <Copies items={lists.walls} place={placeBox} geometry={shapes.box} color={COLORS.building} />
      <Copies items={lists.slabs} place={placeBox} geometry={shapes.box} color={COLORS.slab} castShadow={!far} />
      <Copies items={lists.tanks} place={placeTank} geometry={shapes.tank} color={COLORS.slab} castShadow={!far} />
      <Copies items={lists.trees} place={placeTree} geometry={shapes.treeTop} color={COLORS.tree} />
      <Copies items={lists.trees} place={placeTree} geometry={shapes.trunk} color={COLORS.lamp} castShadow={!far} />
    </>
  );
}

/** The parts that are only drawn for the view from above, at the end of the drive. */
function SeenFromAbove({ city, shapes }) {
  const outer = useRef();
  const late = useRef();
  useFrame(() => {
    outer.current.visible = drive.progress > 0.8;
    // these buildings rise out of the ground while the camera climbs up
    const t = Math.min(Math.max((drive.progress - 0.84) / 0.12, 0), 1);
    late.current.visible = t > 0;
    late.current.scale.y = Math.max(t * t * (3 - 2 * t), 0.001);
  });
  return (
    <>
      <group ref={outer}>
        <Buildings lists={city.outer} shapes={shapes} far />
      </group>
      <group ref={late}>
        <Buildings lists={city.late} shapes={shapes} far />
      </group>
    </>
  );
}

/** The whole white city: ground, road, buildings, trees and lamps. */
export default function City() {
  const city = useMemo(makeCity, []);
  const shapes = useMemo(makeShapes, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[700, 700]} />
        <meshLambertMaterial color={COLORS.ground} />
      </mesh>
      <Road />
      <Buildings lists={city.inner} shapes={shapes} />
      <SeenFromAbove city={city} shapes={shapes} />
      <Copies items={city.lamps} place={placeLamp} geometry={shapes.lamp} color={COLORS.lamp} />
    </>
  );
}
