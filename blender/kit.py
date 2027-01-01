"""The building kit: shapes, windows, balconies, shops, trees, people and vehicles.
Everything is written into one Geo object, which keeps one list of faces per material.
Local directions: x = along the street, -y = towards the street, z = up. Sizes fit the red car
(about 0.8 of real life): a floor is 2.5 high and a person 1.35."""
import json, math, os, random
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = json.load(open(os.path.join(HERE, 'sheet.json')))
TILE = {'plaster': 3.0, 'brick': 1.9, 'concrete': 3.2, 'paving': 2.4, 'bark': .9, 'plain': 1, 'tin': 1, 'metal': 1, 'cloth': 1}
F = 2.5  # one floor


def rgb(text):
    c = [int(text[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)


CONCRETE, WHITE, DARK, STEEL = rgb('#b9b2a6'), rgb('#eae4d8'), rgb('#2b2a29'), rgb('#77787a')


class Geo:
    def __init__(self):
        self.parts, self.stack, self.dirt = {}, [Matrix()], 1  # dirt: how strong the brown dirt on the walls is

    # --- placing ---
    def at(self, x=0, y=0, z=0, turn=0, scale=1, tilt=None):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z')
        if tilt: m = m @ Matrix.Rotation(tilt[1], 4, tilt[0])
        self.stack.append(self.stack[-1] @ m @ Matrix.Scale(scale, 4))
        return self

    def __enter__(self): return self
    def __exit__(self, *_): self.stack.pop()

    # --- faces ---
    def face(self, mat, points, uvs, col=(1, 1, 1), normals=None, smooth=False):
        v, f, u, c, n, r = self.parts.setdefault(mat, ([], [], [], [], [], [])); r.append(smooth)
        m, start = self.stack[-1], len(v)
        v.extend((m @ Vector(p))[:] for p in points)
        f.append(tuple(range(start, start + len(points))))
        u.extend(uvs); c.extend([(*col, self.dirt)] * len(points))
        n.extend([(m.to_3x3() @ Vector(q)).normalized()[:] for q in normals] if normals else [None] * len(points))

    def quad(self, mat, a, b, c, d, col=(1, 1, 1)):
        t = TILE.get(mat, 1); w = (Vector(b) - Vector(a)).length / t; h = (Vector(d) - Vector(a)).length / t
        o, p = (a[0] + a[1]) * .37 % 1, a[2] * .41 % 1
        self.face(mat, [a, b, c, d], [(o, p), (o + w, p), (o + w, p + h), (o, p + h)], col)

    def box(self, mat, w, d, h, x=0, y=0, z=0, col=(1, 1, 1), skip=''):
        """x, y = middle, z = bottom. skip = faces to leave out: f(ront) b(ack) l r t(op) u(nder)."""
        a, b, c, e, g, k = x - w / 2, x + w / 2, y - d / 2, y + d / 2, z, z + h
        for name, pts in (('f', ((a, c, g), (b, c, g), (b, c, k), (a, c, k))), ('b', ((b, e, g), (a, e, g), (a, e, k), (b, e, k))),
                          ('l', ((a, e, g), (a, c, g), (a, c, k), (a, e, k))), ('r', ((b, c, g), (b, e, g), (b, e, k), (b, c, k))),
                          ('t', ((a, c, k), (b, c, k), (b, e, k), (a, e, k))), ('u', ((a, e, g), (b, e, g), (b, c, g), (a, c, g)))):
            if name not in skip: self.quad(mat, *pts, col)

    def card(self, cell, w, h, x=0, y=0, z=0, col=(1, 1, 1), mat='sheet', repeat=1, crop=(0, 0, 1, 1)):
        """A flat picture from the sheet that faces the street. x = middle, z = bottom."""
        X, Y, W, H = SHEET[cell]; e = .6
        u0, u1 = (X + e + crop[0] * W) / 2048, (X + crop[2] * W - e) / 2048
        v0, v1 = 1 - (Y + H - e - crop[1] * H) / 2048, 1 - (Y + e + (1 - crop[3]) * H) / 2048
        for i in range(repeat):
            a, b = x - w / 2 + w * i / repeat, x - w / 2 + w * (i + 1) / repeat
            self.face(mat, [(a, y, z), (b, y, z), (b, y, z + h), (a, y, z + h)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], col)

    def flat(self, cell, w, d, x=0, y=0, z=0, turn=0):
        with self.at(x, y, z, turn, tilt=('X', -math.pi / 2)): self.card(cell, w, d, 0, 0, -d / 2)

    def loft(self, mat, rings, col=(1, 1, 1), n=8, caps=True):
        """A round body through rings: (x, y, z, width, depth) in the xy plane, or with a 6th value 'x' in the yz plane."""
        v = []
        for r in rings:
            x, y, z, a, b = r[:5]
            for i in range(n):
                q = 2 * math.pi * i / n; s, c = math.sin(q) * b / 2, math.cos(q) * a / 2
                v.append((x, y + c, z + s) if len(r) > 5 else (x + c, y + s, z))
        for k in range(len(rings) - 1):
            for i in range(n):
                j = (i + 1) % n; p = [v[k * n + i], v[k * n + j], v[k * n + n + j], v[k * n + n + i]]
                self.face(mat, p, [(i / n * 2, k), ((i + 1) / n * 2, k), ((i + 1) / n * 2, k + 1), (i / n * 2, k + 1)], col, smooth=True)
        if caps:
            self.face(mat, [v[i] for i in range(n)][::-1], [(0, 0)] * n, col)
            self.face(mat, [v[(len(rings) - 1) * n + i] for i in range(n)], [(0, 0)] * n, col)

    def tube(self, mat, r, h, x=0, y=0, z=0, col=(1, 1, 1), n=10, top=None):
        self.loft(mat, [(x, y, z, 2 * r, 2 * r), (x, y, z + h, 2 * (top or r), 2 * (top or r))], col, n)

    def bar(self, mat, a, b, r=.03, col=(1, 1, 1), n=5):
        a, b = Vector(a), Vector(b); q = Vector((0, 0, 1)).rotation_difference(b - a)
        self.stack.append(self.stack[-1] @ Matrix.Translation(a) @ q.to_matrix().to_4x4())
        self.tube(mat, r, (b - a).length, col=col, n=n); self.stack.pop()

    def ball(self, mat, x, y, z, w, d, h, col=(1, 1, 1), n=10, rows=6):
        self.loft(mat, [(x, y, z - math.cos(math.pi * i / rows) * h / 2, max(w * math.sin(math.pi * i / rows), .002), max(d * math.sin(math.pi * i / rows), .002))
                        for i in range(rows + 1)], col, n, False)


# ---------- parts of a house ----------
def sides(g, w, d):
    """The four walls of a house, as places where windows can hang: (name, wall width, placer)."""
    return [('front', w, lambda: g.at(0, 0)), ('right', d, lambda: g.at(w / 2, d / 2, turn=math.pi / 2)),
            ('left', d, lambda: g.at(-w / 2, d / 2, turn=-math.pi / 2)), ('back', w, lambda: g.at(0, d, turn=math.pi))]


def window(g, x, z, w=1.05, h=1.25, cell='win0', trim=WHITE, shade=True):
    g.card(cell, w, h, x, -.025, z, mat='window')
    for dx in (-w / 2 - .05, w / 2 + .05): g.box('plaster', .1, .1, h, x + dx, -.05, z, trim, 'bu')
    g.box('plaster', w + .3, .18, .08, x, -.09, z - .08, trim, 'b')
    if shade: g.box('concrete', w + .45, .46, .07, x, -.23, z + h + .08, trim, 'b')
    else: g.box('plaster', w + .2, .1, .1, x, -.05, z + h, trim, 'b')


def parapet(g, w, d, z, col, h=.55, cap=WHITE):
    for x, y, a, b in ((0, .08, w, .16), (0, d - .08, w, .16), (-w / 2 + .08, d / 2, .16, d - .32), (w / 2 - .08, d / 2, .16, d - .32)):
        g.box('plaster', a, b, h, x, y, z, col, 'u'); g.box('concrete', a + .08, b + .08, .07, x, y, z + h, cap, 'u')


def body(g, w, d, z, h, col, mat='plaster', bands=True, floors=1, band=WHITE):
    g.box(mat, w, d, h, 0, d / 2, z, col, 'tu'); g.box('concrete', w, d, .05, 0, d / 2, z + h - .05, CONCRETE, 'u')
    if bands:
        for f in range(floors + 1): g.box('concrete', w + .14, d + .14, .14, 0, d / 2, z + h * f / floors - .07, band)


def stains(g, rnd, w, top, n=3, size=1.6):
    for _ in range(n):
        q = rnd.uniform(.8, 1.7); x = rnd.uniform(-w / 2 + q / 2, w / 2 - q / 2); g.card('stain', q, rnd.uniform(.7, 1) * size, x, -.012, top - size)


def tank(g, x, y, z, col=DARK, base=.45, r=.5):
    g.box('brick', 1.15, 1.15, base, x, y, z, skip='u')
    g.loft('metal', [(x, y, z + base + a, 2 * r * b, 2 * r * b) for a, b in ((0, 1), (.28, 1), (.3, 1.05), (.36, 1.05), (.38, 1), (.66, 1), (.68, 1.05), (.74, 1.05), (.76, 1), (.98, .96), (1.12, .5), (1.13, .36), (1.22, .34))], col, 14)
    g.bar('metal', (x + r, y, z + base + .1), (x + r + .25, y, z + .02), .025, STEEL)


def rail(g, x, y, z, w, d, cell='rail0', h=.8):
    """Railing of a balcony: front and both sides. y = the wall, d = how far it sticks out."""
    n = max(1, round(w / 1.5)); g.card(cell, w, h, x, y - d, z, repeat=n)
    for s in (-1, 1):
        with g.at(x + s * w / 2, y - d / 2, z, math.pi / 2): g.card(cell, d, h, crop=(0, 0, min(1, d / 1.5), 1))
    g.box('metal', w + .05, .05, .05, x, y - d, z + h, STEEL if cell == 'rail0' else WHITE)


def cloth(g, rnd, x, y, z, w):
    g.bar('metal', (x - w / 2, y, z), (x + w / 2, y, z), .01, STEEL, 4); p = x - w / 2 + .1
    while p < x + w / 2 - .35:
        q = rnd.uniform(.25, .5); col = rgb(rnd.choice(['#d8c9a0', '#5c7f95', '#e9e4da', '#7a8f63', '#c79a4b', '#8a6a93', '#44586f'])); h = rnd.uniform(.4, .75)
        g.quad('cloth', (p, y - .02, z - h), (p + q, y + .03, z - h), (p + q, y, z), (p, y, z), col); p += q + rnd.uniform(.05, .3)


def balcony(g, rnd, x, z, w, d=.95, cell='rail0', door='door0', win='win0'):
    g.box('concrete', w, d, .13, x, -d / 2, z - .13, WHITE, 'b'); rail(g, x, 0, z, w - .06, d - .04, cell)
    g.card(door, .85, 1.8, x - w * .22, -.02, z); g.card(win, .95, 1.15, x + w * .22, -.02, z + .65, mat='window')
    if rnd.random() < .6: cloth(g, rnd, x, -d * .72, z + 1.55, w * .8)
    if rnd.random() < .6:
        for i in range(rnd.randint(1, 3)): plant(g, rnd, x - w / 2 + .25 + i * .36, -d + .18, z, .4)


def ac(g, x, z):
    g.box('metal', .8, .34, .55, x, -.24, z, rgb('#d8d5cb')); g.card('ac', .8, .55, x, -.416, z)
    for s in (-.3, .3): g.box('metal', .04, .42, .04, x + s, -.21, z - .04, DARK)
    g.bar('metal', (x + .36, -.05, z), (x + .36, -.05, z - 1.3), .018, WHITE, 4)


def pipe(g, x, top, y=-.07): g.tube('metal', .05, top, x, y, 0, rgb('#a9a59a'), 6)


def awning(g, x, z, w, d, a, b, drop=.42):
    n = max(4, round(w / .32)); s = w / n
    for i in range(n):
        p = x - w / 2 + i * s; col = a if i % 2 else b
        g.quad('cloth', (p, -d, z - drop), (p + s, -d, z - drop), (p + s, 0, z), (p, 0, z), col)
        g.quad('cloth', (p, -d, z - drop - .2), (p + s, -d, z - drop - .2), (p + s, -d, z - drop), (p, -d, z - drop), col)
    for q in (x - w / 2 + .05, x + w / 2 - .05): g.bar('metal', (q, -d + .03, z - drop), (q, 0, z - drop - .5), .018, STEEL, 4)


def shops(g, rnd, w, h, units, col, depth=1.1, out=0):
    """Ground floor with open and closed shops. units = [(picture, sign, extra)]; the floor above rests on top.
    out = how far the signs hang in front of the wall, so a balcony doesn't hide them."""
    n, s = len(units), w / len(units)
    g.box('concrete', w, .9, .16, 0, -.3, 0, CONCRETE, 'u')
    for i in range(n + 1): g.box('plaster', .3, depth, h, min(max(-w / 2 + i * s, -w / 2 + .15), w / 2 - .15), depth / 2, 0, col, 'u')
    for i, (cell, name, extra) in enumerate(units):
        x = -w / 2 + s * (i + .5); closed = cell.startswith('shutter'); y = .14 if closed else depth
        g.card(cell, s - .3, h - .78, x, y, .16)
        g.box('plaster', s - .2, .3, .68, x, .17, h - .66, col, 'u')
        if not closed:
            g.quad('concrete', (x - s / 2, 0, .16), (x + s / 2, 0, .16), (x + s / 2, depth, .16), (x - s / 2, depth, .16), CONCRETE)
            g.card('shutter0', s - .34, .24, x, .03, h - .9, crop=(0, .2, 1, .32)); counter(g, rnd, x, .42, .16, s * .62)
        if name:
            g.box('metal', s - .22, .12, .7, x, -.08 - out, h - .7, DARK); g.card('sign_' + name, s - .28, .64, x, -.145 - out, h - .67)
        if extra:
            with g.at(0, -out): awning(g, x, h - .74, s - .2, 1.0, rgb(extra[0]), rgb(extra[1]))


def counter(g, rnd, x, y, z, w):
    g.box('plain', w, .42, .62, x, y, z, rgb(rnd.choice(['#8a6844', '#cfc6b2', '#6d7f84'])), 'u'); p = x - w / 2 + .12
    while p < x + w / 2 - .1:
        q = rnd.uniform(.12, .22); g.box('plain', q * .9, .2, rnd.uniform(.12, .3), p, y, z + .62, rgb(rnd.choice(['#d9ae45', '#e7dfc8', '#5b87a0', '#6f9160', '#b97f3d', '#d8d3c6'])), 'u'); p += q + .04


def dish(g, x, y, z):
    g.bar('metal', (x, y, z), (x, y, z + .6), .025, STEEL)
    with g.at(x, y, z + .7, .5, tilt=('X', 1.0)): g.loft('metal', [(0, 0, 0, .12, .12), (0, 0, .05, .45, .45), (0, 0, .14, .72, .72)], rgb('#c9c7c0'), 12, False)


def roof(g, rnd, w, d, z, col, room=True, tanks=1, lines=True):
    """Things on a flat roof: stair room, water tanks, washing line, dish."""
    if room:
        x = w / 2 - 1.3
        with g.at(x, d - 2.5, z):
            g.box('plaster', 2.1, 2.1, 1.95, 0, 1.05, 0, col, 'u'); g.box('concrete', 2.5, 2.5, .1, 0, 1.05, 1.95, WHITE); g.card('door1', .75, 1.6, -.3, -.02, 0)
    spots = [(-w / 2 + 1.1, d - 1.1), (-w / 2 + 2.4, d - 1.1), (w / 2 - 1.3, d - 1.45)]
    for i in range(tanks):
        x, y = spots[i]; tank(g, x, y, z + (2.05 if i == 2 and room else 0), rgb(rnd.choice(['#2b2b2b', '#2b2b2b', '#d9d6cc', '#c8a94a', '#3b5d78'])))
    if lines: cloth(g, rnd, -w * .1, d * .45, z + 1.25, w * .5); [g.bar('metal', (-w * .1 + s * w * .25, d * .45, z), (-w * .1 + s * w * .25, d * .45, z + 1.3), .02, STEEL, 4) for s in (-1, 1)]
    dish(g, w / 2 - .7, .8, z)


def steps(g, x, y, z, n, w, rise=.17, run=.25, col=CONCRETE):
    for i in range(n): g.box('concrete', w, run, rise * (n - i), x, y - run * (i + .5), z, col, 'u')


def side_windows(g, rnd, w, d, floors, z0, trim, cells, skip=('front', 'back'), fh=F):
    for name, width, place in sides(g, w, d):
        if name in skip: continue
        with place():
            for f in range(floors):
                n = max(1, int(width / 2.7))
                for i in range(n):
                    x = -width / 2 + width * (i + .5) / n
                    if rnd.random() < .86: window(g, x, z0 + f * fh + .8, .95, 1.15, rnd.choice(cells), trim)
            if rnd.random() < .7: pipe(g, width / 2 - .5, z0 + floors * fh); ac(g, -width * .02 + .1, z0 + rnd.randrange(floors) * fh + 1.0)
            stains(g, rnd, width, z0 + floors * fh - .05, 3)


def back_side(g, rnd, w, d, floors, z0, cells=('win0', 'win2'), trim=WHITE, fh=F):
    """Windows, pipes and air conditioners for the back of a house, where it can be seen from another street."""
    with g.at(0, d, 0, math.pi):
        n = max(2, round(w / 2.8)); s = w / n
        for f in range(floors):
            z = z0 + f * fh
            for i in range(n):
                x = -w / 2 + s * (i + .5)
                if i == 1: window(g, x, z + 1.25, .6, .62, 'win2', trim)  # a bathroom
                else: window(g, x, z + .8, 1.05, 1.2, cells[(i + f) % len(cells)], trim)
        for x in (-w / 2 + s - .1, -w / 2 + 2 * s + .1): pipe(g, x, z0 + floors * fh - .1)
        for f in range(1, floors): g.bar('metal', (-w / 2 + s * 1.5, -.07, z0 + f * fh + .5), (-w / 2 + s - .1, -.07, z0 + f * fh + .35), .04, rgb('#a9a59a'), 6)
        ac(g, w / 2 - s * 1.02, z0 + fh + .95); ac(g, -w / 2 + .62, z0 + 2 * fh + .25)


def service(g, ends, place, n=3):
    """Wires from a pole to a holder on the wall of a house. place = matrix: on the wall, -y looks away from it."""
    g.stack.append(place); g.box('metal', .8, .06, .06, 0, -.24, 0, DARK)
    for x in (-.3, .3): g.box('metal', .05, .24, .05, x, -.12, 0, DARK)
    for x in (-.3, 0, .3)[:n]: g.tube('plain', .045, .12, x, -.24, .05, rgb('#c9bfae'), 7)
    g.stack.pop(); g.stack.append(Matrix())
    far_, near_ = [place @ Vector((x, -.24, .16)) for x in (-.3, 0, .3)], list(ends[:3])
    if (near_[0] - far_[0]).length + (near_[2] - far_[2]).length > (near_[0] - far_[2]).length + (near_[2] - far_[0]).length: far_.reverse()  # so they don't cross
    for p, q in list(zip(near_, far_))[:n]: wire(g, p, q, .05 * (p - q).length)
    g.stack.pop()


# ---------- ten kinds of buildings (front in the middle at 0, 0) ----------
def shop_house(g, rnd, w=8, d=7, floors=3, col='#d9b98a', units=None, cells=('win0', 'win4')):
    col = rgb(col); gh = 2.85; up = floors - 1
    shops(g, rnd, w, gh, units, col, out=.95); g.box('plaster', w, d - 1.1, gh, 0, 1.1 + (d - 1.1) / 2, 0, col, 'tuf')
    with g.at(z=gh):
        body(g, w, d, 0, up * F, col, floors=up); g.box('concrete', w + .1, 1.1, .16, 0, -.45, -.1, WHITE)
        for f in range(up):
            balcony(g, rnd, -w * .24, f * F + .06, w * .44, .95, 'rail1' if f % 2 else 'rail0', 'door0', cells[0]); window(g, w * .12, f * F + .8, 1.05, 1.25, cells[0]); window(g, w * .36, f * F + .8, 1.05, 1.25, cells[-1])
            if rnd.random() < .7: ac(g, w * .24, f * F + .35)
        stains(g, rnd, w, up * F, 4); side_windows(g, rnd, w, d, up, 0, WHITE, cells); parapet(g, w, d, up * F, col); roof(g, rnd, w, d, up * F, col, tanks=2)


def flats(g, rnd, w=10, d=8, floors=4, col='#e3d3b4', col2='#b98a63', cells=('win0', 'win2')):
    col, col2 = rgb(col), rgb(col2); h = floors * F; body(g, w, d, .3, h, col, floors=floors); g.box('concrete', w + .6, d + .6, .3, 0, d / 2, 0, CONCRETE, 'u')
    g.box('plaster', 1.9, .5, h + .9, 0, -.05, .3, col2, 'u'); g.card('door1', 1.1, 1.9, 0, -.32, .3); g.box('concrete', 2.3, 1.1, .1, 0, -.7, 2.35, WHITE); steps(g, 0, -.3, 0, 2, 1.8, .15, .3)
    for f in range(floors):
        z = .3 + f * F
        if f: g.card('win2', .9, 1.3, 0, -.315, z + .6, mat='window'); g.box('concrete', 1.2, .2, .07, 0, -.35, z + 1.95, WHITE)
        for s in (-1, 1):
            balcony(g, rnd, s * w * .31, z + .04, w * .32, 1.0, 'rail0' if (f + s) % 3 else 'rail1', 'door0', rnd.choice(cells))
            if rnd.random() < .45: ac(g, s * w * .135, z + .5)
    stains(g, rnd, w, .3 + h, 5); side_windows(g, rnd, w, d, floors, .3, WHITE, cells); parapet(g, w, d, .3 + h, col); roof(g, rnd, w, d, .3 + h, col, tanks=3)


def bungalow(g, rnd, w=7, d=7, col='#cfd6c4', **_):
    """Two floors, stairs outside, a porch and a low garden wall."""
    c = rgb(col); body(g, w, d, .3, 2 * F, c, floors=2); g.box('concrete', w + .5, d + .5, .3, 0, d / 2, 0, CONCRETE, 'u')
    g.card('door0', .95, 1.85, -w * .1, -.02, .3); window(g, -w * .36, 1.15, 1.1, 1.2, 'win1'); steps(g, -w * .1, 0, 0, 2, 1.5, .15, .3)
    g.box('concrete', w * .62, 1.7, .14, -w * .19, -.85, .3 + F - .1, WHITE)
    for x in (-w * .47, w * .09): g.box('plaster', .24, .24, F + .1, x, -1.5, 0, WHITE, 'tu')
    rail(g, -w * .19, 0, .3 + F + .04, w * .6, 1.66, 'rail1'); g.card('door1', .85, 1.8, -w * .3, -.02, .34 + F); window(g, -w * .05, .3 + F + .8, 1.1, 1.2, 'win0')
    n = 15; run = .27
    for i in range(n): g.box('concrete', run, 1, .3 + (F / n) * (i + 1) if i < 4 else .24, w * .5 + .8 - i * run, -.5, 0 if i < 4 else .3 + (F / n) * (i - .6), CONCRETE)
    for i in range(0, n, 2): x = w * .5 + .8 - i * run; z = .3 + F / n * (i + 1); g.box('metal', .04, .04, .8, x, -.98, z, DARK)
    g.bar('metal', (w * .5 + .8, -.98, 1.1), (w * .5 + .8 - (n - 1) * run, -.98, 1.1 + F), .03, DARK)
    stains(g, rnd, w, .3 + 2 * F, 4); side_windows(g, rnd, w, d, 2, .3, WHITE, ('win1', 'win0')); parapet(g, w, d, .3 + 2 * F, c); roof(g, rnd, w, d, .3 + 2 * F, c, tanks=1)


def brick_house(g, rnd, w=6.6, d=7, floors=3, units=None, **_):
    """Bare brick between concrete beams, with iron rods on the roof for a floor that may come later."""
    gh = 2.7
    if units: shops(g, rnd, w, gh, units, CONCRETE); g.box('brick', w, d - 1.1, gh, 0, 1.1 + (d - 1.1) / 2, 0, skip='tuf')
    else: g.box('brick', w, d, gh, 0, d / 2, 0, skip='tu'); g.card('door0', .95, 1.85, 0, -.02, 0); window(g, -w * .3, .9, cell='win3', trim=CONCRETE); window(g, w * .3, .9, cell='win3', trim=CONCRETE)
    with g.at(z=gh):
        up = floors - 1; body(g, w, d, 0, up * F, (1, 1, 1), 'brick', floors=up, band=CONCRETE)
        for x in (-w / 2 + .14, 0, w / 2 - .14):
            g.box('concrete', .3, .1, up * F, x, -.04, 0, CONCRETE, 'bu')
            for y in (.2, d - .2):
                g.box('concrete', .3, .3, .5, x, y, up * F, CONCRETE, 'u')
                for a in (-.09, .09):
                    for b in (-.09, .09): g.bar('metal', (x + a, y + b, up * F + .5), (x + a * 1.3, y + b, up * F + rnd.uniform(1.0, 1.35)), .014, rgb('#7a5136'), 4)
        for f in range(up):
            for x in (-w * .25, w * .25): window(g, x, f * F + .75, 1.1, 1.25, 'win3' if f else 'win1', CONCRETE)
        side_windows(g, rnd, w, d, up, 0, CONCRETE, ('win3', 'win1')); tank(g, w * .2, d - 1.5, up * F); cloth(g, rnd, 0, d * .4, up * F + 1.2, w * .6)


def office(g, rnd, w=9, d=8, floors=4, col='#c9c4b8', sign='electric', **_):
    c = rgb(col); h = floors * F + .4; body(g, w, d, 0, h, c, bands=False)
    for f in range(floors):
        z = f * F + (.25 if not f else .55); g.card('office', w * .7, F - .55, w * .09, -.03, z, mat='window', repeat=3); g.box('concrete', w * .7 + .3, .55, .16, w * .09, -.27, z + F - .55, WHITE, 'b')
    g.box('plaster', w * .2, .34, h + .7, -w * .385, -.1, 0, rgb('#7d8f93'), 'u'); g.card('sign_' + sign, w * .5, .8, w * .09, -.56, 2.1); g.box('metal', w * .5 + .06, .1, .86, w * .09, -.5, 2.07, DARK)
    for f in range(1, floors): ac(g, w * .47, f * F + .9)
    stains(g, rnd, w, h, 3); side_windows(g, rnd, w, d, floors, .2, WHITE, ('win2',)); parapet(g, w, d, h, c); roof(g, rnd, w, d, h, c, tanks=3, lines=False)
    for i in range(3): g.box('metal', 1.1, .7, .9, -w * .25 + i * 1.5, d * .4, h, rgb('#c9c7be'), 'u')


def narrow_house(g, rnd, w=5, d=7.5, floors=3, col='#7fa3a6', units=None, **_):
    """A slim painted house with a closed balcony in the middle."""
    c = rgb(col); gh = 2.8
    if units: shops(g, rnd, w, gh, units, c); g.box('plaster', w, d - 1.1, gh, 0, 1.1 + (d - 1.1) / 2, 0, c, 'tuf')
    else: g.box('plaster', w, d, gh, 0, d / 2, 0, c, 'tu'); g.card('door0', 1, 1.9, -w * .22, -.02, .1); window(g, w * .24, .95, 1.1, 1.2, 'win4'); steps(g, -w * .22, 0, 0, 1, 1.4, .12, .4)
    with g.at(z=gh):
        up = floors - 1; h = up * F; body(g, w, d, 0, h, c, floors=up)
        for f in range(up):
            z = f * F; g.box('plaster', 2.1, .8, F - .35, 0, -.4, z + .1, WHITE); g.card('win4', 1.7, 1.35, 0, -.815, z + .65, mat='window', repeat=2); g.card('rail1', 1.9, .5, 0, -.82, z + .12)
            g.box('concrete', 2.6, 1.15, .09, 0, -.55, z + F - .25, WHITE)
            for x in (-w * .36, w * .36): window(g, x, z + .8, .8, 1.25, 'win4')
        stains(g, rnd, w, h, 3); side_windows(g, rnd, w, d, up, 0, WHITE, ('win4',)); parapet(g, w, d, h, c, .7); roof(g, rnd, w, d, h, c, tanks=1)


def market(g, rnd, w=9.5, d=5, units=None, col='#d8cdb5', **_):
    """A row of low shops. Boxes, sacks and a tin sheet lie on the roof."""
    c = rgb(col); h = 2.9; shops(g, rnd, w, h, units, c); g.box('plaster', w, d - 1.1, h, 0, 1.1 + (d - 1.1) / 2, 0, c, 'uf'); g.box('concrete', w + .2, d + .3, .14, 0, d / 2 - .05, h, CONCRETE)
    parapet(g, w, d, h + .14, c, .35); z = h + .14
    for i in range(9): q = rnd.uniform(.3, .7); g.box('plain', q, q * .8, rnd.uniform(.25, .5), rnd.uniform(-w * .4, w * .4), rnd.uniform(1, d - 1), z, rgb(rnd.choice(['#a88458', '#8b6f4d', '#7b8a8e', '#c4b594'])), 'u')
    tank(g, w * .36, d - 1.1, z, rgb('#2b2b2b'), .3); side_windows(g, rnd, w, d, 1, 0, WHITE, ('win0',))


def corner_block(g, rnd, w=8, d=8, floors=3, col='#e0c7a0', units=None, **_):
    """A block with a round balcony on its corner."""
    c = rgb(col); gh = 2.85; shops(g, rnd, w, gh, units, c); g.box('plaster', w, d - 1.1, gh, 0, 1.1 + (d - 1.1) / 2, 0, c, 'tuf')
    with g.at(z=gh):
        up = floors - 1; h = up * F; body(g, w, d, 0, h, c, floors=up)
        for f in range(up + 1):
            z = f * F
            g.loft('concrete', [(-w / 2 + .3, .3, z - .16, 3.4, 3.4), (-w / 2 + .3, .3, z, 3.4, 3.4)], WHITE, 24)
            if f < up:
                for i in range(18):
                    a, b = math.radians(60 + i * 15), math.radians(75 + i * 15); cx, cy = -w / 2 + .3, .3
                    p, q = (cx + 1.64 * math.cos(a), cy + 1.64 * math.sin(a)), (cx + 1.64 * math.cos(b), cy + 1.64 * math.sin(b))
                    X, Y, W, H = SHEET['rail0']; u0, u1, v0, v1 = X / 2048, (X + W * .3) / 2048, 1 - (Y + H) / 2048, 1 - Y / 2048
                    g.face('sheet', [(*p, z), (*q, z), (*q, z + .8), (*p, z + .8)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
                g.card('door1', .9, 1.8, -w * .36, -.02, z)
                for x in (-w * .08, w * .14, w * .36): window(g, x, z + .8, 1.05, 1.25, 'win0')
        stains(g, rnd, w, h, 4); side_windows(g, rnd, w, d, up, 0, WHITE, ('win0', 'win1')); parapet(g, w, d, h, c); roof(g, rnd, w, d, h, c, tanks=2)


def workshop(g, rnd, w=9, d=8, **_):
    """A repair shop under a tin roof."""
    c = rgb('#b9b3a2'); h = 3.1; g.box('brick', w, d, h, 0, d / 2, 0, skip='tu')
    for x, cell in ((-w * .27, 'shutter2'), (w * .2, 'shutter0')): g.card(cell, 3.2, 2.5, x, -.03, 0); g.box('concrete', 3.6, .2, .25, x, -.06, 2.5, CONCRETE)
    g.card('sign_hardware', 3.6, .75, w * .2, -.2, 2.75); n = 44
    for s in (0, 1):
        for i in range(n):
            a, b = -w / 2 - .3 + (w + .6) * i / n, -w / 2 - .3 + (w + .6) * (i + 1) / n; u, v = .04 * (i % 2), .04 * ((i + 1) % 2); y0, y1 = (-.7, d / 2) if not s else (d / 2, d + .4); z0, z1 = (h + .1, h + 1.5) if not s else (h + 1.5, h + .1)
            g.quad('tin', (a, y0, z0 + u), (b, y0, z0 + v), (b, y1, z1 + v), (a, y1, z1 + u), rgb(rnd.choice(['#a7a9a6', '#a7a9a6', '#98897a', '#b4b6b3'])))
    for x in (-w / 2, w / 2): g.face('brick', [(x, 0, h), (x, d, h), (x, d / 2, h + 1.4)], [(0, 0), (4, 0), (2, .8)])


def skeleton(g, rnd, w=9, d=8, floors=4, **_):
    """A house that is still being built: slabs, columns and some first walls."""
    for f in range(floors + 1):
        z = f * F; g.box('concrete', w, d, .2, 0, d / 2, z, CONCRETE)
        for x in (-w / 2 + .3, 0, w / 2 - .3):
            for y in (.3, d / 2, d - .3):
                if f < floors: g.box('concrete', .34, .34, F, x, y, z, CONCRETE, 'tu')
                else: [g.bar('metal', (x + a, y, z + .2), (x + a, y, z + rnd.uniform(.9, 1.3)), .015, rgb('#7a5136'), 4) for a in (-.1, .1)]
        if f < 2: g.box('brick', w - .7, .2, F - .2 if f == 0 else 1.3, 0, .5, z + .2); g.box('brick', .2, d - .8, F - .2, w / 2 - .3, d / 2, z + .2)
        if f < floors: g.box('brick', w - .7, .2, F - .2, 0, d - .4, z + .2)
    for i in range(9): x = -w / 2 + i * w / 8; g.bar('bark', (x, -.7, 0), (x + .05, -.7, floors * F * .75), .045, rgb('#b08d5b'))
    for i in range(6): g.bar('bark', (-w / 2 - .3, -.72, 1.3 + i * 1.3), (w / 2 + .3, -.72, 1.35 + i * 1.3), .04, rgb('#b08d5b'))


# ---------- plants ----------
def leaves(g, rnd, centre, size, count, card, cell, tint):
    X, Y, W, H = SHEET[cell]; u0, u1, v0, v1 = X / 2048, (X + W) / 2048, 1 - (Y + H) / 2048, 1 - Y / 2048; c = Vector(centre)
    for _ in range(count):
        q = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); p = c + Vector((q.x * size[0], q.y * size[1], q.z * size[2])) * rnd.uniform(.55, 1) ** .6
        n = (q + Vector((rnd.uniform(-.7, .7), rnd.uniform(-.7, .7), rnd.uniform(-.3, .8)))).normalized(); a = n.orthogonal().normalized(); a.rotate(Matrix.Rotation(rnd.uniform(0, 6.3), 3, n)); b = n.cross(a); s = card * rnd.uniform(.7, 1.2) / 2
        k = rnd.uniform(.75, 1.15) * (.78 + .22 * (q.z + 1) / 2 * 2); out = (q + Vector((0, 0, .25))).normalized()
        g.face('leaf', [p - a * s - b * s, p + a * s - b * s, p + a * s + b * s, p - a * s + b * s], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], tuple(t * k for t in tint), [out] * 4)


def tree(g, rnd, h=5, spread=2.1, cell='leaf0', tint=(.9, .95, .8), full=1):
    fork = h * .42; lean = rnd.uniform(-.15, .15); bark = rgb('#a08a70')
    g.loft('bark', [(0, 0, -.05, .46, .46), (0, 0, .25, .32, .32), (lean * .5, 0, fork * .6, .25, .25), (lean, 0, fork, .24, .24)], bark, 8)
    n = rnd.randint(5, 7)
    for i in range(n + 2):
        a = i / n * 6.283 + rnd.uniform(-.3, .3); r = spread * (rnd.uniform(.45, .72) if i < n else .12); z = h * (rnd.uniform(.58, .76) if i < n else rnd.uniform(.82, .9)); end = Vector((lean + r * math.cos(a), r * math.sin(a), z))
        g.bar('bark', (lean, 0, fork - .05), end, .065, bark); q = spread * rnd.uniform(.44, .58)
        leaves(g, rnd, end + Vector((0, 0, .1)), (q, q, q * .74), int(30 * full), spread * .5, cell, tint)


def plant(g, rnd, x, y, z, s=.5):
    g.tube('plain', .16 * s / .5, .22 * s / .5, x, y, z, rgb('#a5673f'), 8, .2 * s / .5); leaves(g, rnd, (x, y, z + .45 * s / .5), (.18, .18, .2), 7, .55 * s / .5, 'leaf1', (.9, 1, .7))


def tuft(g, rnd, x, y, z=0, s=.5):
    for i in range(2):
        with g.at(x, y, z, rnd.uniform(0, 3.1)): g.card('grass', s * 1.7, s * .8, mat='leaf', col=(1.5, 1.35, 1.0))


# ---------- people (modelled 1.7 m high, then made smaller) ----------
SKIN = ['#8a5a3c', '#7a4c31', '#a06f4b', '#6b432c']


def person(g, rnd, x, y, turn=0, kind='man', walk=.0, top=None, low=None, z=0, sit=False):
    skin = rgb(rnd.choice(SKIN)); hair = rgb('#16110e'); top = rgb(top or rnd.choice(['#e8e2d3', '#5d7f99', '#c9a24a', '#6d8b62', '#8796a0', '#3d4f66', '#b9926a'])); low = rgb(low or rnd.choice(['#2f3640', '#57534b', '#3c4a5e', '#c9c0ab']))
    with g.at(x, y, z, turn, .8 * rnd.uniform(.95, 1.04)):  # looks towards -y
        if kind == 'saree':
            g.loft('cloth', [(0, 0, .03, .5, .46 + walk * .3), (0, 0, .5, .42, .38), (0, 0, .92, .38, .29), (0, 0, 1.05, .31, .22)], low, 12); g.loft('cloth', [(0, 0, 1.02, .31, .22), (0, 0, 1.22, .36, .24), (0, 0, 1.38, .38, .2), (0, 0, 1.45, .16, .14)], top, 10)
            g.loft('cloth', [(-.08, .1, .55, .3, .06), (-.02, .13, 1.0, .26, .07), (.1, .1, 1.42, .2, .09), (.13, -.06, 1.3, .18, .1), (-.02, -.13, 1.05, .22, .05)], low, 8)
        else:
            long = kind == 'kurta'; hip = .5 if sit else .86
            for s in (-1, 1):
                f = s * walk
                if sit: g.loft('cloth', [(s * .1, -.36, .06, .11, .13), (s * .1, -.36, .46, .15, .16), (s * .1, 0, .52, .18, .18)], low, 8)
                else: g.loft('cloth', [(s * .1, -.3 * f + (.05 if f < 0 else 0), .07, .13, .15), (s * .1, -.13 * f, .47, .15, .17), (s * .085, 0, .9, .19, .21)], low, 8)
                g.loft('plain', [(s * .1, -.3 * f - .04 - (.36 if sit else 0), 0, .1, .26), (s * .1, -.3 * f - .02 - (.36 if sit else 0), .08, .09, .18)], rgb('#2a211b'), 8)
            b = hip - .5
            g.loft('cloth', [(0, 0, .58 + b - .2, .44, .34)] * long + [(0, 0, .5 + b, .36, .24), (0, 0, .72 + b, .34, .22), (0, 0, .95 + b, .42, .24), (0, 0, 1.07 + b, .42, .2), (0, 0, 1.13 + b, .16, .14)], top, 12)
        lift = -.36 if sit else 0
        for s in (-1, 1):
            f = -s * walk; e = rnd.uniform(-.06, .14); g.loft('cloth', [(s * .2, 0, 1.4 + lift, .13, .13), (s * .25, .03, 1.15 + lift, .11, .12)], top, 7); g.loft('plain', [(s * .25, .03, 1.17 + lift, .08, .08), (s * .25, -.12 - .2 * f - e, .93 + lift, .065, .065), (s * .245, -.16 - .22 * f - e, .85 + lift, .05, .08)], skin, 7)
        g.loft('plain', [(0, 0, 1.4 + lift, .12, .12), (0, -.01, 1.53 + lift, .11, .11)], skin, 8); g.ball('plain', 0, -.02, 1.62 + lift, .18, .21, .25, skin); g.ball('plain', 0, .02, 1.66 + lift, .2, .215, .22, hair)
        if kind == 'saree': g.ball('plain', 0, .13, 1.58 + lift, .12, .11, .12, hair)


# ---------- things on the street ----------
def wheel(g, x, y, r=.24, w=.1, z=None):
    with g.at(x, y, z or r, tilt=('X', math.pi / 2)):
        g.loft('plain', [(0, 0, -w / 2, r * 1.7, r * 1.7), (0, 0, -w * .4, r * 2, r * 2), (0, 0, w * .4, r * 2, r * 2), (0, 0, w / 2, r * 1.7, r * 1.7)], rgb('#1b1b1c'), 18); g.tube('metal', r * .58, w * 1.08, 0, 0, -w * .54, rgb('#9b9c9c'), 12)


def scooter(g, x, y, turn=0, col='#4f7a8c'):
    c = rgb(col)
    with g.at(x, y, 0, turn, .82):  # drives towards +x
        wheel(g, -.62, 0); wheel(g, .62, 0); L = 'x'
        g.loft('paint', [(-.98, 0, .66, .1, .08, L), (-.9, 0, .62, .24, .26, L), (-.6, 0, .58, .36, .42, L), (-.3, 0, .52, .36, .42, L), (-.12, 0, .44, .28, .3, L)], c, 12)
        g.loft('plain', [(-.88, 0, .84, .1, .06, L), (-.7, 0, .83, .27, .11, L), (-.3, 0, .81, .29, .12, L), (-.06, 0, .78, .16, .07, L)], rgb('#24211f'), 12); g.box('paint', .55, .32, .07, .1, 0, .27, c)
        with g.at(.42, 0, .22, tilt=('Y', -.32)): g.loft('paint', [(0, 0, 0, .1, .3), (0, 0, .3, .12, .46), (0, 0, .62, .11, .34), (0, 0, .76, .14, .26)], c, 12)
        g.loft('paint', [(.38, 0, .42, .15, .05, L), (.62, 0, .53, .17, .06, L), (.84, 0, .44, .13, .05, L)], c, 8); g.bar('metal', (.3, 0, .95), (.64, 0, .24), .035, STEEL)
        g.loft('paint', [(.12, 0, 1.0, .12, .12, L), (.22, 0, 1.02, .24, .2, L), (.31, 0, .99, .17, .15, L)], c, 10); g.ball('light', .31, 0, .99, .05, .13, .12)
        g.bar('plain', (.16, -.34, 1.06), (.16, .34, 1.06), .025, DARK)
        for s in (-1, 1): g.bar('metal', (.18, s * .25, 1.06), (.16, s * .32, 1.24), .01, DARK); g.ball('plain', .16, s * .33, 1.27, .03, .13, .1, DARK)
        g.ball('tail', -.98, 0, .68, .05, .15, .08); g.box('plain', .02, .2, .13, -.98, 0, .44, WHITE); g.bar('metal', (-.05, -.1, .25), (-.1, -.28, 0), .015, DARK)


def rickshaw(g, x, y, turn=0):
    green, yellow = rgb('#2f6d4b'), rgb('#e0ae34')
    with g.at(x, y, 0, turn, .8):  # drives towards +x
        wheel(g, -.85, -.56, .24, .12); wheel(g, -.85, .56, .24, .12); wheel(g, 1.02, 0, .24, .12); L = 'x'
        side = [(-1.3, .32), (.55, .28), (.55, .5), (.1, .52), (-.02, .88), (-1.34, .92)]
        for s in (-1, 1):
            p = [(a, s * .62, b) for a, b in side]; g.face('paint', p if s < 0 else p[::-1], [(0, 0)] * 6, green)
            for a, b in (((-1.25, s * .6, .9), (-1.18, s * .56, 1.7)), ((-.05, s * .61, .88), (-.02, s * .58, 1.72)), ((.98, s * .5, .95), (.62, s * .56, 1.7))): g.bar('plain', a, b, .03, DARK)
        for a, b in ((side[0], side[1]), (side[5], side[0]), (side[1], side[2]), (side[2], side[3]), (side[3], side[4])): g.quad('paint', (a[0], -.62, a[1]), (a[0], .62, a[1]), (b[0], .62, b[1]), (b[0], -.62, b[1]), green)
        g.loft('paint', [(.5, 0, .55, 1.2, .5, L), (.85, 0, .62, 1.05, .66, L), (1.1, 0, .66, .72, .6, L), (1.24, 0, .68, .4, .36, L)], green, 14); g.loft('paint', [(.78, 0, .42, .3, .07, L), (1.02, 0, .52, .32, .07, L), (1.3, 0, .4, .24, .06, L)], green, 8)
        g.loft('cloth', [(-1.36, 0, 1.3, 1.1, .8, L), (-1.24, 0, 1.56, 1.26, .46, L), (-.9, 0, 1.68, 1.28, .3, L), (.2, 0, 1.7, 1.26, .26, L), (.68, 0, 1.66, 1.14, .16, L)], yellow, 14); g.quad('cloth', (-1.34, .6, .9), (-1.34, -.6, .9), (-1.3, -.56, 1.5), (-1.3, .56, 1.5), yellow)
        g.face('glass', [(1.0, -.48, .95), (1.0, .48, .95), (.66, .5, 1.6), (.66, -.5, 1.6)], [(0, 0)] * 4); g.ball('light', 1.27, 0, .76, .08, .2, .2)
        g.box('plain', .4, 1.1, .16, -.95, 0, .72, rgb('#39302a')); g.box('plain', .1, 1.1, .5, -1.18, 0, .8, rgb('#39302a')); g.box('plain', .32, .6, .14, .2, 0, .66, rgb('#39302a'))


def lamp(g, x, y, turn=0):
    with g.at(x, y, 0, turn):
        g.box('concrete', .34, .34, .25, col=CONCRETE, skip='u'); g.tube('metal', .07, 4.6, col=rgb('#8b8d8c'), top=.045, n=8); g.bar('metal', (0, 0, 4.55), (0, -1.1, 4.95), .03, rgb('#8b8d8c')); g.box('metal', .22, .55, .08, 0, -1.3, 4.9, rgb('#6f7171')); g.box('light', .16, .42, .02, 0, -1.3, 4.885)


def pole(g, x, y, turn=0, trafo=False):
    """An electric pole. Returns the points where the wires start."""
    with g.at(x, y, 0, turn):
        g.box('concrete', .22, .18, 6.6, col=CONCRETE, skip='u'); m = g.stack[-1]
        for z in (6.2, 5.7): g.box('metal', 1.5, .08, .08, 0, -.12, z, DARK); [g.tube('plain', .045, .14, a, -.12, z + .08, rgb('#c9bfae'), 7) for a in (-.65, 0, .65)]
        g.box('metal', .34, .2, .5, 0, -.2, 1.5, rgb('#7c8688'))
        if trafo:
            g.box('metal', 1.6, .1, .1, 0, -.2, 3.0, DARK); g.box('metal', .8, .55, .9, 0, -.5, 3.1, rgb('#7d8785'))
            for i in range(6): g.box('metal', .04, .7, .7, -.32 + i * .128, -.5, 3.2, rgb('#6b7573'))
        return [m @ Vector((a, -.12, z + .22)) for z in (6.2, 5.7) for a in (-.65, 0, .65)]


def wire(g, a, b, sag=.5, r=.013):
    pts = [a.lerp(b, t / 9) - Vector((0, 0, sag * 4 * (t / 9) * (1 - t / 9))) for t in range(10)]
    for p, q in zip(pts, pts[1:]): g.bar('wire', p, q, r, DARK, 3)


def tea_stall(g, rnd, x, y, turn=0):
    with g.at(x, y, 0, turn):
        wood = rgb('#8d6b48')
        g.box('plain', 2.3, .85, .78, 0, .5, .12, rgb('#4d7f86'), 'u'); g.box('plain', 2.45, 1.0, .07, 0, .5, .9, wood); g.card('poster', .5, .62, -.7, .07, .2); g.box('plain', 2.2, .06, 1.1, 0, 1.45, .95, rgb('#6f5b43')); g.card('shop3', 2.1, .95, 0, 1.41, .98, crop=(0, .2, 1, .88))
        for a in (-1.2, 1.2):
            for b in (.0, 1.5): g.bar('bark', (a, b, 0), (a, b, 2.3 if b < 1 else 2.0), .045, wood)
        n = 26
        for i in range(n): p, q = -1.5 + 3 * i / n, -1.5 + 3 * (i + 1) / n; u, v = .035 * (i % 2), .035 * ((i + 1) % 2); g.quad('tin', (p, -.55, 2.35 + u), (q, -.55, 2.35 + v), (q, 1.75, 2.0 + v), (p, 1.75, 2.0 + u), rgb('#9fa3a1' if i % 7 else '#8f7b66'))
        g.card('sign_chai', 1.9, .5, 0, -.58, 2.32); g.box('plain', 1.96, .04, .54, 0, -.55, 2.3, DARK)
        g.tube('metal', .2, .16, -.6, .4, .97, rgb('#3a3a3a'), 12); g.loft('metal', [(-.6, .4, 1.13, .3, .3), (-.6, .4, 1.28, .36, .36), (-.6, .4, 1.38, .22, .22)], rgb('#b9babb'), 12)
        for i in range(6): g.tube('glassy', .035, .1, .0 + i * .11, .25, .97, rgb('#c98b4a'), 7)
        for i in range(4): g.tube('plain', .1, .28, .25 + i * .24, .65, .97, rgb(['#d8b15a', '#c9c4b6', '#b98955', '#d8b15a'][i]), 9)
        for a, t in ((-2.1, .25), (1.95, -.15)):
            with g.at(a, -.9, 0, t): g.box('plain', 1.35, .32, .06, 0, 0, .36, wood); [g.box('plain', .06, .26, .36, s, 0, 0, wood) for s in (-.55, .55)]
        person(g, rnd, -.1, 1.08, 0, 'man', top='#d8d2c2'); person(g, rnd, -2.2, -.72, .15, 'kurta', sit=True, top='#e9e4d6', low='#d9d2c0'); person(g, rnd, 1.9, -.72, -.3, 'man', sit=True, top='#56788f'); person(g, rnd, .75, -.75, 2.7, 'man', .12, '#c79c48')


def cart(g, rnd, x, y, turn=0):
    """A hand cart full of fruit and vegetables."""
    with g.at(x, y, 0, turn):
        wood = rgb('#7f9a93'); g.box('plain', 1.9, 1.05, .09, 0, 0, .68, wood)
        for s in (-1, 1): g.box('plain', 1.9, .05, .16, 0, s * .52, .74, wood); wheel(g, -.55, s * .46, .32, .05); wheel(g, .55, s * .46, .32, .05)
        for i, c in enumerate(['#d98f2e', '#6f9a45', '#e0c04e', '#8fae58', '#7d5a86', '#d98f2e']):
            a, b = -.62 + (i % 3) * .62, -.24 + (i // 3) * .48
            for _ in range(16): g.ball('plain', a + rnd.uniform(-.24, .24), b + rnd.uniform(-.17, .17), .82 + rnd.uniform(0, .14), .13, .13, .12, rgb(c), 6, 4)
        g.bar('metal', (-.85, .45, .7), (-.85, .45, 2.0), .02, STEEL); g.bar('metal', (.85, .45, .7), (.85, .45, 2.0), .02, STEEL); awning_col = [rgb('#3f7f86'), rgb('#ead9ae')]
        for i in range(6): p = -1.05 + i * .35; g.quad('cloth', (p, -.7, 1.85), (p + .35, -.7, 1.85), (p + .35, .7, 2.05), (p, .7, 2.05), awning_col[i % 2])
