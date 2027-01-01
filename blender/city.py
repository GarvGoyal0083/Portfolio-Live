"""Builds the realistic part of the city and takes a picture of one stop, with the camera of the website.
blender -b --python city.py -- home|about|ambey-pc|hostel-canteen|hostel-escape picture.png [samples] [width]"""
import bpy, json, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
import college

ARGS = sys.argv[sys.argv.index('--') + 1:]; BAKE = ARGS[0] == 'bake'  # bake.py uses this file too
VIEW, OUT = (ARGS[0], ARGS[1]) if not BAKE else ('home', '')
SAMPLES, WIDTH = (int(ARGS[2]) if len(ARGS) > 2 else 32, int(ARGS[3]) if len(ARGS) > 3 else 960) if not BAKE else (0, 0)
TEX = os.environ.get('CITY_TEXTURES', 'E:/Projects/wanted-city-project/textures')  # Poly Haven, CC0
CITY = os.path.join(HERE, '..', 'src', 'city'); L = json.load(open(os.path.join(HERE, 'layout.json')))
STOPS, ROAD, N = L['stops'], L['road'], len(L['road']) - 1
SUN = Vector((.70, -.71, math.tan(math.radians(25)))).normalized()  # lights the fronts from Home to Jai Ambey Computer
SUN_SOUTH = Vector((.70, .71, math.tan(math.radians(25)))).normalized()  # there the houses look the other way, so the sun moves on with the car
if VIEW in ('hostel-canteen', 'hostel-escape'): SUN = SUN_SOUTH
HAZE = {'home': (58, 138), 'about': (54, 132), 'ambey-pc': (48, 122), 'hostel-canteen': (48, 122), 'hostel-escape': (44, 116)}[VIEW]; HAZE_COLOR = rgb('#f1e8da')
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
rnd = random.Random(11)


class own_chance:
    """Inside this, all random choices come from their own series. So new things never change the older streets."""
    def __init__(self, seed): self.seed = seed
    def __enter__(self): self.before = rnd.getstate(); rnd.seed(self.seed)
    def __exit__(self, *_): rnd.setstate(self.before)


# ---------- materials ----------
def haze_group():
    t = bpy.data.node_groups.new('Haze', 'ShaderNodeTree')
    t.interface.new_socket('In', in_out='INPUT', socket_type='NodeSocketShader'); t.interface.new_socket('Out', in_out='OUTPUT', socket_type='NodeSocketShader')
    n, l = t.nodes, t.links; i, o = n.new('NodeGroupInput'), n.new('NodeGroupOutput'); cam, path, rng = n.new('ShaderNodeCameraData'), n.new('ShaderNodeLightPath'), n.new('ShaderNodeMapRange')
    rng.interpolation_type = 'SMOOTHSTEP'; rng.inputs['From Min'].default_value, rng.inputs['From Max'].default_value = HAZE
    mul, mix, em = n.new('ShaderNodeMath'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeEmission'); mul.operation = 'MULTIPLY'; em.inputs[0].default_value = (*HAZE_COLOR, 1)
    l.new(cam.outputs['View Distance'], rng.inputs['Value']); l.new(rng.outputs[0], mul.inputs[0]); l.new(path.outputs['Is Camera Ray'], mul.inputs[1]); l.new(mul.outputs[0], mix.inputs[0]); l.new(i.outputs[0], mix.inputs[1]); l.new(em.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], o.inputs[0])
    return t


GROUP = haze_group()


