"""Bakes the light and writes the raw parts that pack.mjs turns into the files of the website.
blender -b --python bake.py -- bake <folder> [samples] [home,shop,south,faces,corners,things,letters,ground]   (the last one: only bake these again)
  tiles, sheet  = big flat faces: get a place on the light map
  path, road, ground = lie on the ground: share one map of the ground, seen from above
  everything else = the light is stored in the corners of the shapes
The city has three parts: home, shop (with the college) and south (canteen and hostel). In the south the sun stands in another
place. The shop can be seen from both sides, so it gets a second light map ("-later") for that sun."""
import json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city
from city import *
from mathutils.bvhtree import BVHTree
import time
START = time.time()
def say(*a): print(f'[{time.time() - START:5.1f}]', *a, flush=True)

FOLDER = ARGS[1]; BAKE_SAMPLES = int(ARGS[2]) if len(ARGS) > 2 else 64; WISH = ARGS[3].split(',') if len(ARGS) > 3 else []; ALL = ['home', 'shop', 'south']; ONLY = [c for c in ALL if c in WISH] or ALL; WHAT = [w for w in WISH if w not in ALL] or ['faces', 'corners', 'things', 'ground']; os.makedirs(FOLDER, exist_ok=True)
MAPPED = ('plaster', 'brick', 'concrete', 'paving', 'window', 'sign', 'white', 'sheet'); CUT = {'rail0', 'rail1', 'spokes', 'clock'}; SPILL = {'stain', 'crack', 'manhole'}
GROUND = {'home': (-102, 46, -62, 82), 'shop': (36, 128, -62, 82), 'south': (-72, 76, -76, 10)}  # x from, to, z from, to (website directions)
LIGHT_MAX, GROUND_MAX = 3.0, 1.5
CAMS = np.array([[p[2], -p[4], p[3]] for p in L['path']]); PHASE = np.array([p[0] for p in L['path']])
SEEN_FROM = {'home': (-1, .26), 'shop': (.012, .425), 'south': (.245, .56)}  # the piece of the lap where a part is on the screen
TOGETHER = {'home': ('home', 'shop'), 'shop': ('home', 'shop', 'south'), 'later': ('shop', 'south'), 'south': ('shop', 'south')}  # what throws shadows on it
def cams_of(name): a, b = SEEN_FROM[name]; return CAMS[(PHASE >= a) & (PHASE <= b)]


def cell_of(uvs):
    u, v = np.mean([p[0] for p in uvs]) * 2048, (1 - np.mean([p[1] for p in uvs])) * 2048
    return next((k for k, (x, y, w, h) in SHEET.items() if x - 1 <= u <= x + w + 1 and y - 1 <= v <= y + h + 1), None)


class Faces:
    """All faces of one material as arrays, without those that no camera can see."""
    def __init__(self, part, mat):
        v, f, u, c, n, r = part; self.mat = mat; self.v = np.array(v); self.f = f; self.u = np.array(u); self.c = np.array(c)[:, :3]; self.r = np.array(r); self.cell = [cell_of([u[i] for i in q]) if mat in ('sheet', 'window', 'sign', 'leaf') else None for q in f]


def seen(faces, tree, cams):
    keep = np.zeros(len(faces.f), bool); order = list(range(len(cams))); cv = [Vector(c) for c in cams]
    for i, q in enumerate(faces.f):
        p = faces.v[list(q)]; mid = p.mean(0); a = p[1] - p[0]; b = p[-1] - p[0]; n = np.cross(a, b) if len(q) < 4 else np.cross(p[2] - p[0], p[3] - p[1]); size = np.linalg.norm(n)
        if size < 1e-9: continue
        n /= size; d = cams - mid; facing = d @ n > 0
        if faces.mat in ('leaf',) or faces.cell[i] in CUT or faces.cell[i] == 'grass': facing[:] = True; n = d[0] / np.linalg.norm(d[0]) * .3
        if not facing.any(): continue
        spots = [mid] + [mid + (x - mid) * .86 for x in p] + ([mid + (p[k] + p[(k + 1) % len(p)] - 2 * mid) * .43 for k in range(len(p))] if size > .6 else []); spots = [Vector(s + n * .03) for s in spots]
        if size > .1: spots += rim(p, mid, n)  # of a slab under a wall only a narrow edge can be seen
        idx = [k for k in np.argsort(np.linalg.norm(d, axis=1)) if facing[k]]
        for k in idx:
            for s in spots:
                way = cv[k] - s
                if tree.ray_cast(s, way, way.length)[0] is None: keep[i] = True; break
            if keep[i]: break
    return keep


