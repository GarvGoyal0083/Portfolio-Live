// Turns the baked parts into small files for the website.
// node pack.mjs <folder from bake.py> <folder with the Poly Haven pictures> <folder with the npm packages>
// npm packages (only needed here): sharp, meshoptimizer, @gltf-transform/core, @gltf-transform/extensions, @gltf-transform/functions
import fs from 'fs';
import { gzipSync } from 'zlib';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const [parts, textures, packages] = process.argv.slice(2);
const require = createRequire(path.resolve(packages, 'x.js'));
const sharp = require('sharp');
const { Document, NodeIO, Logger } = require('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization } = require('@gltf-transform/extensions');
const { reorder, prune, compactPrimitive, simplifyPrimitive } = require('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptSimplifier } = await import(pathToFileURL(path.join(path.dirname(require.resolve('meshoptimizer')), 'index.js')).href).catch(() => require('meshoptimizer'));
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;

const compactAll = (doc) => { for (const mesh of doc.getRoot().listMeshes()) mesh.listPrimitives().forEach((p) => compactPrimitive(p)); };
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'src', 'city', 'real');
fs.mkdirSync(out, { recursive: true });
const meta = JSON.parse(fs.readFileSync(path.join(parts, 'parts.json')));
const TYPES = { float32: Float32Array, uint32: Uint32Array };
const read = ([file, type]) => { const b = fs.readFileSync(path.join(parts, file)); return new TYPES[type](b.buffer, b.byteOffset, b.byteLength / 4); };
const size = (file) => (fs.statSync(path.join(out, file)).size / 1024).toFixed(0) + ' KB';

// ---------- shapes ----------
const PHONE_SIMPLER = { small: 0.7, cars: 0.45 };
const TOO_SMALL = 0.34; // metres: phones leave out things that are smaller than this, nobody can see them there
function withoutTinyThings({ position, index }) {
  const parent = new Map(); const key = (i) => [0, 1, 2].map((k) => Math.round(position[i * 3 + k] * 500)).join();
  const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  const keys = Array.from({ length: position.length / 3 }, (_, i) => key(i)); keys.forEach((k) => parent.set(k, k));
  for (let i = 0; i < index.length; i += 3) { const a = find(keys[index[i]]); parent.set(find(keys[index[i + 1]]), a); parent.set(find(keys[index[i + 2]]), a); }
  const boxes = new Map();
  keys.forEach((k, i) => { const r = find(k); const b = boxes.get(r) ?? [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let n = 0; n < 3; n++) { const v = position[i * 3 + n]; b[n] = Math.min(b[n], v); b[n + 3] = Math.max(b[n + 3], v); } boxes.set(r, b); });
  const big = (i) => { const b = boxes.get(find(keys[i])); return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > TOO_SMALL; };
  const kept = []; for (let i = 0; i < index.length; i += 3) if (big(index[i])) kept.push(index[i], index[i + 1], index[i + 2]);
  return Uint32Array.from(kept);
}
async function shapes(chunk, phone) {
  const doc = new Document().setLogger(new Logger(Logger.Verbosity.ERROR));
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const buffer = doc.createBuffer(); const scene = doc.createScene();
  // the same grid for all positions, so neighbouring shapes still fit together
  const list = meta.meshes.filter((m) => m.chunk === chunk).map((m) => ({ ...m, data: Object.fromEntries(Object.entries(m.parts).map(([k, p]) => [k, read(p)])) }));
  const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
  for (const { name, data } of list) if (!name.startsWith('tree')) data.position.forEach((v, i) => { low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); });
  const half = Math.max(...low.map((l, i) => (high[i] - l) / 2)) + 0.01; const middle = low.map((l, i) => (l + high[i]) / 2);
  for (const { name, data } of list) {
    const [h, m] = name.startsWith('tree') ? [8, [0, 0, 0]] : [half, middle];
    if (phone && name === 'small') data.index = withoutTinyThings(data);
    const points = data.position.length / 3;
    const primitive = doc.createPrimitive();
    const add = (key, type, array) => primitive.setAttribute(key, doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(true));
    add('POSITION', 'VEC3', Int16Array.from(data.position, (v, i) => Math.round(((v - m[i % 3]) / h) * 32767)));
    const wide = name.match(/plaster|brick|concrete|paving/) ? 16 : 1; // repeated pictures: 16 tiles fit into one unit
    if (data.uv && name.match(/^(road|path)$/)) primitive.setAttribute('TEXCOORD_0', doc.createAccessor().setBuffer(buffer).setType('VEC2').setArray(data.uv)); // (across, along)
    else if (data.uv) add('TEXCOORD_0', 'VEC2', Uint16Array.from(data.uv, (v, i) => Math.min(65535, Math.max(0, Math.round(((i % 2 ? (wide > 1 ? v : 1 - v) : v) / wide) * 65535)))));
    if (data.light) add('TEXCOORD_1', 'VEC2', Uint16Array.from(data.light, (v, i) => Math.round((i % 2 ? 1 - v : v) * 65535)));
    const colour = data.colour ?? (data.tint && data.tint.map((v) => Math.sqrt(Math.max(v, 0))));
    if (colour) add('COLOR_0', 'VEC4', Uint8Array.from({ length: points * 4 }, (_, i) => (i % 4 === 3 ? 255 : Math.min(255, Math.round(colour[Math.floor(i / 4) * 3 + (i % 4)] * 255)))));
    if (data.normal) add('NORMAL', 'VEC3', Int8Array.from(data.normal, (v) => Math.round(v * 127)));
    primitive.setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(points < 65536 ? Uint16Array.from(data.index) : data.index));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)).setScale([h, h, h]).setTranslation(m));
  }
  if (phone) for (const mesh of doc.getRoot().listMeshes()) { const ratio = PHONE_SIMPLER[mesh.getName()]; if (ratio) { for (const p of mesh.listPrimitives()) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error: 0.0006 }); } }
  await doc.transform(prune({ keepAttributes: true }), compactAll, reorder({ encoder: MeshoptEncoder, target: 'size' }));
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const file = `${chunk}${phone ? '-phone' : ''}.bin`; fs.writeFileSync(path.join(out, file), gzipSync(await io.writeBinary(doc), { level: 9 })); // a gzipped .glb
  console.log(file, size(file), 'triangles', doc.getRoot().listMeshes().reduce((n, q) => n + q.listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 0));
}