def finish(m, shader):
    t = m.node_tree
    if BAKE: o = next((x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'), None) or t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(shader, o.inputs['Surface']); return
    o = next((x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'), None) or t.nodes.new('ShaderNodeOutputMaterial'); g = t.nodes.new('ShaderNodeGroup'); g.node_tree = GROUP
    t.links.new(shader, g.inputs[0]); t.links.new(g.outputs[0], o.inputs['Surface'])


def material(name, color=(1, 1, 1), rough=.85, metal=0, coat=0, emit=0, spec=.3, tint=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next((x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'), None) or t.nodes.new('ShaderNodeBsdfPrincipled')
    for k, v in (('Base Color', (*color, 1)), ('Roughness', rough), ('Metallic', metal), ('Coat Weight', coat), ('Specular IOR Level', spec), ('Emission Color', (*color, 1)), ('Emission Strength', emit)): b.inputs[k].default_value = v
    col = None
    if tint: a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'tint'; col = a.outputs[0]; t.links.new(col, b.inputs['Base Color'])
    finish(m, b.outputs[0]); return m, t, b, col


def picture(t, file, tile=None, coords=None):
    n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(file, check_existing=True)
    if coords is not None: t.links.new(coords, n.inputs[0])
    return n


def mixed(t, a, b, fac, mode='MIX'):
    n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; c = [s for s in n.inputs if s.type == 'RGBA']; n.inputs[0].default_value = 1
    for s, v in ((n.inputs[0], fac), (c[0], a), (c[1], b)):
        if hasattr(v, 'links'): t.links.new(v, s)
        else: s.default_value = (*v, 1) if isinstance(v, tuple) else v
    return [s for s in n.outputs if s.type == 'RGBA'][0]


MEANS = {}
def mean(file):
    if file not in MEANS:
        i = bpy.data.images.load(file, check_existing=True); i.scale  # the average colour, so a texture only adds its pattern
        p = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(p); p = p.reshape(-1, 4)[::37, :3]; p = np.where(p <= .04045, p / 12.92, ((p + .055) / 1.055) ** 2.4); MEANS[file] = [float(v) for v in p.mean(0)]
    return MEANS[file]


PLAIN_GROUND = [False]  # while baking, the map of the ground has no fine pattern: the website adds it
def pattern(t, name, coords=None, strength=1, grey=True):
    """A texture divided by its average: 1 = unchanged."""
    if PLAIN_GROUND[0]: return (1, 1, 1)
    f = f'{TEX}/{name}_diff.jpg'; k = mean(f); img = picture(t, f, coords=coords); out = img.outputs[0]
    if grey: bw = t.nodes.new('ShaderNodeRGBToBW'); t.links.new(out, bw.inputs[0]); out = bw.outputs[0]; a = .2126 * k[0] + .7152 * k[1] + .0722 * k[2]; k = [a] * 3
    d = mixed(t, out, tuple(strength / v for v in k), 1, 'MULTIPLY') if strength == 1 else mixed(t, (1, 1, 1), mixed(t, out, tuple(1 / v for v in k), 1, 'MULTIPLY'), strength)
    return d


def noise(t, scale, lo, hi, detail=6, kind='Object'):
    c, n, r = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeMapRange'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = lo, hi; t.links.new(c.outputs[kind], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs['Value']); return r.outputs[0]


def dirty(t, amount):
    """Less dirt where the shapes were made with a smaller Geo.dirt (stored beside their colour)."""
    a, n = t.nodes.new('ShaderNodeVertexColor'), t.nodes.new('ShaderNodeMath'); a.layer_name = 'tint'; n.operation = 'MULTIPLY'; t.links.new(a.outputs[1], n.inputs[0]); t.links.new(amount, n.inputs[1]); return n.outputs[0]


MATS = {}
DIRT = {}  # the brown dirt on walls by itself: bake.py paints it into the light map
def make_materials():
    for name, file, grey, rough in (('plaster', 'painted_plaster_wall', True, .9), ('concrete', 'concrete_wall_008', True, .9), ('paving', 'concrete_pavement', True, .9), ('bark', 'bark_platanus', True, .95)):
        m, t, b, col = material(name, rough=rough, spec=.15); c = mixed(t, col, pattern(t, file, strength=.8 if name == 'plaster' else 1), 1, 'MULTIPLY')
        c = mixed(t, c, mixed(t, c, rgb('#b49a7c'), 1, 'MULTIPLY'), dirty(t, noise(t, .55, .52, .78))); t.links.new(c, b.inputs['Base Color']); MATS[name] = m
        DIRT[name] = (m, b, mixed(t, (1, 1, 1), rgb('#b49a7c'), dirty(t, noise(t, .55, .52, .78))))
    if BAKE: m, t, b, col = material('path', rough=.9, spec=.15); t.links.new(mixed(t, col, mixed(t, col, rgb('#b49a7c'), 1, 'MULTIPLY'), noise(t, .55, .52, .78)), b.inputs['Base Color']); MATS['path'] = m
    else: MATS['path'] = MATS['paving']
    m, t, b, col = material('brick', rough=.95, spec=.1); hsv = t.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = .72; hsv.inputs['Hue'].default_value = .512; hsv.inputs['Value'].default_value = 1.25
    img = picture(t, f'{TEX}/red_brick_03_diff.jpg'); t.links.new(img.outputs[0], hsv.inputs['Color']); t.links.new(mixed(t, hsv.outputs[0], col, 1, 'MULTIPLY'), b.inputs['Base Color']); MATS['brick'] = m
    for name, rough, metal, coat in (('plain', .8, 0, 0), ('cloth', .95, 0, 0), ('metal', .5, .25, 0), ('tin', .5, .35, 0), ('paint', .35, 0, .8), ('glassy', .15, 0, .5), ('wire', .8, 0, 0)): MATS[name] = material(name, rough=rough, metal=metal, coat=coat)[0]
    MATS['glass'] = material('glass', rgb('#1d2529'), .06, tint=False, spec=.6)[0]; MATS['light'] = material('light', rgb('#fff3da'), .3, emit=.5, tint=False)[0]; MATS['tail'] = material('tail', rgb('#7a2a14'), .3, tint=False)[0]
    for name, rough, spec in (('sheet', .8, .2), ('window', .12, .5), ('leaf', .7, .2)):
        m, t, b, col = material(name, rough=rough, spec=spec); img = picture(t, os.path.join(HERE, 'sheet.png')); c = mixed(t, img.outputs[0], col, 1, 'MULTIPLY'); t.links.new(c, b.inputs['Base Color']); shader = b.outputs[0]
        if name == 'leaf': tr, mx = t.nodes.new('ShaderNodeBsdfTranslucent'), t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35; t.links.new(mixed(t, c, rgb('#fff0a8'), .25, 'MULTIPLY'), tr.inputs[0]); t.links.new(shader, mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); shader = mx.outputs[0]
        for g in [x for x in t.nodes if x.type == 'GROUP']: t.nodes.remove(g)
        finish(m, shader); MATS[name] = m
        if name != 'window':  # cut out the picture after the haze, so the empty parts stay empty
            haze, end = next((x for x in t.nodes if x.type == 'GROUP'), None), next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); cut, mx = t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeMixShader')
            t.links.new(img.outputs[1], mx.inputs[0]); t.links.new(cut.outputs[0], mx.inputs[1]); t.links.new(haze.outputs[0] if haze else shader, mx.inputs[2]); t.links.new(mx.outputs[0], end.inputs['Surface'])
    MATS['red'] = material('red', rgb('#ae0d06'), .6, emit=.1, tint=False, spec=.25)[0]; MATS['white'] = material('white', rough=.9, spec=.1)[0]
    for name, solid_, colour, glow_ in (('clear', .3, '#dbe7ea', .05), ('beam', .035, '#fff0c4', 1.0), ('spot', .1, '#ffedba', 1.0)):  # glass, and the light of the torch
        m, t, b, _ = material(name, rgb(colour), .05, emit=glow_, tint=False, spec=.6); [t.nodes.remove(x) for x in list(t.nodes) if x.type == 'GROUP']; cut, mx = t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = solid_; t.links.new(cut.outputs[0], mx.inputs[1]); t.links.new(b.outputs[0], mx.inputs[2]); finish(m, mx.outputs[0]); MATS[name] = m
    PLAIN_GROUND[0] = BAKE
    m, t, b, _ = material('lawn', tint=False, rough=1, spec=.05); co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5,) * 3; t.links.new(co.outputs['Object'], mp.inputs[0])
    t.links.new(mixed(t, mixed(t, rgb('#7f8f45'), rgb('#9a9a55'), noise(t, .5, .4, .66)), pattern(t, 'leafy_grass', mp.outputs[0], .7), 1, 'MULTIPLY'), b.inputs['Base Color']); MATS['lawn'] = m
    # the ground: dust, trodden earth and dry grass
    m, t, b, _ = material('ground', tint=False, rough=1, spec=.05); co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.28,) * 3; t.links.new(co.outputs['Object'], mp.inputs[0]); uv = mp.outputs[0]
    dust = mixed(t, rgb('#d3bd9b'), rgb('#b89c77'), noise(t, .12, .35, .68)); dust = mixed(t, dust, pattern(t, 'brushed_concrete', uv), 1, 'MULTIPLY'); dust = mixed(t, dust, pattern(t, 'road_damaged', uv, .6), 1, 'MULTIPLY')
    grass = mixed(t, rgb('#a59d62'), pattern(t, 'leafy_grass', uv, .8), 1, 'MULTIPLY'); t.links.new(mixed(t, dust, grass, noise(t, .09, .49, .6, 9)), b.inputs['Base Color']); MATS['ground'] = m
    # the road: uv = (metres across, metres along)
    m, t, b, _ = material('road', tint=False, rough=.85, spec=.25); co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.36,) * 3; t.links.new(co.outputs['UV'], mp.inputs[0]); uv = mp.outputs[0]; sep = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(co.outputs['UV'], sep.inputs[0])
    def calc(op, a, v, w=None):
        n = t.nodes.new('ShaderNodeMath'); n.operation = op
        for s, q in zip(n.inputs, (a, v, w)):
            if q is None: continue
            if hasattr(q, 'links'): t.links.new(q, s)
            else: s.default_value = q
        return n.outputs[0]
    def soft(x, lo, hi): r = t.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = lo, hi; t.links.new(x, r.inputs['Value']); return r.outputs[0]
    off = calc('ABSOLUTE', sep.outputs[0], 0); c = mixed(t, rgb('#77736f'), rgb('#8d8780'), noise(t, .5, .4, .65)); c = mixed(t, c, pattern(t, 'asphalt_02', uv), 1, 'MULTIPLY')
    track = calc('ABSOLUTE', calc('SUBTRACT', off, 1.2), 0); c = mixed(t, c, rgb('#5d5a58'), calc('MULTIPLY', calc('SUBTRACT', 1, soft(track, .2, .95)), .5))  # darker where the tyres roll
    patch = calc('GREATER_THAN', noise(t, .22, 0, 1, 1), .63); c = mixed(t, c, rgb('#55524f'), calc('MULTIPLY', patch, .55))  # repaired places
    line = calc('MULTIPLY', calc('LESS_THAN', off, .07), calc('LESS_THAN', calc('FLOORED_MODULO', sep.outputs[1], 4), 1.68)); c = c if BAKE else mixed(t, c, rgb('#ded8c9'), calc('MULTIPLY', line, noise(t, 3.5, .36, .52)))
    edge = calc('ADD', off, calc('MULTIPLY', noise(t, .8, 0, 1), 1.1)); c = mixed(t, c, rgb('#c4ab86'), calc('MULTIPLY', soft(edge, 2.25, 3.25), .92)); t.links.new(c, b.inputs['Base Color']); MATS['road'] = m


def round_normals(me, v, f, r):
    """Neighbouring faces of round shapes get the same normal at their shared corners. Flat faces keep their own."""
    total = {}; own = []
    for face, smooth in zip(f, r):
        a, b, c = (Vector(v[i]) for i in face[:3]); q = (b - a).cross(c - a)
        if len(face) == 4: q = (Vector(v[face[2]]) - a).cross(Vector(v[face[3]]) - Vector(v[face[1]]))
        own.append(q)
        if smooth:
            for i in face: k = tuple(round(x, 3) for x in v[i]); total[k] = total.get(k, Vector()) + q
    out = []
    for face, smooth, q in zip(f, r, own):
        for i in face: k = total[tuple(round(x, 3) for x in v[i])] if smooth else q; out.append(k.normalized()[:] if k.length > 1e-12 else (0, 0, 1))
    me.normals_split_custom_set(out)


def build(geo, name='city'):
    made = []
    for mat, (v, f, u, c, n, r) in geo.parts.items():
        me = bpy.data.meshes.new(f'{name}-{mat}'); me.from_pydata(v, [], f); me.uv_layers.new(name='uv').data.foreach_set('uv', [x for p in u for x in p])
        me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', [x for p in c for x in p]); me.materials.append(MATS[mat]); me.polygons.foreach_set('use_smooth', [a or mat == 'leaf' for a in r])
        if mat == 'leaf': me.normals_split_custom_set([q or (0, 0, 1) for q in n])
        if any(r) and mat != 'leaf': round_normals(me, v, f, r)
        o = bpy.data.objects.new(me.name, me); S.collection.objects.link(o); made.append(o)
    print('triangles', name, sum(sum(len(f) - 2 for f in p[1]) for p in geo.parts.values()), flush=True); return made


# ---------- road and ground ----------
def near(i): i %= N; return ROAD[i]
def road_point(metres, side=0, h=0):
    """A place on the road: side = metres towards the outside of the loop. Returns (point, angle)."""
    t = metres / L['ROAD_LENGTH'] * N; i = math.floor(t); a, b = near(i), near(i + 1); k = t - i; p = [a[j] * (1 - k) + b[j] * k for j in range(6)]
    return Vector((p[0] + p[3] * side, -(p[2] + p[5] * side), h)), math.atan2(p[3], p[5])  # the road runs towards local +x


def street(g, start, end):
    def strip(mat, a, b, h, step=1.0, col=(1, 1, 1), metres=False):
        m = start
        while m < end:
            q = min(m + step, end); pts = [road_point(m, a, h)[0], road_point(q, a, h)[0], road_point(q, b, h)[0], road_point(m, b, h)[0]]; uv = [(a, m), (a, q), (b, q), (b, m)]
            if not metres: uv = [(x / 2.4, y / 2.4) for x, y in uv]
            g.face(mat, pts[::-1], uv[::-1], col); m = q
    strip('road', -2.72, 2.72, .03, metres=True); strip('path', -4.3, -2.68, .165, col=rgb('#c8bba6')); strip('path', 2.68, 4.0, .15, col=rgb('#bfae92'))
    m = start; i = 0
    while m < end:
        for s in (-2.64, 2.64):
            p, a = road_point(m + .45, s, 0)
            with g.at(*p, a): g.box('concrete', .88, .22, .2, col=rgb('#d9cba9' if i % 2 else '#5c5751'), skip='u')
        for s, h in ((-4.3, .165), (4.0, .15)):
            p, a = road_point(m + .45, s, 0)
            with g.at(*p, a): g.box('concrete', 1.0, .12, h + .01, col=CONCRETE, skip='u')
        m += .9; i += 1
    for m in np.arange(start + 3, end, 17.3): p, a = road_point(m, rnd.choice((-.9, 1.3)), .036); g.flat('manhole', .85, .85, *p, a)
    for m in np.arange(start, end, 6.1): p, a = road_point(m + rnd.uniform(0, 3), rnd.uniform(-2, 2), .035); g.flat('crack', 2.2, 2.2, *p, rnd.uniform(0, 6))
    for m in np.arange(start, end, .42):  # dry grass along the edges
        for s, chance in ((4.3, .6), (-4.55, .25), (rnd.uniform(4.6, 15), .9), (4.8 + 9 * (math.sin(m * .37) * .5 + .5), .8), (5.6 + 9 * (math.sin(m * .37) * .5 + .5), .7)):
            if rnd.random() < chance: p, _ = road_point(m + rnd.uniform(-.4, .4), s + rnd.uniform(-.1, .4), 0); tuft(g, rnd, p.x, p.y, 0, rnd.uniform(.12, .34) * (1.5 if rnd.random() < .1 else 1))


def free(x, y, margin=5.2):
    return all((r[0] - x) ** 2 + (-r[2] - y) ** 2 > margin ** 2 for r in ROAD[::4])


def at_stop(g, name, along=0, inward=0, turn=0, h=0):
    s = STOPS[name]; m = Matrix.Translation((s['position'][0], -s['position'][2], 0)) @ Matrix.Rotation(s['angle'], 4, 'Z') @ Matrix.Translation((along, inward, h)) @ Matrix.Rotation(turn, 4, 'Z'); g.stack.append(m); return g


def by_road(g, metres, inward, turn=0):
    """Like at_stop, but follows the bends of the road."""
    p, a = road_point(metres, -inward); g.stack.append(Matrix.Translation(p) @ Matrix.Rotation(a + turn, 4, 'Z')); return g


def far_house(g, w, floors):
    """Only seen through the haze: walls, windows and a tank."""
    col = rgb(rnd.choice(['#d8c7a6', '#c9b9a0', '#cdd0c4', '#d9b99a', '#b9c4c2', '#d3b7a6'])); h = floors * F; body(g, w, 8, 0, h, col, floors=floors); parapet(g, w, 8, h, col); tank(g, rnd.uniform(-2, 2), 4, h); g.box('plaster', 2.2, 2.2, 2, -w * .3, 5, h, col, 'u')
    for side, width, place in sides(g, w, 8)[:3]:
        with place():
            for f in range(floors):
                for i in range(3): g.card('win%d' % rnd.randrange(5), 1.1, 1.3, width * (i - 1) * .3, -.03, f * F + .7, mat='window')


def forecourt(g, start, end, a, b):
    """Trodden paving between the footpath and the houses."""
    m = start
    while m < end:
        q = m + 1.5; pts = [road_point(m, -b, .02)[0], road_point(q, -b, .02)[0], road_point(q, -a, .02)[0], road_point(m, -a, .02)[0]]; g.face('path', pts[::-1], [(a / 2.4, m / 2.4), (a / 2.4, q / 2.4), (b / 2.4, q / 2.4), (b / 2.4, m / 2.4)], rgb('#b9a78c')); m = q


def clutter(g, x, y, turn=0):
    """Crates, sacks, a bin and a pile of bricks."""
    with g.at(x, y, 0, turn):
        for i in range(4): g.box('plain', .5, .4, .3, -.3 + (i % 2) * .55, 0, (i // 2) * .3, rgb(['#9b7a4e', '#587b86', '#a98a5c', '#7d9468'][i]), 'u')
        for i in range(3): g.ball('cloth', .95 + i * .3, rnd.uniform(-.1, .1), .2, .42, .36, .44, rgb('#cdbb94'), 8, 5)
        g.tube('plain', .24, .62, -1.0, .1, 0, rgb('#3e7f6c'), 10, .28)


def bricks(g, x, y):
    with g.at(x, y, 0, rnd.uniform(0, 3)):
        for i in range(3): g.box('brick', 1.9 - i * .35, 1.0 - i * .15, .22, 0, 0, i * .22, skip='u')
        for _ in range(8): g.box('brick', .2, .1, .07, rnd.uniform(-1.6, 1.6), rnd.uniform(-1, 1), 0, skip='u')


# ---------- my things ----------
def untangle(pts):
    """In the font, the outline of the G crosses itself in the inner corner. Cuts off such tiny loops, they would show as a dark spot."""
    n = len(pts)
    for i in range(n):
        for j in range(i + 2, min(i + 6, n + i - 1)):
            a, b, c, d = (Vector(pts[k % n]) for k in (i, i + 1, j, j + 1)); r, s = b - a, d - c; k = r.x * s.y - r.y * s.x; e = c - a
            if abs(k) < 1e-12: continue
            t, u = (e.x * s.y - e.y * s.x) / k, (e.x * r.y - e.y * r.x) / k
            if 1e-6 < t < 1 - 1e-6 and 1e-6 < u < 1 - 1e-6:
                lost = {q % n for q in range(i + 1, j + 1)}; out = []
                for q in range(n):
                    if q not in lost: out.append(pts[q])
                    if q == i: out.append(tuple(a + r * t))
                print('cut a loop off at', tuple(a + r * t), flush=True); return untangle(out)
    return pts


def letters():
    k = 7 / L['CAP_HEIGHT']; s = STOPS['home']
    for one in L['LETTERS']:
        cu = bpy.data.curves.new(one['char'], 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = 1.11; cu.bevel_depth = .09; cu.bevel_resolution = 2; cu.offset = -.09; cu.materials.append(MATS['red'])
        for path in [one['outline'], *one['holes']]:
            pts = []
            for c in path:
                q = c[1:]
                if c[0] == 'Q': a = pts[-1]; pts += [tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * q[j] + t * t * q[2 + j] for j in (0, 1)) for t in [i / 7 for i in range(1, 8)]]
                else: pts.append((q[0], q[1]))
            if math.dist(pts[0], pts[-1]) < 1e-5: pts.pop()
            pts = untangle(pts)
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
            for p, (x, y) in zip(sp.points, pts): p.co = ((x + one['x'] - L['WORD_WIDTH'] / 2) * k, y * k, 0, 1)
        o = bpy.data.objects.new('letter', cu); S.collection.objects.link(o)
        o.matrix_world = Matrix.Translation((s['position'][0], -s['position'][2], 0)) @ Matrix.Rotation(s['angle'], 4, 'Z') @ Matrix.Translation((0, 10.3, .17)) @ Matrix.Rotation(math.pi / 2, 4, 'X')


def car_parts(file):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(CITY, file)); new = [o for o in bpy.data.objects if o not in before]
    for o in new: o.hide_render = True
    return next(o for o in new if o.name.startswith('body')), next(o for o in new if o.name.startswith('wheel'))


def car_materials(paint, key):
    make = lambda n, c, r, **k: material(f'{key}-{n}', rgb(c), r, tint=False, **k)[0]; red = key == 'my'
    return {'paint': make('paint', paint, .3, coat=1, emit=.05 if red else 0), 'glass': make('glass', '#0d1013', .05, spec=.7), 'dark': make('dark', '#15171b', .55), 'metal': make('metal', '#a3a8b0', .3, metal=.9), 'light': make('light', '#ffffff', .2, emit=.5),
            'brake': make('brake', '#ff3a24' if red else '#6a1c12', .2, emit=.9 if red else 0), 'plate': make('plate', '#f4f2ea', .5), 'rubber': make('rubber', '#1a1c20', .9), 'blue': None}


def car(parts, mats, where, angle, wheel_z):
    base = Matrix.Translation(where) @ Matrix.Rotation(angle, 4, 'Z')
    def copy(src, m):
        me = src.data.copy(); o = bpy.data.objects.new('car', me); S.collection.objects.link(o); o.matrix_world = base @ m; names = [x.name.split('.')[0] for x in src.data.materials]
        if 'blue' in names:  # the light bar: not on normal cars
            import bmesh
            b = bmesh.new(); b.from_mesh(me); top = [f for f in b.faces if names[f.material_index] == 'blue']; low = min(v.co.z for f in top for v in f.verts) - .06; bmesh.ops.delete(b, geom=[f for f in b.faces if names[f.material_index] == 'blue' or (min(v.co.z for v in f.verts) > low and names[f.material_index] in ('dark', 'metal', 'light'))], context='FACES'); b.to_mesh(me)
        for i, n in enumerate(names): me.materials[i] = mats[n] or mats['dark']
    body_, wheel_ = parts; copy(body_, body_.matrix_world)
    for x in (1.098, -1.098):
        for y in (wheel_z, -wheel_z): copy(wheel_, Matrix.Translation((x, y, .264)) @ Matrix.Rotation(math.pi if y > 0 else 0, 4, 'Z') @ wheel_.matrix_world)


def computer_shop(g):
    """Jai Ambey Computer: same size and same big laptop as before, now with real materials."""
    with at_stop(g, 'ambey-pc', 0, 11):
        W, cream = 13, rgb('#e9dcc2'); g.box('concrete', W + 1.2, 2.6, .2, 0, -1.0, 0, rgb('#d2c6b2'), 'u'); steps(g, .8, -2.3, 0, 1, 3, .1, .35)
        for x, q in ((-W / 2 + .3, .6), (W / 2 - .3, .6)): g.box('plaster', q, 8, 3.7, x, 4, 0, cream, 'u')
        for x in (-.35, 1.95): g.box('metal', .12, .14, 3.1, x, .12, .2, rgb('#c9ccce'))
        g.card('pcshop', W - 1.2, 3.1, 0, 3.2, .2, repeat=1); g.quad('concrete', (-W / 2, 0, .2), (W / 2, 0, .2), (W / 2, 3.2, .2), (-W / 2, 3.2, .2), rgb('#e5dccb')); g.quad('light', (-W / 2, 3.2, 3.3), (W / 2, 3.2, 3.3), (W / 2, 2.3, 3.32), (-W / 2, 2.3, 3.32))
        for x in (-5.6, -3.3, -1.6): g.box('metal', .06, .08, 3.0, x, .1, .2, rgb('#c9ccce'))
        for x in (3.6, 5.6): g.box('metal', .06, .08, 3.0, x, .1, .2, rgb('#c9ccce'))
        for x, w in ((-3.3, 5), (4, 3.2)):
            g.box('plain', w, .9, .95, x, 1.3, .2, rgb('#f0e9da')); g.box('plain', w + .1, 1, .06, x, 1.3, 1.15, rgb('#8a6a48'))
            for i in range(int(w / .95)):
                a = x - w / 2 + .5 + i * .95
                if i % 2: g.box('plain', .7, .45, .03, a, 1.15, 1.21, rgb('#8f959b')); g.box('plain', .7, .03, .46, a, 1.4, 1.23, rgb('#2b3038')); g.box('light', .62, .01, .36, a, 1.38, 1.28)
                else: g.box('plain', .3, .2, .03, a, 1.3, 1.21, DARK); g.box('plain', .05, .05, .25, a, 1.33, 1.2, DARK); g.box('plain', .85, .05, .52, a, 1.28, 1.42, DARK); g.quad('glassy', (a - .39, 1.25, 1.46), (a + .39, 1.25, 1.46), (a + .39, 1.25, 1.9), (a - .39, 1.25, 1.9), rgb('#5f93ad'))
        g.box('red', W + .5, .5, 1.7, 0, -.1, 3.2); g.card('ambey', W, 1.5, 0, -.36, 3.3, mat='sign')
        for x in (-4.5, -1.5, 1.5, 4.5): g.bar('metal', (x, -.35, 4.9), (x, -1.0, 5.25), .025, DARK); g.box('light', .28, .16, .07, x, -1.05, 5.2)
        with g.at(z=3.7):
            body(g, W, 8, 0, 2.7, cream, floors=1)
            for i in range(5): window(g, -5 + i * 2.5, 1.2 - .05, 1.25, 1.1, 'win2')
            stains(g, rnd, W, 2.6, 4, 1.0); side_windows(g, rnd, W, 8, 1, .1, WHITE, ('win2', 'win0')); z = 2.7
            for x, y, a, b in ((0, .08, W, .16), (-W / 2 + .08, 4, .16, 7.6), (W / 2 - .08, 4, .16, 7.6)): g.box('plaster', a, b, .35, x, y, z, cream, 'u')
            tank(g, -5.3, 6.6, z); tank(g, -4.0, 6.6, z); dish(g, 5.6, 1.2, z); g.box('metal', 1.3, .8, .9, 5.3, 6.3, z, rgb('#cac8c0'))
            with g.at(0, 3.3, z + .1):  # the laptop on a steel frame
                for x in (-3.8, 0, 3.8):
                    for y in (-2.2, 2.2): g.box('metal', .14, .14, .5, x, y, -.05, STEEL)
                g.box('metal', 8.4, 5.2, .3, 0, 0, .42, rgb('#aeb3b9')); g.flat('keys', 8.3, 5.1, 0, 0, .73)
                with g.at(0, 2.55, .72, tilt=('X', -.2)): g.box('metal', 8.4, .26, 5.3, 0, .13, 0, rgb('#4d5258')); g.card('screen', 7.95, 4.9, 0, -.012, .2, mat='sign')
                for x in (-2.6, 2.6): g.bar('metal', (x, 3.55, 4), (x, 4.3, 0), .06, STEEL)


# ---------- the stops and the road between them ----------
U = {'a': [('shop0', 'kirana', ('#2f7a74', '#efe3c2')), ('shutter1', 'tailor', None)], 'b': [('shop1', 'mobile', None), ('shop3', 'sweets', ('#d9a437', '#f2e6c8'))], 'c': [('shop2', 'cloth', ('#4f6f93', '#eee4cb')), ('shutter0', None, None), ('shop0', 'books', None)],
     'd': [('shop1', 'medical', None), ('shutter2', 'hardware', None)], 'e': [('shop3', 'sweets', ('#7a4f86', '#f0e3c0')), ('shop0', 'kirana', None), ('shutter0', 'electric', None)], 'f': [('shop1', 'salon', None)], 'g': [('shop1', 'electric', ('#547a4e', '#efe3c2')), ('shop2', 'tailor', None)]}


TAKEN = []
def claim(g, w, d, margin=.35):
    """Keeps a place for a house. Says no if something stands there already, or if the road is too close."""
    m = g.stack[-1]; box = [m @ Vector(p) for p in ((-w / 2 - margin, -margin, 0), (w / 2 + margin, -margin, 0), (w / 2 + margin, d + margin, 0), (-w / 2 - margin, d + margin, 0))]
    if any(min((Vector((r[0], -r[2], 0)) - p).length for r in ROAD[::3]) < 4.6 for p in box): return False
    for other in TAKEN:
        apart = False
        for q in (box, other):
            for i in range(2):
                axis = q[i + 1] - q[i]; a, b = [p.dot(axis) for p in box], [p.dot(axis) for p in other]; apart = apart or max(a) < min(b) or max(b) < min(a)
        if not apart: return False
    TAKEN.append(box); return True


LATER = []  # the places of the canteen and the hostel. Houses that would stand there are left out
def in_the_way(g, d):
    p = g.stack[-1] @ Vector((0, d / 2, 0))
    return any(x0 < (m.inverted() @ p).x < x1 and y0 < (m.inverted() @ p).y < y1 for m, x0, x1, y0, y1 in LATER)


def house(g, kind, k): 
    d = k.get('d', {'market': 5, 'narrow_house': 7.5, 'flats': 8, 'office': 8, 'corner_block': 8, 'workshop': 8, 'skeleton': 8}.get(kind.__name__, 7))
    if in_the_way(g, d): kind(Geo(), rnd, **k)
    elif claim(g, k.get('w', 8), d): kind(g, rnd, **k)
    else: print('no room for', kind.__name__, [round(v) for v in g.stack[-1].translation[:2]])


def far(g, w, floors):
    p = g.stack[-1].translation
    if min((Vector((r[0], -r[2], 0)) - p).length for r in ROAD[::5]) > 30 and (in_the_way(g, 8) or claim(g, w, 8)): far_house(Geo() if in_the_way(g, 8) else g, w, floors)


def a_tree(g, h, wide=.43):
    p = g.stack[-1].translation
    for q in TAKEN:  # not inside a house
        if all((q[(i + 1) % 4] - q[i]).cross(p - q[i]).z > -.2 for i in range(4)): return
    one = (p.copy(), h, rnd.randrange(3), rnd.uniform(-.5, .5))
    if not in_the_way(g, 0): TREES.append(one)


TREES = []
def reserve():
    with at_stop(Geo(), 'ambey-pc', 0, 11) as g: claim(g, 14, 8)
    with at_stop(Geo(), 'about', 0, 11.5) as g: claim(g, 33, 19)


def south_side(g):
    """From behind Jai Ambey Computer to the road after the hostel."""
    with at_stop(Geo(), 'hostel-canteen', 0, 11) as q: claim(q, 35, 10.5)
    with at_stop(Geo(), 'hostel-escape', .5, 11) as q: claim(q, 27, 12.5)
    with at_stop(g, 'hostel-canteen'): college.canteen(g, rnd)
    with at_stop(g, 'hostel-escape'): college.hostel(g, rnd)
    canteen_row = [(-20.5, 11.5, market, dict(w=8.4, units=U['g'])), (-17, 25.5, flats, dict(w=10, floors=3, col='#d5cdb6')), (-5.5, 26, brick_house, dict(w=8, floors=3)), (4.5, 25.5, flats, dict(w=10, floors=4, col='#c9d2c9', col2='#8f9f9b')), (15.5, 26, shop_house, dict(w=8, floors=3, col='#e3c48f', units=U['d'])), (25.5, 25, office, dict(w=9, floors=4)),
                   (-12, 41, narrow_house, dict(w=6, floors=4, col='#b9a5b5')), (-1, 41, skeleton, dict(w=9, floors=4)), (10, 41, flats, dict(w=11, floors=5, col='#dfc39a')), (22, 42, bungalow, dict(w=8, col='#c9d4c2')), (32, 41, shop_house, dict(w=9, floors=4, col='#dcae8c', units=U['b']))]
    for a, i, kind, k in canteen_row:
        with at_stop(g, 'hostel-canteen', a, i, rnd.uniform(-.03, .03)): house(g, kind, k)
    hostel_row = [(-19, 12, shop_house, dict(w=8, floors=3, col='#cdd3bd', units=U['g'])), (-14, 29, flats, dict(w=10, floors=4, col='#e4d4b4')), (-3, 29, narrow_house, dict(w=6, floors=4, col='#8fb0a6')), (5.5, 28, brick_house, dict(w=8, floors=4)), (16, 28, flats, dict(w=10, floors=4, col='#d9b99a', col2='#8a7a62')), (18.5, 11.5, corner_block, dict(w=7.6, floors=3, col='#e6d3a8', units=U['a'])), (27.5, 12, shop_house, dict(w=8, floors=3, col='#d3b7a6', units=U['c'][:2])), (27, 28, office, dict(w=9, floors=5)), (37, 12, bungalow, dict(w=7.5)), (38, 28, flats, dict(w=10, floors=4, col='#dfc8a0')),
                  (-9, 45, office, dict(w=9, floors=5)), (2, 45, shop_house, dict(w=9, floors=4, col='#dcc28c', units=U['d'])), (13, 45, flats, dict(w=11, floors=5, col='#cfc7ae')), (25, 45, skeleton, dict(w=9, floors=5)), (36, 45, flats, dict(w=10, floors=5, col='#d8cdb5'))]
    for a, i, kind, k in hostel_row:
        with at_stop(g, 'hostel-escape', a, i, rnd.uniform(-.03, .03)): house(g, kind, k)
    for stop, row in (('hostel-canteen', (57, 68)), ('hostel-escape', (61, 74))):
        for i in row:
            for a in range(-28, 62, 11):
                w, fl = rnd.uniform(7.5, 9.5), rnd.randint(3, 6)
                with at_stop(g, stop, a + rnd.uniform(-1, 1), i): far(g, w, fl)
    for stop, a, i, h in (('hostel-canteen', -15.5, 13.5, 5.2), ('hostel-canteen', 14.5, 18, 6.2), ('hostel-canteen', 19.5, 12.5, 5.2), ('hostel-canteen', -11, 23, 6), ('hostel-canteen', 10, 23.5, 6), ('hostel-canteen', 24, 8.6, 4.8), ('hostel-escape', -13.3, 9, 5), ('hostel-escape', 11.3, 18.5, 6.5), ('hostel-escape', -11.5, 19, 6), ('hostel-escape', 13.4, 7.2, 4.6), ('hostel-escape', 10.5, 26, 6), ('hostel-escape', 23, 24, 6), ('hostel-escape', -24, 9, 5), ('hostel-escape', -8, 42, 6.5), ('hostel-escape', 31, 42, 6.5)):
        with at_stop(g, stop, a, i): a_tree(g, h)
    for m in (186, 203, 236, 252):
        with by_road(g, m, 4.05): lamp(g, 0, 0)
    for m, i, t, k, q in ((183, 3.5, 1.57, 'man', .6), (190, 3.4, -1.57, 'saree', .4), (196, 3.5, 1.57, 'kurta', .5), (211, 3.4, -1.57, 'man', .6), (228, 3.5, 1.57, 'man', .6), (233, 3.4, 1.4, 'saree', .4), (246, 3.5, -1.57, 'kurta', .5)):
        with by_road(g, m, i): person(g, rnd, 0, 0, t, k, q, rnd.choice(['#e8e2d3', '#5d7f99', '#c9a24a', '#6d8b62']), low='#8a5d86' if k == 'saree' else None)
    forecourt(g, 185, 203, 4.3, 9); forecourt(g, 232, 262, 4.3, 11.5)
    with by_road(g, 196, 7.4): cart(g, rnd, 0, 0, .1)
    with by_road(g, 241, 6.8): rickshaw(g, 0, 0, .1)
    with by_road(g, 247, 8): clutter(g, 0, 0)
    with at_stop(g, 'hostel-escape'): 
        here = lambda *a: g.stack[-1] @ on_wall(*a)
        canteen_pole, end = wires(g, [(-36, 9.6), (-25, 10), (-13.8, 9.4)], 1); service(g, end, here(-7.8, 15.0, 6.9, -math.pi / 2))
        start, end = wires(g, [(14, 8.9), (23.2, 10.0), (33, 10.4)], 1); service(g, start, here(7.8, 15.0, 6.9, math.pi / 2)); service(g, end, here(33.25, 13.2, 4.6, -math.pi / 2))
    with at_stop(g, 'hostel-canteen'): service(g, canteen_pole, g.stack[-1] @ on_wall(3.6, 16.2, 3.4, math.pi / 2))


def home_side(g):
    row = [(-12.5, 25, bungalow, dict(w=7, col='#cdd6c2')), (-3.6, 24, shop_house, dict(w=8, d=7, floors=3, col='#e0bd83', units=U['a'])), (4.4, 24.5, brick_house, dict(w=6.4, units=U['g'], floors=3)),
           (13, 24, market, dict(w=9.4, units=U['e'])), (21.2, 24.5, narrow_house, dict(w=5.2, col='#86aeb0', units=U['f'], floors=3)),
           (-11, 40, flats, dict(w=10, floors=4, col='#e6d6b6', col2='#b38a68')), (0, 41, office, dict(w=9, floors=4)), (9.5, 40, skeleton, dict(w=8, floors=4)), (19, 39, flats, dict(w=9.5, floors=4, col='#c9d2c9', col2='#8f9f9b')), (29.5, 41, shop_house, dict(w=8, floors=4, col='#dcae8c', units=U['b'])),
           (-20, 57, shop_house, dict(w=9, floors=3, col='#d9cfae', units=U['d'])), (-8.5, 57, brick_house, dict(w=8, floors=4)), (2, 58, flats, dict(w=11, floors=5, col='#dfc39a')), (13.5, 57, narrow_house, dict(w=6, floors=4, col='#b9a5b5')), (22.5, 58, office, dict(w=9, floors=5)), (33, 58, flats, dict(w=10, floors=5, col='#d8cdb5')), (43.5, 57, bungalow, dict(w=8, col='#c7bfa8'))]
    for a, i, kind, k in row:
        with at_stop(g, 'home', a, i, rnd.uniform(-.03, .03)): house(g, kind, k)
    for a in range(-74, 60, 11):  # far away: only shapes in the haze
        w = rnd.uniform(7, 10); fl = rnd.randint(2, 4) if a < -18 else rnd.randint(3, 6)
        with at_stop(g, 'home', a + rnd.uniform(-1, 1), 74 if a > -25 else 66): far(g, w, fl)
    for a, i, h in ((-17.6, 17, 5.2), (19.8, 16.8, 5.6), (24.5, 20, 5.0), (-19.5, 33, 6), (26, 33, 6.2), (-5, 35.5, 5.5), (14, 34.5, 5.2), (-27, 52, 6.5), (-36, 55, 7), (-46, 53, 6.3), (-56, 56, 7), (-66, 54, 6), (36, 35, 6), (31, 27, 5)):
        with at_stop(g, 'home', a, i): a_tree(g, h)
    with at_stop(g, 'home', 0, 10.3): g.box('concrete', 35.5, 4.6, .15, col=rgb('#cfc3b0'), skip='u'); g.quad('path', (-17.5, -2.1, .165), (17.5, -2.1, .165), (17.5, 2.1, .165), (-17.5, 2.1, .165), rgb('#dccfb9'))
    with at_stop(g, 'home', 5, 20.3): g.quad('path', (-23, -4, .02), (19, -4, .02), (19, 4.4, .02), (-23, 4.4, .02), rgb('#b7a78f'))
    with at_stop(g, 'home'):
        for a, i, t, c in ((-8.8, 22.6, 1.4, '#4f7a8c'), (-7.6, 22.5, 1.5, '#d9d4c6'), (8.2, 22.6, 1.35, '#39424b'), (17.5, 22.4, 1.6, '#5f8a78'), (18.6, 22.5, 1.5, '#8b8f93')): scooter(g, a, i, t, c)
        cart(g, rnd, 2.2, 21.2, .15); rickshaw(g, -14.5, 20.6, .1); tea_stall(g, rnd, -21.2, 9.4, -.08)
        for a, i, t, k, q in ((1.2, 20.2, .4, 'saree', 0), (3.6, 22.3, 3.3, 'man', 0), (-4.2, 22.4, 2.6, 'kurta', .2), (11, 21, 1.5, 'man', .6), (15, 22, -.4, 'saree', .3), (-10.6, 20.6, -1.4, 'man', .6), (-15.3, 3.5, 1.57, 'man', .7), (-13.9, 3.6, 1.5, 'saree', .4), (12.2, 3.45, -1.55, 'kurta', .7)): person(g, rnd, a, i, t, k, q, low=rnd.choice(['#8a5d86', '#3e7f80', '#c2873a']) if k == 'saree' else None)
        for a in (-45, 21): lamp(g, a, 4.05)
        wires(g, [(-16.2, 17.2), (3.5, 17.2), (21.5, 17.2), (27, 36)], 0); clutter(g, 9.2, 22.9); clutter(g, -1.2, 22.8, .1); bricks(g, 24, 27); bricks(g, -24, 30)
        for a in (-16.6, -5.6, 5.4, 16.6): plant(g, rnd, a, 8.5, .17, .75); g.box('concrete', .1, .1, .1, a, 8.5, .1)
        for a in (-26.6, 19.4):
            with g.at(a, 5.6): g.box('plain', 1.5, .42, .07, 0, 0, .38, rgb('#8d6b48')); g.box('plain', 1.5, .06, .36, 0, .26, .5, rgb('#8d6b48')); [g.box('concrete', .12, .4, .38, q, 0, 0, CONCRETE) for q in (-.55, .55)]
        for i in range(26): a = 23.5 + i * .5; tuft(g, rnd, a + rnd.uniform(-.5, .5), 12 + rnd.uniform(-4, 9), 0, rnd.uniform(.3, .6))
        forecourt(g, -28, 27, 4.3, 8.2)
        for x in range(-76, -14, 4): g.box('plaster', 4, .16, 1.5, x, 49, 0, rgb('#dccdb0')); g.box('concrete', .3, .3, 1.7, x + 2, 49, 0, WHITE)  # wall of the playing field
        g.quad('path', (-42, 24, .015), (-39.5, 24, .015), (-36.5, 38, .015), (-39, 38, .015), rgb('#dcc7a2'))


def wires(g, places, trafo=-1):
    """Poles at these places with wires between them. Returns where the wires of the first and the last pole start."""
    last = None; first = None
    for i, (a, b) in enumerate(places):
        ends = pole(g, a, b, math.pi / 2, i == trafo); g.stack.append(Matrix())
        if last: [wire(g, p, q, rnd.uniform(.35, .7)) for p, q in zip(last, ends)]
        g.stack.pop(); last = ends; first = first or ends
    return first, last


def on_wall(x, y, z, turn):
    """A place on a wall. turn = where the wall looks: 0 = street, pi / 2 = right, -pi / 2 = left, pi = back."""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z')


LOOSE = {}  # poles that still need a wire to a house of another row
def ambey_side(g):
    computer_shop(g)
    row = [(-13.2, 11.4, shop_house, dict(w=8, d=7, floors=3, col='#dcb784', units=U['b'])), (10.6, 11.4, narrow_house, dict(w=5.2, col='#8fb0a6', units=U['f'], floors=3)), 
           (-11, 27, brick_house, dict(w=8, floors=3)), (0, 28, skeleton, dict(w=8, floors=3)), (10.5, 27, flats, dict(w=10, floors=4, col='#e4d4b4')), (22, 27, office, dict(w=9, floors=4)), (-4.5, 44, flats, dict(w=11, floors=4, col='#d6c7a8')), (8.5, 44, shop_house, dict(w=9, floors=4, col='#c4cdbf', units=U['d'])), (20, 44, workshop, dict(w=10)), (31, 43, flats, dict(w=10, floors=5, col='#dfc8a0')), (-17, 46, narrow_house, dict(w=6, floors=4, col='#c9aeb0'))]
    for a, i, kind, k in row:
        with at_stop(g, 'ambey-pc', a, i, rnd.uniform(-.02, .02)):
            house(g, kind, k)
    for m, i, kind, k in ((136.5, 11.3, corner_block, dict(w=7.6, floors=3, col='#e2cda6', units=U['a'])), (146, 11.5, brick_house, dict(w=7, floors=3, units=U['d'])), (155, 11.5, shop_house, dict(w=8, floors=3, col='#c3cdb8', units=U['g'])), (150, 26, flats, dict(w=10, floors=4, col='#dfc8a0')), (164.5, 12, narrow_house, dict(w=6, floors=3, col='#d9b58e')), (172.5, 12, flats, dict(w=8.5, floors=3, col='#d5cdb6')), (182, 12, bungalow, dict(w=7)), (168, 27, office, dict(w=9, floors=4))):
        with by_road(g, m, i): house(g, kind, k)
    forecourt(g, 93, 163, 4.3, 11.5)
    for m in (35, 86, 119.4, 150):
        with by_road(g, m, 4.05): lamp(g, 0, 0)
    for m, i, t, k, q in ((119.5, 3.5, 1.57, 'man', .7), (109, 3.5, -1.57, 'saree', .4), (105.5, 3.4, 1.57, 'kurta', .5), (136, 3.5, -1.57, 'man', .6), (143, 6.5, .6, 'saree', .1)):
        with by_road(g, m, i): person(g, rnd, 0, 0, t, k, q, low='#3e7f80' if k == 'saree' else None)
    for i in (36, 45, 54):  # fill the free places behind the shop
        for a in (-9, 1, 12, 23, 34):
            with at_stop(g, 'ambey-pc', a + rnd.uniform(-1, 1), i): far(g, rnd.uniform(7.5, 9.5), rnd.randint(3, 4))
    for a in range(-30, 52, 11):
        fl = rnd.randint(3, 6)
        with at_stop(g, 'ambey-pc', a, 60): far(g, 8.5, fl)
    for a, i, h in ((-8.3, 12.2, 4.0), (14, 22.5, 6), (-6, 23.5, 6), (15.2, 14, 5), (5, 24, 5.5), (-17.8, 23, 6), (28, 24, 6), (-3, 40, 6), (15, 39, 6)):
        with at_stop(g, 'ambey-pc', a, i): a_tree(g, h)
    with at_stop(g, 'ambey-pc'):
        for a, i, t, c in ((-5.6, 6.6, 1.35, '#4f7a8c'), (-4.5, 6.5, 1.45, '#d9d4c6'), (-3.4, 6.6, 1.3, '#39424b'), (5.4, 6.7, 1.4, '#5f8a78'), (12.6, 7.6, 1.5, '#8b8f93')): scooter(g, a, i, t, c)
        tea_stall(g, rnd, -10.6, 7.1, .06); cart(g, rnd, 9.3, 7.2, -.1); rickshaw(g, 17.2, 6.6, .12)
        for a, i, t, k, q in ((3.1, 7.6, .5, 'man', 0), (3.9, 7.3, -1.0, 'saree', 0), (-.6, 8.2, 2.9, 'kurta', .3), (9.0, 6.1, 3.0, 'saree', 0), (14.6, 7.4, .9, 'man', .6), (20, 7.8, 0, 'kurta', .2)): person(g, rnd, a, i, t, k, q, low=rnd.choice(['#8a5d86', '#3e7f80', '#c2873a']) if k == 'saree' else None)
        here = lambda *a: g.stack[-1] @ on_wall(*a)
        start, end = wires(g, [(-19, 9.7), (-8.9, 10.2), (7.3, 10.8)]); service(g, start, here(-17.2, 13.2, 6.2, -math.pi / 2)); service(g, end, here(8.0, 12.2, 5.3, -math.pi / 2), 2)
        LOOSE['salon'] = wires(g, [(15.6, 13.6)], 0)[0]; service(g, LOOSE['salon'], here(13.2, 13.9, 6.0, math.pi / 2)); clutter(g, 13.6, 10.2, -.1); clutter(g, -16, 10.3)


PARKED = [('home', -5.2, 20.3, .02, '#5d7486'), ('home', 20.8, 21, 0, '#dddcd6'), ('road', 139, 6.4, 0, '#dcdcd6'), ('road', 96.6, 3.47, 0, '#55708a')]
def parked_places():
    for name, a, i, turn, c in PARKED: yield (at_stop(Geo(), 'home', a, i, turn) if name == 'home' else by_road(Geo(), a, i, turn)).stack[-1] @ Matrix.Translation((0, 0, .17 if i < 4.3 else .02)), c


def between(g):
    """The road beside the college."""
    for m, i, h in ((31, 7.5, 5), (36.5, 9, 5.6), (41, 7, 4.8), (82.5, 8.2, 5.4), (87, 11, 6), (90.5, 7, 4.9), (93, 13, 5.8), (38, 15, 6), (84, 17, 6)):
        with by_road(g, m, i): a_tree(g, h)
    for m, i, t, k, q in ((33, 3.5, 1.57, 'man', .6), (47, 3.4, -1.57, 'saree', .4), (71, 3.5, 1.57, 'kurta', .6), (88, 3.4, -1.57, 'man', .6)):
        with by_road(g, m, i): person(g, rnd, 0, 0, t, k, q, low='#8a5d86' if k == 'saree' else None)
    for m in (34, 85.5):
        with by_road(g, m, 6): clutter(g, 0, 0)
    with by_road(g, 89, 6.2): rickshaw(g, 0, 0)
    forecourt(g, 83, 93, 4.3, 9)


def world():
    """The parts of the city: 'home' is needed for the first view, 'shop' (with the college) is loaded right after it, 'south' (canteen and hostel) later."""
    make_materials(); m, t, b, _ = material('sign', rough=.45, spec=.3, tint=False); img = picture(t, os.path.join(HERE, 'sheet.png')); t.links.new(img.outputs[0], b.inputs['Base Color']); t.links.new(img.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .16; MATS['sign'] = m
    reserve(); home, shop, south = Geo(), Geo(), Geo(); street(home, -95, 40); home_side(home); first = len(TREES); home_places = len(TAKEN)
    for name, x0, x1, y0, y1 in (('hostel-canteen', -21, 48, 3, 62), ('hostel-escape', -32, 20, 3, 42)): LATER.append((at_stop(Geo(), name).stack[-1], x0, x1, y0, y1))  # from here on: Home stays as it is
    street(Geo(), 40, 206); ambey_side(shop); between(shop)
    with own_chance(21): street(shop, 40, 149.7999)
    with own_chance(22), at_stop(shop, 'about'): college.college(shop, rnd)
    for a, i, h in ((-16.6, 10.5, 4.6), (-8.4, 14.6, 3.8), (8.2, 9.2, 3.9), (12.6, 9.8, 4.4), (-18.5, 15, 5.6), (19, 17, 6), (-7, 32, 6.5), (8, 33, 6.5)):
        with at_stop(shop, 'about', a, i): a_tree(shop, h)
    LATER.clear()
    with own_chance(24):  # the houses behind the college
        for a, i, kind, k in ((-27, 36, flats, dict(w=10, floors=4, col='#dfc39a')), (-15.5, 37, brick_house, dict(w=8, floors=4)), (-5, 37, narrow_house, dict(w=6, floors=4, col='#b9a5b5')), (4, 37, shop_house, dict(w=9, floors=4, col='#c9d2c9', units=U['d'])), (15, 37, flats, dict(w=10, floors=4, col='#e0c7a0')), (-21, 50, office, dict(w=9, floors=5)), (-9, 50, flats, dict(w=11, floors=5, col='#d9b99a')), (3, 50, skeleton, dict(w=9, floors=5)), (14, 50, office, dict(w=9, floors=4, col='#cfc7ae'))):
            with at_stop(shop, 'about', a, i, rnd.uniform(-.03, .03)):
                behind = a in (4, 15); shop.dirt = .25 if behind else 1; house(shop, kind, k)  # the canteen sees these two from behind
                if behind:
                    with own_chance(25): back_side(shop, rnd, k['w'], 8 if a == 15 else 7, 4 if a == 15 else 3, .3 if a == 15 else 2.85, ('win0', 'win2') if a == 15 else ('win1', 'win0'))
                if a == 15: service(shop, LOOSE['salon'], shop.stack[-1] @ on_wall(5, 7.0, 7.85, math.pi / 2))
                shop.dirt = 1
    second = len(TREES)
    del TAKEN[:home_places]  # the houses around Home can't be seen from there any more
    with own_chance(26): street(south, 149.8, 268)
    with own_chance(23): street(Geo(), 150, 268); south_side(south)  # the first one only keeps the houses as they are
    kinds = []
    for seed, cell in ((3, 'leaf0'), (8, 'leaf1'), (21, 'leaf0')): g = Geo(); tree(g, random.Random(seed), 5.5, 2.4, cell); kinds.append(g)
    return home, shop, south, kinds, first, second


def main():
    home, shop, south, kinds, first, _ = world(); metres = STOPS[VIEW]['progress'] * L['ROAD_LENGTH']; SOUTH = VIEW in ('hostel-canteen', 'hostel-escape')
    if not SOUTH: build(home, 'home'); letters()
    if VIEW == 'hostel-escape':
        with at_stop(south, 'hostel-escape', 4.3, 9): college.warden(south, rnd); college.torch_light(south, (-4.9, 1.2))
    if VIEW == 'about':  # on the website this flag waves
        with at_stop(shop, 'about', 0, 26): shop.face('red', [(.05, 0, 11.5), (1.2, .12, 11.55), (2.3, -.1, 11.45), (3.45, .06, 11.5), (3.45, .06, 13.5), (2.3, -.1, 13.45), (1.2, .12, 13.55), (.05, 0, 13.5)], [(0, 0)] * 8)
    build(shop, 'shop')
    if SOUTH or VIEW == 'ambey-pc': build(south, 'south')
    for i, k in enumerate(kinds):
        parts = build(k, f'tree{i}')
        for o in parts:
            o.hide_render = True
            for p, h, kind, turn in TREES[first if SOUTH else 0:]:
                if kind == i: c = o.copy(); S.collection.objects.link(c); c.hide_render = False; c.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(h / 5.5, 4)
    g = Geo(); g.face('ground', [(-400, -400, 0), (400, -400, 0), (400, 400, 0), (-400, 400, 0)], [(0, 0)] * 4); build(g, 'ground')
    p, a = road_point(metres + 1.5, -1.15, .03); car(car_parts('car.glb'), car_materials('#c90a03', 'my'), p, a, .67)
    body_wheel = car_parts('police.glb')
    for i, (m, c) in enumerate(parked_places()): car(body_wheel, car_materials(c, f'p{i}'), m.translation, m.to_euler().z, .621)
    light(); camera()


def light():
    # light: a warm low sun and a pale blue sky
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.2; sun.color = (1, .80, .56); sun.angle = math.radians(1.2); o = bpy.data.objects.new('sun', sun); S.collection.objects.link(o); o.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('sky'); S.world = w; w.use_nodes = True; t = w.node_tree; bg = next((x for x in t.nodes if x.type == 'BACKGROUND'), None) or t.nodes.new('ShaderNodeBackground'); co, sep, ramp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB')
    out = next((x for x in t.nodes if x.type == 'OUTPUT_WORLD'), None) or t.nodes.new('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0], out.inputs[0]); t.links.new(co.outputs['Generated'], sep.inputs[0]); t.links.new(sep.outputs[2], ramp.inputs[0]); e = ramp.color_ramp.elements; e[0].position, e[0].color = .0, (*HAZE_COLOR, 1); e[1].position, e[1].color = .55, (*rgb('#8fb2d6'), 1); q = e.new(.16); q.color = (*rgb('#e6e2da'), 1); t.links.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .95
    seen, path, mx = t.nodes.new('ShaderNodeBackground'), t.nodes.new('ShaderNodeLightPath'), t.nodes.new('ShaderNodeMixShader'); seen.inputs[0].default_value = (*HAZE_COLOR, 1); t.links.new(path.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(bg.outputs[0], mx.inputs[1]); t.links.new(seen.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])


def camera():
    # the camera of the website
    s = STOPS[VIEW]; k = s['desktop']; P, FW, OU = (Vector(s[q]) for q in ('position', 'forward', 'outside')); up = lambda v: Vector((v.x, -v.z, v.y)); eye = P + OU * k['distance'] + FW * k['sideways']; eye.y = k['height']; aim = P - OU * k['lookAt'][1]; aim.y = k['lookAt'][0]; eye, aim = up(eye), up(aim)
    cam = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', cam); S.collection.objects.link(o); S.camera = o; o.location = eye; o.rotation_euler = (aim - eye).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(k['fov']); cam.clip_end = 600
    R = S.render; R.resolution_x, R.resolution_y = WIDTH, round(WIDTH * 785 / 1521); ratio = R.resolution_x / R.resolution_y; cam.shift_x = (.5 - k['subjectAt'][0]) * ratio; cam.shift_y = -(.5 - k['subjectAt'][1])
    R.engine = 'CYCLES'; c = S.cycles; c.samples = SAMPLES; c.use_denoising = True; c.max_bounces = 5; c.transparent_max_bounces = 16; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.refresh_devices()
    for d in pr.devices: d.use = d.type == 'OPTIX'
    c.device = 'GPU'; c.denoiser = 'OPENIMAGEDENOISE'; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; R.image_settings.file_format = 'PNG'; R.filepath = OUT; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':  # also true when Blender runs this file
    bpy.ops.preferences.addon_enable(module='cycles'); main()
