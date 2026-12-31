import * as THREE from 'three';
import { ACCENT } from './colors.js';

// We draw textures with the 2D canvas API instead of downloading image files.
// That keeps the site tiny and fast to load.

// Simple repeatable random numbers, so the "code" looks the same on every visit.
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * A fake code editor screen: coloured bars that look like lines of code.
 * The canvas is two screens tall so we can scroll it for a "live coding" effect.
 */
export function makeCodeTexture({ width = 512, height = 576, seed = 7, bg = '#04131A' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(seed);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const palette = [ACCENT, '#E6FBFF', '#5EEAD4', '#64748B', '#94A3B8'];
  const lineHeight = 18;
  let indent = 0;

  for (let y = 14; y < height - 8; y += lineHeight) {
    // line numbers on the left
    ctx.fillStyle = '#1E3A44';
    ctx.fillRect(10, y, 14, 6);

    // occasionally indent / un-indent like real code blocks
    if (rand() > 0.75) indent = Math.min(indent + 1, 4);
    else if (rand() > 0.8) indent = Math.max(indent - 1, 0);

    let x = 40 + indent * 22;
    const tokens = 1 + Math.floor(rand() * 4);
    for (let t = 0; t < tokens; t++) {
      const w = 20 + rand() * 90;
      if (x + w > width - 20) break;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(x, y, w, 7);
      x += w + 10;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 0.5); // show half the canvas at a time
  return texture;
}

// Cache so each symbol texture is only drawn once.
const symbolCache = new Map();

/** A transparent texture with one code symbol drawn on it, e.g. "</>". */
export function makeSymbolTexture(text) {
  if (symbolCache.has(text)) return symbolCache.get(text);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 84px Consolas, "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text, 128, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  symbolCache.set(text, texture);
  return texture;
}
