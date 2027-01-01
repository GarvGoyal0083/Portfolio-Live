import * as THREE from 'three';
import { COLORS } from '../settings.js';
import { haze, SUN } from './mood.js';
import places from './places.json';

// The materials of the realistic city. The sunlight and the shadows were calculated in Blender and are
// stored in pictures (light maps) or in the corners of the shapes. So the graphics card only has to
// multiply "colour x light" and add the haze. That is much faster than real lights.

const LIGHT = places.lightMax.toFixed(1); // stored light: 1.0 in the file means this much
const GROUND = places.groundMax.toFixed(1);

const VERTEX = /* glsl */ `
  varying vec3 vView;
  varying vec3 vColor;
  varying vec2 vUv;
  varying vec2 vLight;
  varying vec2 vPlace; // on the ground, in metres
  #if defined(USE_INSTANCING) && defined(COPIES)
    attribute vec3 shade;
    #ifdef LEAVES
      attribute vec3 outwards; // from the middle of the tree to this leaf card
    #endif
  #endif
  #ifdef LIGHT_MAP
    attribute vec2 uv1;
  #endif
  #ifdef NORMALS
    varying vec3 vNormal;
  #endif

  void main() {
    vec4 place = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      place = instanceMatrix * place;
    #endif
    place = modelMatrix * place;
    vPlace = place.xz;
    vec4 view = viewMatrix * place;
    vView = view.xyz;
    gl_Position = projectionMatrix * view;

    vColor = vec3(1.0);
    #ifdef USE_COLOR_ALPHA
      vColor = color.rgb * color.rgb; // stored as the square root, so dark colours keep their steps
    #endif
    #if defined(USE_INSTANCING) && defined(COPIES)
      vColor *= shade;
    #endif
    #ifdef LEAVES
      // The cards on the back of a tree can't be seen, but drawing them takes long. So they go off the screen.
      vec3 side = mat3(instanceMatrix) * outwards;
      if (dot(side, normalize(cameraPosition - instanceMatrix[3].xyz)) < -0.12 * length(side)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
    vUv = vLight = vec2(0.0);
    #ifdef HAS_UV
      vUv = uv * UV_SCALE;
    #endif
    #ifdef LIGHT_MAP
      vLight = uv1;
    #endif
    #ifdef NORMALS
      vNormal = normalize(normal);
    #endif
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vView;
  varying vec3 vColor;
  varying vec2 vUv;
  varying vec2 vLight;
  varying vec2 vPlace;
  uniform vec3 hazeColor;
  uniform vec2 hazeRange;
  uniform float reveal; // 0 = still hidden in the haze, 1 = fully there
  uniform sampler2D map;
  uniform sampler2D lightMap;
  #ifdef TURNING // these things can be seen from both sides of the town, so they know the light of both suns
    uniform sampler2D laterMap;
    uniform float sunTurned;
  #endif
  // the light of this place. While the sun moves, one picture slowly becomes the other
  vec3 lightAt(vec2 spot) {
    vec3 light = vec3(0.0);
    #ifdef TURNING // only reads the pictures that are needed
      if (sunTurned < 1.0) light += texture2D(lightMap, spot).rgb * (1.0 - sunTurned);
      if (sunTurned > 0.0) light += texture2D(laterMap, spot).rgb * sunTurned;
    #else
      light = texture2D(lightMap, spot).rgb;
    #endif
    return light;
  }
  #ifdef NORMALS
    varying vec3 vNormal;
  #endif
  #ifdef LETTERS
    uniform vec3 red;
    uniform vec3 sun;
  #endif
  #ifdef ON_GROUND
    uniform vec4 area; // x, z of the corner, width, depth
  #endif

  void main() {
    vec3 color = vColor;
    float alpha = 1.0;

    #ifdef PATTERN // repeating picture, 0.5 = leaves the colour as it is
      vec3 pattern = texture2D(map, vUv).rgb;
      color *= pattern * pattern * 2.0;
    #endif
    #ifdef SHEET // windows, signs, leaves ...
      vec4 picture = texture2D(map, vUv);
      #ifdef CUT
        alpha = picture.a;
        #ifdef BLEND
          if (alpha < 0.01) discard;
        #else
          // crisp edges, and leaves that stay thick when they are far away
          vec2 size = vec2(textureSize(map, 0));
          vec2 dx = dFdx(vUv * size), dy = dFdy(vUv * size);
          float smaller = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
          alpha *= 1.0 + smaller * 0.25;
          alpha = (alpha - 0.5) / max(fwidth(alpha), 0.0001) + 0.5;
          if (alpha < 0.05) discard;
          alpha = min(alpha, 1.0);
        #endif
      #endif
      color *= picture.rgb;
    #endif

    #ifdef LIGHT_MAP
      vec3 light = lightAt(vLight);
      light *= light * ${LIGHT};
    #elif defined(ON_GROUND)
      vec2 spot = (vPlace - area.xy) / area.zw;
      vec3 light = lightAt(spot); // the whole ground seen from above, with its colours
      light *= light * ${GROUND};
      #ifdef SOIL // no hard edge where the map ends
        vec2 edge = min(spot + FADE.xy, 1.0 - spot + FADE.zw) * area.zw; // FADE: where the other part begins
        light = mix(vec3(0.60, 0.44, 0.27), light, smoothstep(0.0, 9.0, edge.y) * smoothstep(0.0, 9.0, edge.x));
      #endif
      #ifdef DASHES // white lines along the middle, worn
        float soft = fwidth(vUv.x * METRES);
        float across = 1.0 - smoothstep(0.07 - soft, 0.07 + soft, abs(vUv.x * METRES));
        float along = mod(vUv.y * METRES, 4.0);
        float ends = fwidth(vUv.y * METRES);
        light *= 1.0 + across * (1.0 - smoothstep(1.68 - ends, 1.68 + ends, along)) * 2.4 * smoothstep(0.1, 0.45, pattern.r);
      #endif
    #else
      vec3 light = vec3(${LIGHT});
    #endif

    #ifdef LETTERS
      // The same red in the sun and in the shade, only a bit deeper there. On top: soft light from the side
      // of the sun and a slight shine, like painted metal.
      vec3 n = normalize(vNormal);
      vec3 toCamera = normalize((vec4(-vView, 0.0) * viewMatrix).xyz);
      vec3 mirrored = reflect(-toCamera, n);
      float bright = dot(light, vec3(0.3333));
      float lit = smoothstep(0.35, 1.3, bright);
      float glow = pow(max(dot(mirrored, sun), 0.0), 4.0); // wide and soft, stronger towards the sun
      float shine = pow(max(dot(n, normalize(sun + toCamera)), 0.0), 40.0); // small, on the rounded edges
      float edge = pow(1.0 - max(dot(n, toCamera), 0.0), 4.0);
      color = red * mix(0.3, 0.97, smoothstep(0.02, 1.25, bright)) * mix(0.8, 1.06, smoothstep(-0.36, -0.2, mirrored.y));
      color += lit * (glow * vec3(0.4, 0.02, 0.008) + shine * vec3(0.3, 0.14, 0.08));
      color += edge * 0.14 * hazeColor * (0.3 + 0.7 * lit);
    #elif defined(GLASS)
      // Clear glass: nearly nothing in the middle, cool and darker at the sides, with a soft shine.
      vec3 toCamera = normalize((vec4(-vView, 0.0) * viewMatrix).xyz);
      float edge = 1.0 - abs(dot(normalize(vNormal), toCamera));
      float shine = smoothstep(0.93, 1.0, abs(dot(normalize(vNormal), normalize(vec3(0.35, 0.0, -0.94)))));
      color = mix(vec3(0.78, 0.86, 0.88), vec3(0.24, 0.36, 0.42), edge * edge) + shine * 0.3;
      alpha = 0.16 + 0.5 * edge * edge * edge + shine * 0.3;
    #else
      color *= light;
    #endif
    #ifdef GLOW
      color += GLOW * texture2D(map, vUv).rgb;
    #endif

    float far = length(vView);
    #ifdef WINDOW // the glass shows a little of the sky, more when seen from the side
      vec3 facing = normalize(cross(dFdx(vView), dFdy(vView)));
      float side = 1.0 - abs(dot(facing, vView / far));
      color += hazeColor * (0.03 + 0.4 * side * side * side * side);
    #endif
    float hidden = max(smoothstep(hazeRange.x, hazeRange.y, far), 1.0 - reveal);
    gl_FragColor = vec4(mix(color, hazeColor, hidden), alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Makes one material. `has` switches parts of the program above on, `textures` are its pictures.
 * All materials of one part of the city share `reveal`.
 */
function make(reveal, has, textures = {}, settings = {}) {
  const uniforms = { ...haze, reveal };
  for (const key in textures) uniforms[key] = { value: textures[key] };
  return new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, defines: { UV_SCALE: '1.0', ...has }, uniforms, ...settings });
}

const on = '';
// alphaToCoverage = soft edges without sorting. These edges are a little see-through, so the canvas has a black
// background in styles.css: black adds no light, a white page would give all leaves pale edges.
// (Blending or a canvas without alpha would do the same, but cost 3 to 5 ms per picture on Intel graphics.)
const cutOut = { alphaToCoverage: true, side: THREE.DoubleSide };

/** The materials of one part of the city, as { name of the mesh: material }. */
export function makeMaterials({ reveal, tiles, sheet, light, lightLater, ground, groundLater, letters, area, openEdges }) {
  const [x0, x1, z0, z1] = area;
  const place = new THREE.Vector4(x0, z0, x1 - x0, z1 - z0);
  const turning = lightLater ? { TURNING: on } : {};
  const onWalls = { lightMap: light, ...(lightLater && { laterMap: lightLater }) };
  const onGround = { lightMap: ground, ...(groundLater && { laterMap: groundLater }), area: place };
  const wall = (tile) => make(reveal, { HAS_UV: on, UV_SCALE: '16.0', PATTERN: on, LIGHT_MAP: on, ...turning }, { map: tiles[tile], ...onWalls }, { vertexColors: true });
  const picture = (more) => make(reveal, { HAS_UV: on, SHEET: on, LIGHT_MAP: on, ...turning, ...more }, { map: sheet, ...onWalls }, { vertexColors: true });
  const floor = (tile, scale, more) => make(reveal, { HAS_UV: on, UV_SCALE: scale, PATTERN: on, ON_GROUND: on, ...turning, ...more }, { map: tiles[tile], ...onGround });
  const materials = {
    plaster: wall('plaster'),
    concrete: wall('concrete'),
    brick: wall('brick'),
    paving: wall('paving'),
    clear: make(reveal, { NORMALS: on, GLASS: on }, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    window: picture({ WINDOW: on }),
    sheet: picture(),
    sign: picture({ GLOW: '0.16' }),
    small: make(reveal, {}, {}, { vertexColors: true }),
    cars: make(reveal, {}, {}, { vertexColors: true }),
    guard: make(reveal, {}, {}, { vertexColors: true }),
    cut: make(reveal, { HAS_UV: on, SHEET: on, CUT: on }, { map: sheet }, { vertexColors: true, ...cutOut }),
    spill: make(reveal, { HAS_UV: on, SHEET: on, CUT: on, BLEND: on }, { map: sheet }, { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    soil: floor('dust', '0.28', { SOIL: on, FADE: `vec4(${openEdges.map((edge) => edge.toFixed(2)).join()})` }),
    road: floor('asphalt', '0.36', { DASHES: on, METRES: '(1.0 / 0.36)' }),
    path: floor('paving', '1.0'),
    bark: make(reveal, { COPIES: on }, {}, { vertexColors: true }),
    leaf: make(reveal, { COPIES: on, LEAVES: on, HAS_UV: on, SHEET: on, CUT: on }, { map: sheet }, { vertexColors: true, ...cutOut }),
    grass: make(reveal, { COPIES: on, HAS_UV: on, SHEET: on, CUT: on }, { map: sheet }, cutOut),
  };
  if (letters) materials.letters = make(reveal, { LETTERS: on, NORMALS: on, LIGHT_MAP: on }, { lightMap: letters, red: new THREE.Color(COLORS.red), sun: SUN });
  return materials;
}

/** The light of the torch: `beam` is the faint light in the air, `spot` the bright place on the ground. */
export function makeTorchMaterials(reveal) {
  const light = (fragment) =>
    new THREE.ShaderMaterial({
      uniforms: { ...haze, reveal },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vView;
        varying vec3 vSide;
        void main() {
          vUv = uv;
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          vView = view.xyz;
          vSide = normalMatrix * normal;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vView;
        varying vec3 vSide;
        uniform vec2 hazeRange;
        uniform float reveal;
        void main() {
          float alpha = 0.0;
          ${fragment}
          alpha *= reveal * (1.0 - smoothstep(hazeRange.x, hazeRange.y, length(vView)));
          gl_FragColor = vec4(1.0, 0.86, 0.58, alpha);
          #include <colorspace_fragment>
        }`,
    });
  return {
    // strongest at the torch, and soft at its sides
    beam: light('float middle = abs(dot(normalize(vSide), normalize(vView))); alpha = 0.15 * vUv.y * vUv.y * middle * middle;'),
    spot: light('float away = min(length(vUv - 0.5) * 2.0, 1.0); float soft = 1.0 - away * away; alpha = 0.62 * soft * soft;'),
  };
}