def rim(p, mid, n):
    """Points close to the edge of a face."""
    out = []
    for k in range(len(p)):
        for t in (.02, .25, .5, .75): x = p[k] + (p[(k + 1) % len(p)] - p[k]) * t; way = mid - x; far_ = np.linalg.norm(way); out.append(Vector(x + way * min(.035 / max(far_, 1e-6), .5) + n * .01))
    return out


def fill(img, times):
    """Black dots beside something that stands there get the colour of the dots next to them."""
    img = img.copy()
    for _ in range(times):
        empty = img.max(2) < .004; total = np.zeros_like(img); count = np.zeros(empty.shape, np.float32)
        for move, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)): good = np.roll(~empty, move, axis); total += np.roll(img, move, axis) * good[:, :, None]; count += good
        new = empty & (count > 0); img[new] = total[new] / count[new][:, None]
    return img


def low_first(part):
    """Where two paths lie on each other, the upper one has to be baked last."""
    v, f, u, c, n, r = part; order = sorted(range(len(f)), key=lambda i: np.mean([v[k][2] for k in f[i]])); out = ([], [], [], [], [], [])
    for i in order:
        q = list(f[i]); k = len(out[0]); out[0].extend(v[x] for x in q); out[1].append(tuple(range(k, k + len(q)))); out[5].append(r[i])
        for a, b in ((2, u), (3, c), (4, n)): out[a].extend(b[x] for x in q)
    return out


def pack(sizes, width):
    """Puts rectangles into rows. Returns their corners and the height that is used."""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1]); at = [None] * len(sizes); x = y = row = 0
    for i in order:
        w, h = sizes[i]
        if x + w > width: x, y, row = 0, y + row, 0
        at[i] = (x, y); x += w; row = max(row, h)
    return at, y + row


def bake_image(objects, image, kind='LIGHT', samples=None, clear=True, margin=2, light=True):
    for o in bpy.data.objects: o.select_set(False)
    for o in objects:
        o.select_set(True)
        for m in o.data.materials:
            n = m.node_tree.nodes.get('target') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'target'; n.image = image; m.node_tree.nodes.active = n
    bpy.context.view_layer.objects.active = objects[0]; S.cycles.samples = samples or BAKE_SAMPLES; b = S.render.bake; b.use_pass_direct = b.use_pass_indirect = light; b.use_pass_color = kind == 'FULL'; b.margin = margin; b.use_clear = clear; b.target = 'IMAGE_TEXTURES'
    bpy.ops.object.bake(type='DIFFUSE')


def bake_dirt(objects, size):
    """The brown dirt on the walls: 1 = clean."""
    image = bpy.data.images.new('dirt', *size, alpha=True, float_buffer=True); image.pixels.foreach_set(np.ones(size[0] * size[1] * 4, np.float32)); before = []
    for m, b, dirt in DIRT.values(): before.append(b.inputs['Base Color'].links[0].from_socket); m.node_tree.links.new(dirt, b.inputs['Base Color'])
    bake_image(objects, image, 'FULL', 4, False, 2, light=False); out = pixels(image)[:, :, :3]
    for (m, b, _), old in zip(DIRT.values(), before): m.node_tree.links.new(old, b.inputs['Base Color'])
    return out


def pixels(image): a = np.empty(image.size[0] * image.size[1] * 4, np.float32); image.pixels.foreach_get(a); return a.reshape(image.size[1], image.size[0], 4)


def save(name, rgb_, top):
    """Stored as the square root, so dark parts keep their steps. First line = top of the picture."""
    data = (np.sqrt(np.clip(rgb_ / top, 0, 1)) * 255 + .5).astype(np.uint8)[::-1]; data.tofile(os.path.join(FOLDER, name + '.rgb')); META['images'][name] = [data.shape[1], data.shape[0]]


def smooth_noise(img, used):
    """Removes single bright or dark dots: compares every point with the middle value around it."""
    p = np.pad(img, ((1, 1), (1, 1), (0, 0)), 'edge'); near = np.stack([p[1 + y:p.shape[0] - 1 + y, 1 + x:p.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)]); mid = np.median(near, 0); lo, hi = mid * .8 - .02, mid * 1.2 + .02
    return np.clip(img, lo, hi)


