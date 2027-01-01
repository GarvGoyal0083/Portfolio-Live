import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// The files of the realistic city (made by blender/pack.mjs). Phones get smaller ones.
const files = import.meta.glob(['./*.webp', './*.bin'], { query: '?url', import: 'default', eager: true });
const addressOf = (name, end, isPhone) => files[`./${name}${isPhone ? '-phone' : ''}.${end}`];

const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

async function download(address) {
  // a second try, if the connection was lost for a moment
  const answer = await fetch(address).catch(() => pause(1500).then(() => fetch(address)));
  // Some servers send a web page instead of a missing file
  if (!answer.ok || answer.headers.get('content-type')?.includes('text/html')) throw new Error(`missing: ${address}`);
  return answer.blob();
}

/** The shapes, as { name: mesh }. The file is a .glb that was made smaller with gzip. */
export async function loadShapes(name, isPhone) {
  const packed = await download(addressOf(name, 'bin', isPhone));
  const start = new Uint8Array(await packed.slice(0, 2).arrayBuffer());
  const isPacked = start[0] === 0x1f && start[1] === 0x8b; // some servers unpack it by themselves
  const data = isPacked ? packed.stream().pipeThrough(new DecompressionStream('gzip')) : packed.stream();
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(await new Response(data).arrayBuffer(), '');
  const shapes = {};
  scene.updateMatrixWorld();
  scene.traverse((object) => object.isMesh && (shapes[object.name] = object));
  return shapes;
}

function makeTexture(picture, { color = false, sharp = true, repeat = false, soft = false }) {
  const texture = new THREE.Texture(picture);
  texture.flipY = false; // the shapes already count from the top
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.generateMipmaps = sharp;
  texture.minFilter = sharp ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  texture.anisotropy = sharp && !soft ? 2 : 1;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/** A picture. sharp = with smaller copies for far away. */
export async function loadPicture(name, isPhone, options = {}) {
  const file = await download(addressOf(name, 'webp', isPhone));
  const picture = await createImageBitmap(file, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return makeTexture(picture, options);
}

/** tiles.webp holds the repeating patterns, 3 in a row. Each one becomes its own picture. */
export async function loadTiles(isPhone) {
  const all = await createImageBitmap(await download(addressOf('tiles', 'webp', isPhone)), { colorSpaceConversion: 'none' });
  const size = all.width / 3;
  const names = ['plaster', 'concrete', 'brick', 'dust', 'asphalt', 'paving'];
  const tiles = {};
  for (const [i, name] of names.entries()) {
    const tile = await createImageBitmap(all, (i % 3) * size, Math.floor(i / 3) * size, size, size);
    tiles[name] = makeTexture(tile, { repeat: true });
  }
  all.close();
  return tiles;
}