// ---------- pictures ----------
async function picture(name, input, options, quality, phoneSize, phoneQuality = quality) {
  await sharp(input, options).webp({ quality, effort: 6, smartSubsample: true }).toFile(path.join(out, `${name}.webp`));
  const s = sharp(input, options); const { width, height } = options?.raw ?? (await s.metadata());
  await s.resize(Math.round(width * phoneSize), Math.round(height * phoneSize)).webp({ quality: phoneQuality, effort: 6, smartSubsample: true }).toFile(path.join(out, `${name}-phone.webp`));
  console.log(name, size(`${name}.webp`), 'phone', size(`${name}-phone.webp`));
}

// The repeating pictures. They only add the pattern: 0.5 (stored as the square root) leaves a colour as it is.
const T = 512;
const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
async function load(name) {
  const raw = await sharp(path.join(textures, `${name}_diff.jpg`)).resize(T, T).removeAlpha().raw().toBuffer();
  return Float32Array.from(raw, linear);
}
async function pattern(name, strength = 1) {
  const c = await load(name); const grey = Float32Array.from({ length: T * T }, (_, i) => 0.2126 * c[i * 3] + 0.7152 * c[i * 3 + 1] + 0.0722 * c[i * 3 + 2]);
  const mean = grey.reduce((a, b) => a + b, 0) / grey.length; return grey.map((v) => 1 + (v / mean - 1) * strength);
}
async function tiles() {
  const grey = (p) => (i) => [p[i], p[i], p[i]].map((v) => v * 0.5);
  const dust = await pattern('brushed_concrete', 1), stones = await pattern('road_damaged', 0.6), blades = await pattern('leafy_grass', 0.3);
  const brick = await load('red_brick_03');
  const cells = [
    grey(await pattern('painted_plaster_wall', 0.8)), grey(await pattern('concrete_wall_008')),
    (i) => { // less red and a little lighter, because strong red is only for Garv's things
      const c = [brick[i * 3], brick[i * 3 + 1] , brick[i * 3 + 2]]; const top = Math.max(...c); return c.map((v) => Math.min((top + (v - top) * 0.72) * 1.25, 1) * 0.5);
    },
    grey(dust.map((v, i) => v * stones[i] * blades[i])), grey(await pattern('asphalt_02')), grey(await pattern('concrete_pavement')),
  ];
  const W = T * 3, H = T * 2; const data = Buffer.alloc(W * H * 3);
  cells.forEach((cell, n) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const c = cell(y * T + x); const at = ((Math.floor(n / 3) * T + y) * W + (n % 3) * T + x) * 3; for (let k = 0; k < 3; k++) data[at + k] = Math.min(255, Math.round(Math.sqrt(Math.max(c[k], 0)) * 255)); } });
  await picture('tiles', data, { raw: { width: W, height: H, channels: 3 } }, 72, 0.5);
}