META = {'meshes': [], 'images': {}, 'groundArea': GROUND, 'lightMax': LIGHT_MAX, 'groundMax': GROUND_MAX}
def write(chunk, name, **arrays):
    entry = {'chunk': chunk, 'name': name, 'parts': {}}
    for k, a in arrays.items(): a = np.ascontiguousarray(a); file = f'{chunk}-{name}-{k}.bin'; a.tofile(os.path.join(FOLDER, file)); entry['parts'][k] = [file, str(a.dtype), a.shape[1] if a.ndim > 1 else 1]
    META['meshes'] = [m for m in META['meshes'] if (m['chunk'], m['name']) != (chunk, name)] + [entry]; say('wrote', chunk, name, 'triangles', len(arrays['index']) // 3, 'points', len(arrays['position']))


def joined(rows):
    """Merges equal points. rows = one line per corner. Returns (the different lines, which one each corner uses)."""
    _, first, where = np.unique(np.round(rows, 4), axis=0, return_index=True, return_inverse=True); return first, where.reshape(-1)


def fans(f, start=0):
    out = []; k = start
    for q in f: out += [x for i in range(1, len(q) - 1) for x in (k, k + i, k + i + 1)]; k += len(q)
    return np.array(out, np.int64)


def web(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype(np.float32)


def corner_light(obj, samples=None):
    me = obj.data; a = me.color_attributes.get('light') or me.color_attributes.new('light', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a
    for o in bpy.data.objects: o.select_set(False)
    obj.select_set(True); bpy.context.view_layer.objects.active = obj; S.cycles.samples = samples or BAKE_SAMPLES * 2; b = S.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE')
    out = np.empty(len(a.data) * 4, np.float32); a.data.foreach_get('color', out); return out.reshape(-1, 4)[:, :3]


def solid(name):
    m, t, b, c = material(name, rough=1, spec=0); return m


def helper(name, v, f, normals=None, smooth=None):
    """An object that only receives light: it throws no shadow and lights nothing."""
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', [.5] * (4 * sum(len(q) for q in f))); me.materials.append(MATS['helper'])
    if normals is not None: me.polygons.foreach_set('use_smooth', [True] * len(f)); me.normals_split_custom_set([tuple(n) for n in normals])
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = o.visible_glossy = o.visible_transmission = False; return o


def take(faces, keep):
    """Only the faces that can be seen: (points, faces, uvs, tints, cells, smooth)."""
    ids = np.nonzero(keep)[0]; v, f, u, c, r, cells = [], [], [], [], [], []; k = 0
    for i in ids: q = list(faces.f[i]); v.append(faces.v[q]); u.append(faces.u[q]); c.append(faces.c[q]); f.append(tuple(range(k, k + len(q)))); k += len(q); r.append(faces.r[i]); cells.append(faces.cell[i])
    return (np.concatenate(v), f, np.concatenate(u), np.concatenate(c), cells, r) if f else None


def main():
    home, shop, south, kinds, first, second = world(); MATS['helper'] = solid('helper'); chunks = {'home': home, 'shop': shop, 'south': south}; objects = {}; part_of = lambda n: ALL[(n >= first) + (n >= second)]; standing = []  # (object, its part)
    for g in chunks.values(): g.parts['path'] = low_first(g.parts['path'])
    for name, g in chunks.items(): objects[name] = {o.name.split('-')[1]: o for o in build(g, name)}; standing += [(o, name) for o in objects[name].values()]
    before = set(bpy.data.objects); letters(); word = [o for o in bpy.data.objects if o not in before]; standing += [(o, 'home') for o in word]
    for i, k in enumerate(kinds):
        for o in build(k, f'tree{i}'):
            o.hide_render = True
            for n, (p, h, kind, turn) in enumerate(TREES):
                if kind == i: c = o.copy(); standing.append((c, part_of(n))); S.collection.objects.link(c); c.hide_render = False; c.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(h / 5.5, 4)
    # parked cars: a light version of my car model
    source = car_parts('police.glb'); before = set(bpy.data.objects); spots = list(parked_places())
    for i, (m, c) in enumerate(spots): car(source, car_materials(c, f'p{i}'), m.translation, m.to_euler().z, .621)
    cars = [o for o in bpy.data.objects if o not in before]; light(); R = S.render; R.engine = 'CYCLES'; use_gpu()
    def show(name):
        """Only the parts that are on the screen together with this one, and its sun."""
        for o, part in standing: o.hide_render = part not in TOGETHER[name]
        bpy.data.objects['sun'].rotation_euler = (SUN_SOUTH if name in ('later', 'south') else SUN).to_track_quat('Z', 'Y').to_euler()
    # ---------- which faces can be seen from the road? ----------
    trees_, plans = {}, {}
    for name in ALL:
        solidv, solidf = [], []
        for other in TOGETHER['later' if name == 'shop' else name]:
            for mat, part in chunks[other].parts.items():
                if mat in ('leaf', 'wire', 'glass', 'clear', 'sheet'): continue
                for q in part[1]: k = len(solidv); solidv += [part[0][i] for i in q]; solidf.append(tuple(range(k, k + len(q))))
        trees_[name] = BVHTree.FromPolygons(solidv, solidf); say(name, 'solid faces', len(solidf))
    for name in ONLY if 'faces' in WHAT or 'corners' in WHAT else ():
        g = chunks[name]; tree = trees_[name]; cams = cams_of(name)[::2]; total = kept = 0
        for mat, part in g.parts.items():
            if mat in ('road', 'path', 'lawn', 'clear'): continue
            F_ = Faces(part, mat); keep = np.ones(len(F_.f), bool) if mat == 'wire' else seen(F_, tree, cams); plans[name, mat] = (F_, keep); total += len(keep); kept += keep.sum()
        say(name, 'faces that can be seen', kept, 'of', total)
    if 'faces' in WHAT:
        # ---------- the light map of each part ----------
        for name in ONLY:
            cams = cams_of(name); boxes, owner = [], []; show(name)
            for mat in MAPPED:
                if (name, mat) not in plans: continue
                F_, keep = plans[name, mat]
                for i in np.nonzero(keep)[0]:
                    if F_.cell[i] in CUT or F_.cell[i] in SPILL or F_.cell[i] == 'grass': continue
                    p = F_.v[list(F_.f[i])]; far_ = np.linalg.norm(cams - p.mean(0), axis=1).min(); dense = np.clip(1150 / far_, 9, 30); w = np.linalg.norm(p[1] - p[0]); h = np.linalg.norm(p[-1] - p[0]) if len(p) == 4 else max(np.linalg.norm(x - p[0]) for x in p[2:])
                    if min(w, h) < .16: dense *= .7
                    boxes.append((max(1, round(w * dense)) + 2, max(1, round(h * dense)) + 2)); owner.append((mat, i))
            side = 2048; at, used = pack(boxes, side); say(name, 'light map', len(boxes), 'faces, height', used)
            if used > 2048:
                k = math.sqrt(2000 / used) * .97; boxes = [(max(1, round((w - 2) * k)) + 2, max(1, round((h - 2) * k)) + 2) for w, h in boxes]; at, used = pack(boxes, side); say('smaller', used)
            height = min(2048, math.ceil(used / 64) * 64); image = bpy.data.images.new(name + '-light', side, height, alpha=True, float_buffer=True); spot = {}
            for (mat, i), (x, y), (w, h) in zip(owner, at, boxes): spot[mat, i] = (x + 1, y + 1, w - 2, h - 2)
            targets = []
            for mat in MAPPED:
                if (name, mat) not in plans: continue
                F_, keep = plans[name, mat]; o = objects[name][mat]; uv = o.data.uv_layers.new(name='bake'); data = np.full((len(F_.u), 2), -5.0); k = 0
                for i, q in enumerate(F_.f):
                    if (mat, i) in spot: data[k:k + len(q)] = corners(F_.v[list(q)], spot[mat, i], side, height, 0)
                    k += len(q)
                uv.data.foreach_set('uv', data.reshape(-1)); o.data.uv_layers.active = uv; targets.append(o)
            bake_image(targets, image, margin=2); got = fill(smooth_noise(pixels(image)[:, :, :3], None), 3); say(name, 'light baked', got.max(), np.median(got)); dirt = bake_dirt([objects[name][m] for m in DIRT if m in MAPPED and (name, m) in plans], (side, height)); say(name, 'dirt', dirt.min(), dirt.mean()); save(name + '-light', got * dirt, LIGHT_MAX)
            if name == 'shop': show('later'); bake_image(targets, image, margin=2); save('shop-light-later', half(fill(smooth_noise(pixels(image)[:, :, :3], None), 3) * dirt), LIGHT_MAX); say('shop, second sun')
            for mat in MAPPED:
                if (name, mat) not in plans: continue
                F_, keep = plans[name, mat]; keep = np.array([(mat, i) in spot for i in range(len(F_.f))]); t = take(F_, keep)
                if not t: continue
                v, f, u, c, cells, r = t; lit = np.concatenate([corners(F_.v[list(F_.f[i])], spot[mat, i], side, height, .5) for i in np.nonzero(keep)[0]])
                if mat in ('plaster', 'brick', 'concrete', 'paving'):  # repeat: start every face in the first tile
                    k = 0
                    for q in f: u[k:k + len(q)] -= np.floor(u[k:k + len(q)].min(0) + 1e-6); k += len(q)
                rows = np.concatenate([v, u, c, lit], 1); a, b = joined(rows); write(name, mat, position=web(v[a]), uv=u[a].astype(np.float32), tint=c[a].astype(np.float32), light=lit[a].astype(np.float32), index=b[fans(f)].astype(np.uint32))
    if 'corners' in WHAT:
        # ---------- light in the corners: small things, railings, stains, plants ----------
        for name in ONLY:
            g = chunks[name]; show(name); groups = {'small': [], 'cut': [], 'spill': [], 'grass': []}
            for (n, mat), (F_, keep) in plans.items():
                if n != name or mat in MAPPED and mat != 'sheet': continue
                kind = np.array(['cut' if c in CUT else 'spill' if c in SPILL else 'grass' if c == 'grass' else 'cut' if mat == 'leaf' else 'small' for c in F_.cell]) if F_.cell else None
                for w in ('small', 'cut', 'spill', 'grass'):
                    k = keep & (kind == w)
                    if mat == 'sheet' and w == 'small': continue
                    if k.any(): groups[w].append((mat, *take(F_, k)))
            for w, parts in groups.items():
                if not parts or w == 'grass': continue
                v = np.concatenate([p[1] for p in parts]); f, k = [], 0
                for p in parts: f += [tuple(x + k for x in q) for q in p[2]]; k += len(p[1])
                u = np.concatenate([p[3] for p in parts]); c = np.concatenate([np.ones_like(p[4]) * glow(p[0], p[4]) for p in parts]); normals = shading(v, f, [x for p in parts for x in p[6]]); push = .012 if w == 'small' else .05
                centre = np.concatenate([np.repeat(v[list(q)].mean(0)[None], len(q), 0) for q in f]); got = corner_light(helper(f'{name}-{w}', centre + (v - centre) * (.94 if w == 'small' else .8) + normals * push, f, normals)); shine = np.concatenate([np.full(len(p[1]), SHINE.get(p[0], 0)) for p in parts])
                colour = np.clip(c * got + shine[:, None] * np.array(HAZE_COLOR) * .5, 0, LIGHT_MAX); colour = np.round(np.sqrt(colour / LIGHT_MAX), 3) if w != 'spill' else np.round(np.sqrt(np.clip(got, 0, LIGHT_MAX) / LIGHT_MAX), 3); rows = np.concatenate([v, colour] + ([u] if w != 'small' else []), 1); a, b = joined(rows); extra = {} if w == 'small' else {'uv': u[a].astype(np.float32)}
                write(name, w, position=web(v[a]), colour=colour[a].astype(np.float32), index=b[fans(f)].astype(np.uint32), **extra)
            if 'clear' in g.parts: v, f, u, c, n, r = g.parts['clear']; v = np.array(v); normals = shading(v, f, r); a, b = joined(np.concatenate([v, normals], 1)); write(name, 'clear', position=web(v[a]), normal=web(normals[a]), index=b[fans(f)].astype(np.uint32))
            if groups['grass']:  # one shape, many places
                tufts = [(p[1][k:k + 4]) for p in groups['grass'] for k in range(0, len(p[1]), 4)]; spots_ = {}
                for q in tufts: mid = (q[0] + q[1]) / 2; spots_.setdefault(tuple(np.round(mid, 2)), (mid, np.linalg.norm(q[1] - q[0]), math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0])))
                pts = list(spots_.values()); v = []; f = []
                for i, (mid, w, a) in enumerate(pts): v += [mid + np.array(d) + (0, 0, .08) for d in ((-.1, -.1, 0), (.1, -.1, 0), (.1, .1, 0), (-.1, .1, 0))]; f.append((4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3))
                got = corner_light(helper(name + '-grass', np.array(v), f), 64).reshape(-1, 4, 3).mean(1); META[name + 'Grass'] = [[round(float(x), 3) for x in (m[0], m[2], -m[1], w, a, *np.sqrt(np.clip(l / LIGHT_MAX, 0, 1)))] for (m, w, a), l in zip(pts, got)]; say(name, 'grass', len(pts))
        if 'south' in ONLY:  # the guard walks, so he is a model of his own. He is stored as if he stood at 0, 0
            show('south'); g = Geo(); at_stop(g, 'hostel-escape', 4.3, 9); place = g.stack[-1].copy(); college.warden(g, rnd); own = build(g, 'warden'); vs, fs, cs, rs = [], [], [], []; k = 0
            for mat, (v, f, u, c, n, r) in g.parts.items(): vs += v; fs += [tuple(x + k for x in q) for q in f]; k += len(v); cs.append(np.ones((len(v), 3)) * glow(mat, np.array(c)[:, :3])); rs += r
            v = np.array(vs); normals = shading(v, fs, rs); got = corner_light(helper('warden-light', v + normals * .012, fs, normals)); colour = np.round(np.sqrt(np.clip(np.concatenate(cs) * got, 0, LIGHT_MAX) / LIGHT_MAX), 3); back = place.inverted(); v = np.array([(back @ Vector(p))[:] for p in v]); a, b = joined(np.concatenate([v, colour], 1)); write('south', 'warden', position=web(v[a]), colour=colour[a].astype(np.float32), index=b[fans(fs)].astype(np.uint32))
            for o in own: o.hide_render = True
    if 'things' in WHAT:
        # ---------- parked cars, trees, letters ----------
        for chunk in ONLY:
            show(chunk); vs, fs, cs, rs = [], [], [], []; k = 0
            for i, o in enumerate(cars):
                if ('shop' if o.matrix_world.translation.x > 46 else 'home') != chunk: continue
                d = o.modifiers.new('less', 'DECIMATE'); d.ratio = .2 if len(o.data.polygons) > 3000 else .3; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m = o.matrix_world
                for p in me.polygons:
                    mat = o.data.materials[p.material_index]; col = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value[:3]; vs += [(m @ me.vertices[x].co)[:] for x in p.vertices]; fs.append(tuple(range(k, k + len(p.vertices)))); k += len(p.vertices); cs += [col] * len(p.vertices); rs.append(True)
                o.modifiers.remove(d)
            if not vs: continue
            v, c = np.array(vs), np.array(cs); normals = shading(v, fs, rs); cams = cams_of(chunk)[::4]; ok = [((cams - v[list(q)].mean(0)) @ np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]) > 0).any() for q in fs]
            got = corner_light(helper(chunk + '-cars', v + normals * .03, fs, normals)); up = np.clip(normals[:, 2:3], 0, 1); colour = np.round(np.sqrt(np.clip(c * got + .06 * up, 0, LIGHT_MAX) / LIGHT_MAX), 2); a, b = joined(np.concatenate([np.round(v, 2), colour], 1)); corner = np.concatenate([[x for j in range(1, len(q) - 1) for x in (q[0], q[j], q[j + 1])] for q, yes in zip(fs, ok) if yes]); write(chunk, 'cars', position=web(v[a]), colour=colour[a].astype(np.float32), index=b[corner].astype(np.uint32))
        show('home'); hidden = [o for o in S.collection.objects if not o.hide_render and o.type in ('MESH', 'CURVE')]
        for o in hidden: o.hide_render = True
        floor = Geo(); floor.face('concrete', [(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 0)] * 4, rgb('#c4ab86')); build(floor, 'floor')
        for i, k in enumerate(kinds if 'home' in ONLY else ()):  # every kind of tree is baked once, alone in the sun
            alive = [o for o in bpy.data.objects if o.name.startswith(f'tree{i}-') and o.matrix_world.is_identity][:2]
            for o in alive: o.hide_render = False
            for mat, part in k.parts.items():
                v, f, u, c, n, r = part; v, u, c = np.array(v), np.array(u), np.array(c)[:, :3]; normals = np.array([q or (0, 0, 1) for q in n]) if mat == 'leaf' else shading(v, f, r); got = corner_light(helper(f'kind{i}-{mat}', v + normals * (.12 if mat == 'leaf' else .02), f, normals), 128); colour = np.round(np.sqrt(np.clip(c * got * (1.12 if mat == 'leaf' else 1), 0, LIGHT_MAX) / LIGHT_MAX), 2)
                extra = [u] if mat == 'leaf' else []; a, b = joined(np.concatenate([v, colour] + extra, 1)); write('home', f'tree{i}-{mat}', position=web(v[a]), colour=colour[a].astype(np.float32), index=b[fans(f)].astype(np.uint32), **({'uv': u[a].astype(np.float32)} if extra else {}))
            for o in alive: o.hide_render = True
        for o in hidden: o.hide_render = False
        next(o for o in bpy.data.objects if o.name.startswith('floor-')).hide_render = True
        META['trees'] = []
        for n, (p, h, kind, turn) in enumerate(TREES):
            part = part_of(n); there = SUN_SOUTH if part == 'south' else SUN; sun = np.mean([trees_[part].ray_cast(p + Vector((0, 0, h * z)), there)[0] is None for z in (.45, .6, .75, .9)])
            if part == 'south': turn += math.atan2(SUN_SOUTH.y, SUN_SOUTH.x) - math.atan2(SUN.y, SUN.x)  # the sunny side of the baked tree looks at the other sun
            META['trees'].append([round(float(x), 3) for x in (p.x, 0, -p.y, h / 5.5, turn, kind, .62 + .38 * sun, ALL.index(part))])
    if 'home' in ONLY and ('things' in WHAT or 'letters' in WHAT): standing = [x for x in standing if x[0] not in word]; show('home'); bake_letters(word)
    if 'ground' in WHAT:
        # ---------- the map of the ground ----------
        for name in ONLY:
            x0, x1, z0, z1 = GROUND[name]; near_ = TOGETHER['home' if name == 'home' else 'later']; scale = 13.5; size = [round((x1 - x0) * scale), round((z1 - z0) * scale)]; image = bpy.data.images.new(name + '-ground', *size, alpha=True, float_buffer=True); g = Geo(); g.face('ground', [(x0 - 60, -z1 - 60, 0), (x1 + 60, -z1 - 60, 0), (x1 + 60, -z0 + 60, 0), (x0 - 60, -z0 + 60, 0)], [(0, 0)] * 4)
            ground = build(g, name + 'soil'); layers = [ground] + [[objects[c][m] for c in near_ if m in objects[c]] for m in ('lawn', 'road', 'path')]; layers = [x for x in layers if x]
            for group in layers:
                for o in group: uv = o.data.uv_layers.get('bake') or o.data.uv_layers.new(name='bake'); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); li = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', li); p = co.reshape(-1, 3)[li]; uv.data.foreach_set('uv', np.stack([(p[:, 0] - x0) / (x1 - x0), (p[:, 1] + z1) / (z1 - z0)], 1).reshape(-1)); o.data.uv_layers.active = uv
            for sun in (name, 'later') if name == 'shop' else (name,):
                show(sun)
                for i, group in enumerate(layers): bake_image(group, image, 'FULL', max(2, BAKE_SAMPLES // 3), i == 0, 1)
                got = fill(smooth_noise(pixels(image)[:, :, :3], None), 5); save(name + '-ground' + ('' if sun == name else '-later'), got if sun == name else half(got), GROUND_MAX); say(sun, 'ground', size)
            for o in ground: o.hide_render = True
        for name in ONLY:
            g = chunks[name]
            for mat in ('road', 'path'): v, f, u = np.array(g.parts[mat][0]), g.parts[mat][1], np.array(g.parts[mat][2]); a, b = joined(np.concatenate([v, u], 1)); write(name, mat, position=web(v[a]), uv=u[a].astype(np.float32), index=b[fans(f)].astype(np.uint32))
    save_list(); say('done')


def save_list():
    """Writes parts.json. Only what this run has made is new, so several runs for different parts can work side by side."""
    file = os.path.join(FOLDER, 'parts.json'); now = json.load(open(file)) if os.path.exists(file) else {'meshes': [], 'images': {}}
    mine = [(m['chunk'], m['name']) for m in META['meshes']]; META['meshes'] += [m for m in now['meshes'] if (m['chunk'], m['name']) not in mine]; META['images'] = {**now['images'], **META['images']}
    json.dump({**now, **META}, open(file, 'w'))


def half(img):
    """Half the size: for light that is only seen from far away."""
    h, w = img.shape[0] // 2 * 2, img.shape[1] // 2 * 2; return img[:h, :w].reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3))


SHINE = {'paint': .12, 'glass': .35, 'glassy': .2, 'tail': 0, 'metal': .03}
def glow(mat, c):
    """Colours of the materials without a tint of their own."""
    return {'glass': np.array([rgb('#1d2529')]), 'light': np.array([[1.3, 1.15, .9]]), 'tail': np.array([rgb('#7a2a14')]), 'red': np.array([rgb('#c00c05')])}.get(mat, c)


def corners(p, spot, W, H, inset):
    """The corners of a face on the light map. inset keeps the website from reading the neighbours."""
    x, y, w, h = spot; a = p[1] - p[0]; la = np.linalg.norm(a) or 1; a = a / la; up = p[-1] - p[0]; up = up - a * (up @ a); lu = np.linalg.norm(up) or 1; up = up / lu; s, t = (p - p[0]) @ a, (p - p[0]) @ up; s = (s - s.min()) / max(np.ptp(s), 1e-6); t = (t - t.min()) / max(np.ptp(t), 1e-6)
    return np.stack([(x + inset + s * max(w - 2 * inset, 0)) / W, (y + inset + t * max(h - 2 * inset, 0)) / H], 1)


def shading(v, f, smooth):
    total, own = {}, []
    for q, r in zip(f, smooth):
        p = v[list(q)]; n = np.cross(p[2] - p[0], p[3] - p[1]) if len(q) == 4 else np.cross(p[1] - p[0], p[2] - p[0]); own.append(n)
        if r:
            for x in p: k = tuple(np.round(x, 3)); total[k] = total.get(k, 0) + n
    out = np.array([total[tuple(np.round(v[i], 3))] if r else n for q, r, n in zip(f, smooth, own) for i in q]); return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def bake_letters(word):
    """The letters have their own light map. Their shine is added by the website."""
    for o in bpy.data.objects: o.select_set(False)
    for o in word: o.select_set(True)
    bpy.context.view_layer.objects.active = word[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data; me.uv_layers.new(name='bake'); me.uv_layers.active = me.uv_layers['bake']
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT'); me = o.data; image = bpy.data.images.new('letters-light', 512, 512, alpha=True, float_buffer=True); bake_image([o], image, samples=BAKE_SAMPLES * 2, margin=4); save('letters-light', smooth_noise(pixels(image)[:, :, :3], None), LIGHT_MAX)
    tri = me.loop_triangles; me.calc_loop_triangles(); pos, nor, uv, idx = [], [], [], []; layer = me.uv_layers['bake'].data; P = [v.co[:] for v in me.vertices]
    sharp = {}; front = Vector(STOPS['home']['outside']); front = np.array((front.x, -front.z, front.y))
    for p in me.polygons:
        for l in p.loop_indices: k = me.loops[l].vertex_index; sharp.setdefault(k, []).append((np.array(p.normal), p.area))
    for p in me.polygons:
        n = np.array(p.normal)
        for l in p.loop_indices: k = me.loops[l].vertex_index; q = n if abs(n @ front) > .999 else sum((a * s for a, s in sharp[k] if a @ n > .8), np.zeros(3)); pos.append(P[k]); nor.append(q / np.linalg.norm(q)); uv.append(layer[l].uv[:])
    for t in me.loop_triangles: idx += list(t.loops)
    v, n, u = np.array(pos), np.array(nor), np.array(uv); a, b = joined(np.concatenate([v, np.round(n, 2), u], 1)); write('home', 'letters', position=web(v[a]), normal=web(n[a]), light=u[a].astype(np.float32), index=b[np.array(idx)].astype(np.uint32))


def use_gpu():
    c = S.cycles; c.max_bounces = 4; c.transparent_max_bounces = 12; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.refresh_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; c.use_denoising = False


if __name__ == '__main__':
    bpy.ops.preferences.addon_enable(module='cycles'); main()
