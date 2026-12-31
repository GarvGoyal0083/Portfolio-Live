import { ShaderChunk } from 'three';

// Soft shadows in three.js: for every pixel, the graphics card looks at 17 places in the shadow
// picture and takes the average. But nearly all pixels are fully in the sun or fully in the
// shade, and only the soft edges need so much care. So we look at 5 places first (the middle and
// the 4 corners). If they all agree, that is the answer. It looks the same and is much faster.
const START = 'shadow = (\n\t\t\t\ttexture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 )';
const END = ') * ( 1.0 / 17.0 );';

const look = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`;
const quickLook = `
  shadow = (${look('0.0', '0.0')} + ${look('dx0', 'dy0')} + ${look('dx1', 'dy0')}
    + ${look('dx0', 'dy1')} + ${look('dx1', 'dy1')}) / 5.0;
  if ( shadow > 0.01 && shadow < 0.99 ) `;

/** Call this once, before the first material is made. */
export function makeShadowsFaster() {
  const code = ShaderChunk.shadowmap_pars_fragment;
  // If a new version of three.js looks different, change nothing: the normal shadows still work.
  if (code.includes(quickLook) || !code.includes(START) || !code.includes(END)) return;
  ShaderChunk.shadowmap_pars_fragment = code.replace(START, () => quickLook + START);
}