// The empty places around leaves, grass and railings get the average colour of what is beside them.
// Otherwise far away things would get pale edges.
async function sheet() {
  const { data, info: { width, height } } = await sharp(path.join(here, 'sheet.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [x, y, w, h] of Object.values(JSON.parse(fs.readFileSync(path.join(here, 'sheet.json'))))) {
    const sum = [0, 0, 0, 0]; const cell = [];
    for (let row = Math.max(y - 4, 0); row < Math.min(y + h + 4, height); row++) for (let col = Math.max(x - 4, 0); col < Math.min(x + w + 4, width); col++) cell.push((row * width + col) * 4);
    for (const i of cell) for (let k = 0; k < 4; k++) sum[k] += k < 3 ? data[i + k] * data[i + 3] : data[i + 3];
    if (!sum[3]) continue;
    for (const i of cell) { const a = data[i + 3] / 255; if (a < 1) for (let k = 0; k < 3; k++) data[i + k] = Math.round(a > 0.5 ? data[i + k] : (sum[k] / sum[3])); }
  }
  const raw = { raw: { width, height, channels: 4 } };
  for (const [end, scale, quality] of [['', 1, 80], ['-phone', 0.5, 64]]) {
    // colours and holes are made smaller separately, so they don't mix
    const small = (channels) => sharp(channels.data, { raw: { width, height, channels: channels.n } }).resize(Math.round(width * scale)).raw().toBuffer();
    const rgb = await small({ data: await sharp(data, raw).removeAlpha().raw().toBuffer(), n: 3 }); const alpha = await sharp(await sharp(data, raw).extractChannel(3).raw().toBuffer(), { raw: { width, height, channels: 1 } }).resize(Math.round(width * scale)).extractChannel(0).raw().toBuffer();
    const side = { width: Math.round(width * scale), height: Math.round(height * scale) };
    await sharp(rgb, { raw: { ...side, channels: 3 } }).joinChannel(alpha, { raw: { ...side, channels: 1 } }).webp({ quality, alphaQuality: 70, effort: 6, smartSubsample: true, exact: true }).toFile(path.join(out, `sheet${end}.webp`));
    console.log('sheet' + end, size(`sheet${end}.webp`));
  }
}

const jobs = [tiles(), sheet()];
for (const [name, [width, height]] of Object.entries(meta.images)) {
  const raw = { width, height, channels: 3 }; const data = fs.readFileSync(path.join(parts, `${name}.rgb`));
  jobs.push(picture(name, data, { raw }, name.endsWith('ground') ? 74 : 84, name.startsWith('letters') ? 1 : 0.5, name.endsWith('ground') ? 70 : 78));
}
await Promise.all(jobs);
for (const chunk of ['home', 'shop', 'south']) for (const phone of [false, true]) await shapes(chunk, phone);
// where the trees and the grass stand
const half = (list) => list.filter((_, i) => i % 2); // enough grass, and quicker to draw
const round = (list) => list.map((row) => row.map((v) => +v.toFixed(2)));
fs.writeFileSync(path.join(out, 'places.json'), JSON.stringify({ grassPicture: JSON.parse(fs.readFileSync(path.join(here, 'sheet.json'))).grass, trees: round(meta.trees), homeGrass: round(half(meta.homeGrass)), shopGrass: round(half(meta.shopGrass)), southGrass: round(half(meta.southGrass)), ground: meta.groundArea, lightMax: meta.lightMax, groundMax: meta.groundMax }));
console.log('places', size('places.json'));
