import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS } from './settings.js';
import { getStop } from './stops.js';
import { drive } from './drive.js';
import { isOnScreen, keepDrawing } from './view.js';

// All shapes need the same kind of data before they can be glued together.
function glue(shapes) {
  return mergeGeometries(
    shapes.flat().map((shape) => {
      const simple = shape.index ? shape.toNonIndexed() : shape;
      simple.deleteAttribute('uv');
      return simple;
    })
  );
}

/**
 * Draws a model that is described as { colourName: [shapes] }.
 * All shapes of one colour are glued into a single object, which is fast to draw.
 * The colour names come from COLORS in settings.js.
 * `withoutShadow` is a colour that throws no shadow, for example flat windows in a wall. That is faster.
 */
export function Model({ make, withoutShadow }) {
  const parts = useMemo(() => Object.entries(make()).map(([colour, shapes]) => [colour, glue(shapes)]), [make]);
  return parts.map(([colour, geometry]) => (
    <mesh key={colour} geometry={geometry} castShadow={colour !== withoutShadow} receiveShadow>
      {/* red things get a little light of their own, so they are exactly our red */}
      <meshLambertMaterial
        color={COLORS[colour]}
        emissive={colour === 'red' ? COLORS.red : '#000000'}
        emissiveIntensity={0.2}
      />
    </mesh>
  ));
}

/**
 * Places its children at a stop. Inside it:
 *   x = along the road (the car drives towards +x)
 *   z = 0 is the middle of the road, negative z goes into the city, away from the camera
 */
export function AtStop({ id, children }) {
  const { position, angle } = getStop(id);
  const group = useRef();
  // At Home the other stops are hidden, so nothing shows up behind the headline.
  useFrame(() => {
    group.current.visible = id === 'home' || drive.progress > 0.04;
  });
  return (
    <group ref={group} position={position} rotation={[0, angle, 0]}>
      {children}
    </group>
  );
}

/**
 * For small things that move by themselves, like the flag. `move` runs for every picture while
 * the camera can see the object. When the car is parked at its stop, it also keeps the drawing
 * going. At all other stops the object stands still as soon as the car is parked.
 */
export function useMovement(stopId, object, radius, move) {
  useFrame((state, delta) => {
    if (!isOnScreen(object.current, radius)) return;
    if (Math.abs(drive.progress - getStop(stopId).progress) < 0.03) keepDrawing();
    move(state.clock.elapsedTime, delta);
  });
}

/** A flat sign with text, drawn on a small canvas in the site's own font. */
export function Sign({ text, width, height, background, color, textSize = 0.5, ...props }) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round((1024 * height) / width);
    const ctx = canvas.getContext('2d');
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    result.anisotropy = 8;

    let cancelled = false;
    const font = `760 ${canvas.height * textSize}px "Mona Sans Variable", sans-serif`;
    // wait until the font is there, then draw
    document.fonts.load(font, text).finally(() => {
      if (cancelled) return;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height * 0.53, canvas.width * 0.92);
      result.needsUpdate = true;
      setTexture(result);
    });
    return () => {
      cancelled = true;
      result.dispose();
    };
  }, [text, width, height, background, color, textSize]);

  return (
    texture && (
      <mesh {...props}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    )
  );
}
