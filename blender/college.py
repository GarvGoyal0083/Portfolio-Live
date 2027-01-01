"""The campus, the canteen and the hostel. Same local directions as in kit.py: the road is at -y, the stop begins at y = 4.
Red is only used for what belongs to the stops: the flag, the awning, the big glass and the window of the escape."""
from kit import *

TEAL, CREAM, OCHRE, WOOD, KHAKI = rgb('#3f6f6b'), rgb('#ecdfc0'), rgb('#b98a4e'), rgb('#8d6b48'), '#9a875c'
BAGS = ['#3c5876', '#5b6f4a', '#c29a44', '#4a4550', '#77618a', '#3f7772']


# ---------- small things ----------
def student(g, rnd, x, y, turn=0, walk=0., girl=False, bag=True, sit=False, z=0, **k):
    """A person with a bag on the back. Girls wear a long kurta and have long hair."""
    person(g, rnd, x, y, turn, 'kurta' if girl else 'man', walk, k.get('top') or (rnd.choice(['#7f5f93', '#d6b25a', '#4f8a86', '#e6dcc8', '#6f8fae', '#a9bf8a']) if girl else None), k.get('low'), z, sit)
    drop = -.36 if sit else 0
    with g.at(x, y, z, turn, .8):
        if bag: g.ball('cloth', 0, .2, 1.17 + drop, .32, .24, .46, rgb(rnd.choice(BAGS)), 8, 5)
        if girl: g.loft('plain', [(0, .08, 1.2 + drop, .1, .05), (0, .1, 1.45 + drop, .19, .1), (0, .07, 1.68 + drop, .2, .14)], rgb('#16110e'), 8)


def around(x, y, r, a):
    """A place on a circle, and the turn that looks at its middle."""
    return x + r * math.cos(a), y + r * math.sin(a), math.atan2(-math.cos(a), math.sin(a))


def bicycle(g, x, y, turn=0, col='#2f4a5e', lean=.12):
    c = rgb(col)
    with g.at(x, y, 0, turn, .82, tilt=('X', lean)):  # drives towards +x
        for a in (-.52, .52): g.card('spokes', .7, .7, a, 0, 0); g.bar('metal', (a, -.07, .35), (a, .07, .35), .03, DARK, 5)
        saddle, neck, feet = (-.2, 0, .86), (.34, 0, .86), (-.06, 0, .33)
        for a, b in ((saddle, feet), (neck, feet), ((-.18, 0, .8), (.33, 0, .8)), ((-.52, 0, .35), feet), ((-.52, 0, .35), (-.18, 0, .78)), ((.52, 0, .35), (.32, 0, .98))): g.bar('paint', a, b, .022, c, 5)
        g.bar('metal', (.28, -.27, 1.02), (.28, .27, 1.02), .016, STEEL, 5); g.loft('plain', [(-.36, 0, .9, .18, .06, 'x'), (-.05, 0, .91, .07, .05, 'x')], DARK, 6); g.box('metal', .36, .13, .02, -.56, 0, .74, DARK)


def bench(g, x, y, turn=0, back=True):
    with g.at(x, y, 0, turn):
        g.box('concrete', 1.6, .46, .08, 0, 0, .34, rgb('#cfc3ae'))
        for s in (-.55, .55): g.box('concrete', .14, .4, .34, s, 0, 0, CONCRETE, 'tu')
        if back: g.box('concrete', 1.6, .08, .36, 0, .24, .46, rgb('#cfc3ae'))


def hedge(g, rnd, x0, x1, y0, y1, h=.42):
    x, y, w, d = (x0 + x1) / 2, (y0 + y1) / 2, max(abs(x1 - x0), .4), max(abs(y1 - y0), .4)
    g.box('plain', w - .1, d - .1, h - .08, x, y, 0, rgb('#4c5c2c'), 'u')
    for i in range(int(max(w, d) * 5)): leaves(g, rnd, (rnd.uniform(x - w / 2, x + w / 2), rnd.uniform(y - d / 2, y + d / 2), h * .66), (.16, .16, .14), 2, .55, 'leaf1', (.78, .95, .6))


def railing_wall(g, x0, x1, y, h=.7, top=.6, col=CREAM, band=OCHRE):
    """A low wall with pillars and an iron railing, so the yard behind it can be seen."""
    n = max(1, round((x1 - x0) / 2.6)); s = (x1 - x0) / n; mid = (x0 + x1) / 2
    g.box('plaster', x1 - x0, .18, h, mid, y, 0, col, 'u'); g.box('concrete', x1 - x0 + .06, .28, .07, mid, y, h, WHITE); g.box('plaster', x1 - x0, .2, .2, mid, y, 0, band, 'tu'); g.card('rail0', x1 - x0, top, mid, y, h + .05, repeat=max(1, round((x1 - x0) / 1.5)))
    for i in range(n + 1): g.box('plaster', .32, .32, h + top + .05, x0 + i * s, y, 0, col, 'u'); g.box('concrete', .42, .42, .08, x0 + i * s, y, h + top + .05, WHITE)


def gallery(g, rnd, w, d, floors, fh, col, band, bays, depth=1.35, skip=(), cells=('win0', 'win3'), door='door0', busy=.3):
    """Rooms behind an open corridor with arches on every floor. skip = bays (from the left) that something else covers."""
    h = floors * fh; s = w / bays; g.box('plaster', w, d - depth, h, 0, depth + (d - depth) / 2, 0, col, 'tu'); g.box('concrete', w, d, .05, 0, d / 2, h - .05, CONCRETE, 'u')
    for f in range(floors):
        z = f * fh; g.box('concrete', w + .1, depth + .1, .16, 0, depth / 2 - .05, z - (.1 if f else -.02), rgb('#cdbfa6')); g.box('plaster', w + .12, .1, .22, 0, -.05, z + fh - .2, band)
        for i in range(bays):
            if i in skip: continue
            x = -w / 2 + s * (i + .5); r = s / 2 - .17; up = z + fh - .2; spring = up - .18 - r * .62
            with g.at(y=depth):
                if (i + f) % 2: g.card(door, .9, 1.85, x, -.02, z + .08)
                else: g.card(rnd.choice(cells), 1.0, 1.15, x, -.02, z + .78, mat='window')
            for k in range(8):  # the wall above the arch
                a, b = math.pi * (1 - k / 8), math.pi * (1 - (k + 1) / 8); p, q = (x + r * math.cos(a), spring + r * .62 * math.sin(a)), (x + r * math.cos(b), spring + r * .62 * math.sin(b))
                g.quad('plaster', (p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], 0, up), (p[0], 0, up), col); g.quad('plaster', (p[0], .22, p[1]), (q[0], .22, q[1]), (q[0], 0, q[1]), (p[0], 0, p[1]), WHITE)
            if f: g.card('rail1', s - .3, .72, x, .1, z + .08, repeat=max(1, round(s / 1.6)))
            if rnd.random() < busy: student(g, rnd, x + rnd.uniform(-.5, .5), depth * .5, rnd.uniform(-.7, .7), girl=rnd.random() < .5, bag=rnd.random() < .5, z=z + .08)
        for i in range(bays + 1): x = min(max(-w / 2 + s * i, -w / 2 + .17), w / 2 - .17); g.box('plaster', .34, .34, fh - .2, x, .15, z, col, 'tu'); g.box('concrete', .44, .44, .1, x, .15, z + fh - .2 - .18 - (s / 2 - .17) * .62 - .05, WHITE)
    stains(g, rnd, w, h - .22, max(2, bays // 2), .5)


# ---------- About: the college ----------
def college(g, rnd):
    """Main building with columns, two wings around a green courtyard, and a gate. The flag itself is added by the website."""
    fh = 2.5; stone = rgb('#e4cfa2')
    with g.at(0, 22.6):  # main building
        gallery(g, rnd, 20, 6.4, 3, fh, CREAM, OCHRE, 10, skip=(3, 4, 5, 6), busy=.35); h = 3 * fh; parapet(g, 20, 6.4, h, CREAM, .6, OCHRE); g.box('plaster', 7.8, 2.2, h, 0, 1.2, 0, stone, 'tu')
        with g.at(0, .1):
            for x in (-2.55, 0, 2.55): window(g, x, 2 * fh + .6, 1.3, 1.4, 'win2', WHITE)
            for x in (-2.55, 2.55): window(g, x, .9, 1.2, 1.5, 'win3', WHITE)
            g.card('door0', 1.7, 2.3, 0, -.03, .5)
        # the porch: six columns on a stair
        for i in range(4): g.box('concrete', 9.6 - i * .5, 3.9 - i * .4, .14, 0, -1.5 + i * .18, i * .14, rgb('#d9ccb2'), 'u')
        for x in (-3.3, -2.0, -.7, .7, 2.0, 3.3): g.tube('plaster', .24, 3.7, x, -2.5, .62, WHITE, 14, .2); g.box('concrete', .62, .62, .12, x, -2.5, .56, WHITE, 'u'); g.box('concrete', .6, .6, .14, x, -2.5, 4.3, WHITE)
        g.box('plaster', 7.9, 3.0, .75, 0, -1.4, 4.44, stone); g.box('concrete', 8.3, 3.4, .14, 0, -1.4, 5.19, WHITE); g.card('sign_main', 4.0, .68, 0, -2.915, 4.48)
        g.card('rail1', 7.8, .6, 0, -2.95, 5.33, repeat=5)
        for x in (-3.9, 3.9):
            with g.at(x, -1.4, 5.33, math.pi / 2): g.card('rail1', 3.0, .6, repeat=2)
        with g.at(0, 1.2, h):  # the tower with the clock. The pole of the flag stands on it
            g.box('plaster', 4.6, 3.8, 2.7, 0, 1.9, 0, stone, 'u'); g.box('concrete', 5.1, 4.3, .2, 0, 1.9, 2.7, WHITE); g.box('plaster', 4.7, 3.9, .18, 0, 1.9, .55, OCHRE); g.card('clock', 1.5, 1.5, 0, -.03, .95)
            for s in (-1, 1): g.card('jali', .75, 1.5, s * 1.55, -.03, .95)
            with g.at(-2.3, 1.9, 0, -math.pi / 2): g.card('jali', 1.2, 1.5, 0, -.03, .95, repeat=1)
            g.tube('concrete', .4, .25, 0, 2.2, 2.9, CONCRETE, 10); g.tube('plain', .07, 3.5, 0, 2.2, 2.9, STEEL); g.ball('light', 0, 2.2, 6.45, .2, .2, .2)
        for x, c in ((-8, '#2b2b2b'), (-6.7, '#2b2b2b'), (7.6, '#d9d6cc')): tank(g, x, 4.6, h, rgb(c))
        with g.at(0, 6.4, 0, math.pi): [window(g, x, f * fh + .8, 1.1, 1.3, 'win2') for x in range(-8, 9, 4) for f in range(3)]
        for s, t in ((-1, -math.pi / 2), (1, math.pi / 2)):
            with g.at(s * 10, 3.9, 0, t): [window(g, 0, f * fh + .8, 1.1, 1.3, 'win3') for f in range(3)]; stains(g, rnd, 4, h, 3)
    for s in (-1, 1):  # the wings: their corridors look into the courtyard
        with g.at(s * 10.1, 18.2, 0, -s * math.pi / 2):
            gallery(g, rnd, 12, 6, 2, fh, CREAM, OCHRE, 6, busy=.3, cells=('win1', 'win0'), door='door1'); h = 2 * fh; parapet(g, 12, 6, h, CREAM, .5, OCHRE); tank(g, s * 3.5, 4.6, h)
            with g.at(s * 6, 3.0, 0, s * math.pi / 2):  # the end towards the road
                for f in range(2):
                    z = f * fh; g.box('plaster', 6.05, .08, .22, 0, -.03, z + fh - .2, OCHRE)
                    for x in (-1.5, .9): window(g, x, z + .75, 1.15, 1.3, 'win1' if f else 'win0', WHITE)
                ac(g, 2.3, fh + .9); pipe(g, 2.72, h); stains(g, rnd, 6, h - .2, 4)
            with g.at(0, 6, 0, math.pi): [window(g, x, f * fh + .8, 1.05, 1.25, 'win0') for x in (-4, 0, 4) for f in range(2)]
    # the courtyard
    g.quad('path', (-1.7, 4.3, .022), (1.7, 4.3, .022), (1.7, 19.2, .022), (-1.7, 19.2, .022), rgb('#cdbb9c')); g.quad('path', (-9.6, 15.9, .021), (9.6, 15.9, .021), (9.6, 18.4, .021), (-9.6, 18.4, .021), rgb('#c6b497'))
    for s in (-1, 1):
        a, b = sorted((s * 2.4, s * 9.0)); g.quad('lawn', (a, 7.4, .016), (b, 7.4, .016), (b, 15.2, .016), (a, 15.2, .016)); hedge(g, rnd, a, b, 7.2, 7.2); hedge(g, rnd, s * 2.2, s * 2.2, 7.4, 15.2)
        for y in (9.3, 12.6): bench(g, s * 3.2, y, -s * math.pi / 2)
        for _ in range(26): tuft(g, rnd, rnd.uniform(a, b), rnd.uniform(7.7, 15), 0, rnd.uniform(.1, .22))
    for x, y in ((-3.6, 18.9), (3.6, 18.9), (-5.2, 18.9), (5.2, 18.9)): plant(g, rnd, x, y, 0, .85)
    # the gate, the wall and the guard
    for a, b in ((-16.4, -2.9), (2.9, 16.4)): railing_wall(g, a, b, 5.4)
    for s in (-1, 1):
        g.box('plaster', .8, .8, 3.1, s * 2.5, 5.4, 0, stone, 'u'); g.box('concrete', 1.0, 1.0, .14, s * 2.5, 5.4, 3.1, WHITE); g.ball('light', s * 2.5, 5.4, 4.28, .3, .3, .3)
        with g.at(s * 2.1, 5.5, 0, s * 1.9 if s < 0 else math.pi - 1.9 + math.pi): g.card('rail0', 2.0, 1.9, (1.0 if s < 0 else -1.0), 0, .06); g.bar('metal', (0, 0, 1.96), (2.0 if s < 0 else -2.0, 0, 1.96), .03, DARK)
    g.box('plaster', 5.9, .5, .9, 0, 5.4, 3.24, stone); g.card('sign_college', 4.5, .84, 0, 5.13, 3.27); g.box('concrete', 6.2, .7, .1, 0, 5.4, 4.14, WHITE)
    with g.at(4.6, 6.5): g.box('plaster', 1.5, 1.4, 2.0, 0, .7, 0, TEAL, 'u'); g.box('concrete', 1.9, 1.8, .1, 0, .7, 2.0, WHITE); g.card('win2', .9, .9, 0, -.02, .9, mat='window')
    person(g, rnd, 3.2, 6.1, -.5, 'man', top=KHAKI, low='#6d5f41')
    for s in (-1, 1): g.box('metal', .07, .07, 1.0, -5.9 + s * .8, 16.9, 0, DARK)
    g.box('plain', 1.9, .1, 1.15, -5.9, 16.9, .85, WOOD); g.card('notice', 1.8, 1.05, -5.9, 16.84, .9)
    # bicycles and scooters
    for i in range(11): bicycle(g, -15.2 + i * .52, 9.6, math.pi / 2 + rnd.uniform(-.06, .06), ['#2f4a5e', '#3b3b3b', '#4f7355', '#6b5a86'][i % 4], rnd.uniform(-.1, .1))
    g.quad('path', (-16, 6.0, .02), (-9.2, 6.0, .02), (-9.2, 11.9, .02), (-16, 11.9, .02), rgb('#b7a68a')); g.bar('metal', (-15.5, 10.1, .45), (-9.7, 10.1, .45), .03, STEEL, 6)
    for i, c in enumerate(('#4f7a8c', '#39424b', '#d9d4c6', '#8b8f93', '#5f8a78')): scooter(g, -14.8 + i * .95, 7.3, math.pi / 2 - .15, c)
    bicycle(g, -6.6, 4.2, .05, '#3b3b3b', 0); student(g, rnd, -6.5, 3.75, math.pi / 2, .5)
    # students
    for x, y, t, w, girl in ((-.8, 13.9, .1, .5, 0), (.5, 15.0, .2, .4, 1), (-.9, 8.2, 3.1, .6, 0), (.1, 8.6, 3.0, .5, 1), (.9, 10.9, .1, .5, 0), (1.0, 4.9, 3.2, .5, 0), (-1.1, 5.9, 3.1, .5, 1), (-7.9, 16.9, -1.4, .5, 1), (2.7, 17.3, 1.5, .6, 0), (-2.7, 17.0, -1.6, .6, 0), (-5.5, 16.1, 3.0, 0, 0), (-6.3, 16.0, 3.3, 0, 1), (.2, 12.4, 3.1, .6, 1), (-.5, 11.9, 3.2, .5, 0), (1.1, 7.3, .1, .6, 1), (-3.4, 4.0, 1.5, .6, 0), (-4.3, 3.8, 1.6, .5, 1), (-9.5, 3.7, 1.57, .6, 0), (2.9, 3.9, -1.5, .5, 0), (-12.6, 8.5, .4, .2, 0), (-10.4, 8.6, -2.2, .5, 1)): student(g, rnd, x, y, t, w, bool(girl))
    for cx, cy, n in ((-6.3, 11.2, 4), (6.2, 12.2, 5), (-5.8, 14.0, 3)):
        for i in range(n): x, y, t = around(cx, cy, .62 if n < 5 else .75, i * 6.283 / n + rnd.uniform(-.25, .25)); student(g, rnd, x, y, t, 0, rnd.random() < .5, rnd.random() < .6)
    for s, y in ((-1, 9.3), (1, 12.6)):
        for q in (-.4, .35): student(g, rnd, s * 3.15, y + q, s * math.pi / 2, 0, q > 0, False, True)


# ---------- Hostel Canteen ----------
def table(g, rnd, x, y, seats, kind=0, turn=0.):
    """A table with stools, plates, glasses and hungry students."""
    top = [rgb('#d9dcdc'), rgb('#c9a56c'), rgb('#5f8d9c')][kind % 3]; r = .58
    if kind % 3 == 0: g.tube('metal', r, .04, x, y, .6, top, 16)
    else: g.tube('plain', r, .05, x, y, .59, top, 16)
    g.tube('metal', .05, .6, x, y, 0, STEEL, 8); g.tube('metal', .26, .04, x, y, 0, DARK, 12)
    for i in range(4):
        a = turn + i * math.pi / 2; px, py, t = around(x, y, .95, a); g.tube('plain', .17, .36, px, py, 0, rgb(['#4f8291', '#c9a04a', '#6b8a5c'][kind % 3]), 10, .15)
        if i < seats:
            student(g, rnd, px, py, t, 0, rnd.random() < .35, False, True); q = around(x, y, .36, a); g.tube('metal', .14, .015, q[0], q[1], .645, rgb('#d5d8d8'), 10); g.ball('plain', q[0], q[1], .67, .16, .13, .06, rgb(rnd.choice(['#d9a441', '#c98a3a', '#e9dfc0', '#7f9a4a'])), 7, 4)
            b = around(x, y, .34, a + .55); g.tube('glassy', .035, .1, b[0], b[1], .645, rgb('#b9783a'), 7)


def chai_glass(g, rnd, x, y):
    """The big red glass of tea, like in every tea shop, here as tall as a house."""
    def ribbed(mat, a, b, h, z, col=(1, 1, 1)):
        n = 64; ring = lambda r, k: [(x + r * (1 + (.03 if i % 4 in (0, 1) else -.03)) * math.cos(i * 2 * math.pi / n), y + r * (1 + (.03 if i % 4 in (0, 1) else -.03)) * math.sin(i * 2 * math.pi / n), k) for i in range(n)]
        p, q = ring(a, z), ring(b, z + h)
        for i in range(n): j = (i + 1) % n; g.face(mat, [p[i], p[j], q[j], q[i]], [(0, 0)] * 4, col, smooth=True)
    g.tube('concrete', 2.9, .28, x, y, 0, rgb('#cdbfa4'), 32); g.loft('metal', [(x, y, .28, 3.6, 3.6), (x, y, .34, 5.4, 5.4), (x, y, .44, 5.9, 5.9)], rgb('#e6e2d8'), 40)
    ribbed('red', 1.75, 2.3, 5.2, .6); g.tube('red', 1.75, .25, x, y, .4, n=32); g.tube('red', 2.26, .05, x, y, 5.76, n=40); ribbed('clear', 2.3, 2.46, 1.4, 5.8); ring = rgb('#86a3ae'); k = 48
    for r_, z_, t_, c_ in ((2.47, 7.22, .07, ring), (2.34, 6.45, .022, rgb('#b5c8cd'))):  # the thick edge, and a fine line in the glass
        for i in range(k):
            a, b = i * 2 * math.pi / k, (i + 1) * 2 * math.pi / k
            for j in range(6):
                p_, q_ = j * math.pi / 3, (j + 1) * math.pi / 3; at_ = lambda v, w: (x + (r_ + t_ * math.cos(w)) * math.cos(v), y + (r_ + t_ * math.cos(w)) * math.sin(v), z_ + t_ * math.sin(w)); g.face('glassy', [at_(a, p_), at_(b, p_), at_(b, q_), at_(a, q_)], [(0, 0)] * 4, c_, smooth=True)
    for i in range(7): a = i * .9 + .2; plant(g, rnd, x + 3.3 * math.cos(a), y + 3.3 * math.sin(a), 0, .55) if math.sin(a) < .4 else None


def canteen(g, rnd):
    W = 12.4; wall = rgb('#e6cf96'); front = 13.1
    with g.at(-2.6):
        g.quad('path', (-12.5, 4.35, .02), (16, 4.35, .02), (16, 12.6, .02), (-12.5, 12.6, .02), rgb('#c2b092')); g.box('concrete', W + 1, 7.2, .16, 0, 15.9, 0, rgb('#cdbfa6'), 'u')
        # the building: open towards the tables
        for s in (-1, 1): g.box('plaster', .25, 5.6, 3.9, s * (W / 2 - .12), front + 2.9, 0, wall, 'u'); g.box('plaster', .27, 5.62, .9, s * (W / 2 - .12), front + 2.9, .16, TEAL, 'tu')
        g.box('plaster', W, .25, 3.9, 0, 18.9, 0, wall, 'u'); g.box('concrete', W + .9, 7.0, .2, 0, 15.9, 3.9, WHITE)
        with g.at(0, 12.75, 4.1): parapet(g, W + .5, 6.3, 0, wall, .5); g.box('metal', 6.4, .14, 1.42, 0, .05, .6, DARK); g.card('sign_canteen', 6.2, 1.25, 0, -.03, .68)
        for x in (-2.07, 2.07): g.box('plaster', .28, .28, 3.9, x, front + .2, 0, wall, 'tu')
        g.card('shop3', 4, 2.3, -4.0, 18.75, .9, crop=(0, .16, 1, 1)); g.card('shop0', 4, 2.3, 0, 18.75, .9, crop=(0, .16, 1, 1)); g.card('shop3', 4, 2.3, 4.0, 18.75, .9, crop=(0, .16, 1, 1))
        for x in (-4, 0, 4): g.box('light', 1.4, .1, .06, x, 15, 3.8)
        # the counter with everything on it
        g.box('plain', W - .7, .75, .95, 0, front, .16, rgb('#b9c7c3'), 'u'); g.card('steel', W - .8, .78, 0, front - .385, .22, repeat=9); g.box('metal', W - .5, .95, .06, 0, front, 1.11, rgb('#dcdfdf')); z = 1.17
        g.box('glassy', 2.6, .6, .55, -4.0, front + .05, z, rgb('#8fa3a6')); g.card('snacks', 2.56, .52, -4.0, front - .262, z + .015); g.box('metal', 2.7, .7, .05, -4.0, front + .05, z + .55, rgb('#dcdfdf'))
        for i, x in enumerate((-1.9, -1.05, -.2)): g.loft('metal', [(x, front, z, .6, .6), (x, front, z + .3, .72, .72), (x, front, z + .34, .78, .78)], rgb('#c3c6c6'), 16); g.tube('plain', .32, .02, x, front, z + .3, rgb(['#c98b32', '#e9dcae', '#8a5a2c'][i]), 14)
        g.tube('metal', .2, .12, 1.0, front, z, DARK, 12); g.loft('metal', [(1.0, front, z + .12, .42, .42), (1.0, front, z + .32, .52, .52), (1.0, front, z + .5, .26, .26), (1.0, front, z + .55, .08, .08)], rgb('#b4b6b6'), 14); g.bar('metal', (1.22, front - .1, z + .25), (1.42, front - .2, z + .45), .03, rgb('#b4b6b6'))
        for i in range(8): g.tube('glassy', .04, .12, 1.7 + (i % 4) * .13, front - .22 + (i // 4) * .15, z, rgb('#b9783a'), 7)
        for i in range(6): g.tube('metal', .2, .02, 2.75, front, z + i * .03, rgb('#d9dcdc'), 12)
        for i in range(5): x = 3.3 + i * .3; g.tube('plain', .11, .3, x, front + .1, z, rgb(['#d8b15a', '#c9c4b6', '#b98955', '#7f9a5a', '#d8b15a'][i]), 9); g.tube('plain', .09, .05, x, front + .1, z + .3, rgb('#4f6f93'), 9)
        g.box('plain', .5, .4, .28, 5.2, front, z, rgb('#3a4148')); g.box('plain', .42, .04, .26, 5.2, front + .1, z + .28, rgb('#2a2f35'))
        for x, t, c in ((-3.2, .1, '#e9e4d6'), (-.9, -.2, '#dfe4e2'), (1.3, .15, '#e9e4d6'), (5.0, 0, '#6d8fae')): person(g, rnd, x, front + .95, t, 'man', top=c, z=.16)
        # the red and white awning
        n = 14; s = (W + .3) / n; back, out, hi, lo = 12.72, 9.5, 3.95, 3.05
        for i in range(n):
            a = -(W + .3) / 2 + i * s; b = a + s; mat, c = ('red', (1, 1, 1)) if i % 2 == 0 else ('cloth', rgb('#f3ede0'))
            g.quad(mat, (a, out, lo), (b, out, lo), (b, back, hi), (a, back, hi), c); g.quad(mat, (b, out, lo - .03), (a, out, lo - .03), (a, back, hi - .03), (b, back, hi - .03), c)
            g.face(mat, [(a, out, lo), (a, out, lo - .42), (a + s * .25, out, lo - .56), (b - s * .25, out, lo - .56), (b, out, lo - .42), (b, out, lo)], [(0, 0)] * 6, c)
        for s_ in (-1, 1):
            g.face('red', [(s_ * (W + .3) / 2, out, lo), (s_ * (W + .3) / 2, back, hi), (s_ * (W + .3) / 2, back, hi - .5), (s_ * (W + .3) / 2, out, lo - .5)][::-s_], [(0, 0)] * 4)
        for x in (-W / 2, -2.07, 2.07, W / 2): g.bar('metal', (x, out + .08, 0), (x, out + .08, lo), .05, STEEL, 8)
        # the menu board
        with g.at(-8.3, 11.9, 0, -.42):
            for x in (-.95, .95): g.box('plain', .1, .1, 3.3, x, .08, 0, WOOD, 'u')
            g.box('plain', 2.1, .08, 2.8, 0, .06, .7, WOOD); g.card('menu', 2.0, 2.7, 0, 0, .75)
        # tables. Nobody stands still here
        for i, (x, y, seats, t) in enumerate(((-9.6, 7.0, 4, .3), (-6.6, 9.1, 4, .9), (-5.0, 6.2, 4, .1), (-1.8, 8.3, 4, .6), (.9, 6.0, 4, .3), (4.1, 7.6, 4, .8), (-3.9, 11.0, 2, .2), (3.6, 10.9, 3, .5), (-12.0, 9.6, 3, .5))): table(g, rnd, x, y, seats, i, t)
        for i, (x, y) in enumerate(((.2, 12.1), (.55, 11.3), (.4, 10.5), (-4.2, 12.2), (-1.9, 12.15), (1.7, 12.1))): student(g, rnd, x, y, math.pi + rnd.uniform(-.25, .25), .1, i % 3 == 1)
        person(g, rnd, 1.2, 9.4, .9, 'man', .5, '#e9e4d6', '#57534b'); g.tube('metal', .26, .03, 1.45, 9.05, .78, rgb('#d5d8d8'), 12); [g.tube('glassy', .035, .1, 1.38 + i * .09, 9.0 + (i % 2) * .09, .81, rgb('#b9783a'), 7) for i in range(3)]
        for x, y, t, w, girl in ((-6.75, 10.7, 2.35, 0, 0), (-9.1, 9.0, 3.3, 0, 1), (6.6, 6.0, -1.5, .6, 0), (7.3, 5.6, -1.6, .5, 1), (-12.2, 5.2, 1.5, .6, 0), (5.9, 10.2, 2.7, .3, 0)): student(g, rnd, x, y, t, w, bool(girl))
        # water cooler, bin, washing place, crates
        g.box('metal', .9, .6, 1.25, 6.9, 13.2, .1, rgb('#c5c9c9')); g.card('steel', .86, .5, 6.9, 12.89, .8); [g.bar('metal', (6.65 + i * .25, 12.9, .85), (6.65 + i * .25, 12.72, .8), .025, DARK) for i in range(3)]; g.tube('plain', .26, .7, -7.0, 13.2, 0, rgb('#3e7f6c'), 12, .3)
        for i in range(5): g.box('plain', .55, .4, .3, -7.1 - (i % 2) * .6, 14.5, (i // 2) * .3, rgb(['#587b86', '#c29a44', '#7d9468'][i % 3]), 'u')
        chai_glass(g, rnd, 9.9, 10.4)
        # little lamps on a wire
        posts = [(-12.2, 5.0), (-5.6, 4.75), (1.0, 4.75), (7.2, 4.9)]
        for x, y in posts: g.bar('metal', (x, y, 0), (x, y, 3.3), .035, DARK, 6)
        for (a, b), (c, d) in zip(posts, posts[1:]):
            p, q = Vector((a, b, 3.25)), Vector((c, d, 3.25)); wire(g, p, q, .4)
            for k in range(1, 8): t = k / 8; m = p.lerp(q, t); g.ball('light', m.x, m.y, m.z - .4 * 4 * t * (1 - t) - .09, .11, .11, .15, n=6, rows=4)
    for i in range(7): bicycle(g, 11.6 + i * .55, 6.2, math.pi / 2 + rnd.uniform(-.08, .08), ['#3b3b3b', '#2f4a5e', '#4f7355'][i % 3], rnd.uniform(-.1, .1))
    for i, c in enumerate(('#4f7a8c', '#39424b', '#8b8f93')): scooter(g, 12.2 + i * .95, 8.9, math.pi / 2 + .12, c)
    with g.at(0, 21.2): g.box('brick', 34, .22, 1.9, 0, 0, 0, skip='u'); g.box('concrete', 34.1, .34, .1, 0, 0, 1.9, CONCRETE)


# ---------- Hostel Escape ----------
ESCAPE = (-1.55, 3)  # the window of the escape: place along the wall, floor


def hostel(g, rnd):
    """An old hostel with five floors. A rope of bedsheets hangs from the red window."""
    W, d, fh, y0 = 15.6, 8, 2.25, 13.95; old = rgb('#adc0c9'); pale = rgb('#e9e4d8'); h = 5 * fh; ex, ef = ESCAPE; ez = ef * fh + .62
    with g.at(0, y0):
        body(g, W, d, .2, h, old, floors=5, band=pale); g.box('concrete', W + .7, d + .7, .2, 0, d / 2, 0, CONCRETE, 'u')
        g.box('plaster', 3.0, .5, h + 1.5, 1.6, -.15, .2, pale, 'u'); g.box('concrete', 3.3, .8, .14, 1.6, -.15, h + 1.7, WHITE)  # the stairs
        for f in range(1, 5):
            for x in (1.0, 2.2): g.card('jali', .85, 1.25, x, -.42, .2 + f * fh + .45)
        g.card('door0', 1.5, 2.0, 1.6, -.42, .22); g.box('concrete', 3.6, 2.1, .16, 1.6, -1.2, 2.5, WHITE); g.box('metal', 3.1, .08, .78, 1.6, -2.22, 2.62, DARK); g.card('sign_hostel', 3.0, .7, 1.6, -2.27, 2.66)
        for x in (.1, 3.1): g.box('plaster', .22, .22, 2.5, x, -2.0, 0, pale, 'tu')
        steps(g, 1.6, -.4, 0, 1, 2.4, .2, .8); g.card('rules', .6, .75, -.35, -.03, 1.15); g.card('notice', 1.5, .95, 4.2, -.03, 1.1)
        for f in range(5):
            z = .2 + f * fh
            if f:
                for x, w in ((-6.0, 3.3), (5.55, 3.5)): balcony(g, rnd, x, z, w, 1.15, 'rail0' if f % 2 else 'rail1', 'door1' if f % 2 else 'door0', rnd.choice(('win1', 'win3'))); cloth(g, rnd, x, -1.2, z + 1.62, w * .92); cloth(g, rnd, x + .1, -.62, z + 1.5, w * .7) if rnd.random() < .6 else None
            else: [window(g, x, z + .7, 1.05, 1.2, 'win3', pale) for x in (-6.5, -4.9, 5.6, 7.0)]
            for x in (-3.35, ex):
                if (x, f) == (ex, ef): continue
                window(g, x, z + .7, 1.05, 1.15, rnd.choice(('win1', 'win3', 'win0')), pale)
            if f in (1, 4): g.card('cooler', .8, .8, -3.35, -.66, z + .62); g.box('metal', .8, .62, .8, -3.35, -.34, z + .62, rgb('#8fa3a8'), 'f'); [g.bar('metal', (-3.35 + s * .35, -.6, z + .62), (-3.35 + s * .35, 0, z + .1), .025, DARK) for s in (-1, 1)]
        # the red window, wide open. A friend holds the rope
        g.card('winLit', 1.1, 1.3, ex, -.03, ez, mat='window')
        for a, b, x, z in ((1.5, .16, 0, -.12), (1.5, .16, 0, 1.28), (.16, 1.3, -.67, 0), (.16, 1.3, .67, 0)): g.box('red', a, .2, b, ex + x, -.1, ez + z)
        for s in (-1, 1):
            with g.at(ex + s * .72, -.16, ez, -s * .45): g.box('red', .78, .07, 1.3, s * .39, 0, 0); [g.box('red', .6, .03, .5, s * .39, -.045, q) for q in (.1, .7)]
        student(g, rnd, ex - .12, -.1, .12, bag=False, z=ez - .62, top='#5d7f99')
        x, z = ex, ez - .02
        for i in range(8):  # the rope of bedsheets
            a, b = math.sin(i * 1.1) * .15, math.sin(i * 1.7) * .1; y = -.34 - i * .07; lo = z - .92; w = .84 - (i % 2) * .08; n = 6
            for k in range(n):  # soft folds, narrow at the knots
                u0, u1 = k / n, (k + 1) / n; X, Y, SW, SH = SHEET['print%d' % (i % 3)]; top = [(ex + a + (u - .5) * w * .7, y - .05 * (q % 2), z) for u, q in ((u0, k), (u1, k + 1))]; mid = [(ex + a + b * .5 + (u - .5) * w * .9, y - .1 * (q % 2), z * .7 + lo * .3) for u, q in ((u0, k), (u1, k + 1))]; end = [(ex + a + b + (u - .5) * w * .78, y - .07 - .05 * (q % 2), lo) for u, q in ((u0, k), (u1, k + 1))]
                uv = lambda u, v: ((X + 2 + u * (SW - 4)) / 2048, 1 - (Y + 2 + v * (SH - 4)) / 2048)
                g.face('sheet', [mid[0], mid[1], top[1], top[0]], [uv(u0, .5), uv(u1, .5), uv(u1, 0), uv(u0, 0)]); g.face('sheet', [end[0], end[1], mid[1], mid[0]], [uv(u0, 1), uv(u1, 1), uv(u1, .5), uv(u0, .5)])
            g.ball('cloth', ex + a + b, y - .07, lo, .62, .3, .17, rgb(['#cfd8dc', '#e9dfc6', '#cdbfd2'][i % 3]), 8, 5); z = lo
            if z < 1.0: break
        for x in (-4.3, 3.3, 7.65): pipe(g, x, h + .1)
        for _ in range(3): stains(g, rnd, W, h + .1, 5, 2.2)
        stains(g, rnd, W, 2.2, 6, 1.4); side_windows(g, rnd, W, d, 5, .2, pale, ('win3', 'win1'), fh=fh); parapet(g, W, d, h + .2, old, .6)
        for x in (-6.3, -5.0, -3.7, 5.9): tank(g, x, 5.6, h + .2, rgb('#2b2b2b' if x < 0 else '#d9d6cc'), .8)
        for y in (3.6,): cloth(g, rnd, -3.2, y, h + 1.7, 7.0); [g.bar('metal', (x, y, h + .2), (x, y, h + 1.6), .025, STEEL) for x in (-6.7, .3)]
        dish(g, 7.0, .8, h + .2)
        student(g, rnd, 4.6, .45, .2, bag=False, z=h + .2)
    student(g, rnd, ex + .95, 12.0, 2.5 - math.pi, .55, top='#3d4f66', low='#2f3640')  # the one who made it down
    # the yard, the wall with the gate, and the rest
    g.quad('path', (-9.2, 5.0, .018), (9.6, 5.0, .018), (9.6, 13.6, .018), (-9.2, 13.6, .018), rgb('#7d7263'))
    for a, b in ((-11.6, -1.9), (4.3, 12.4)): railing_wall(g, a, b, 4.9, .62, .55, rgb('#b4c7d0'), rgb('#6f8f9f'))
    for x in (-1.75, 4.15): g.box('plaster', .55, .55, 2.0, x, 4.9, 0, pale, 'u'); g.box('concrete', .7, .7, .1, x, 4.9, 2.0, WHITE); g.ball('light', x, 4.9, 2.25, .28, .28, .28)
    for x, t, s in ((-1.5, 1.75, 1), (3.9, 1.25, 1)):
        with g.at(x, 4.95, 0, t): g.card('rail0', 2.6, 1.6, 1.3, 0, .07, repeat=2); [g.bar('metal', (0, 0, q), (2.6, 0, q), .03, DARK) for q in (.1, 1.66)]
    for i in range(6): bicycle(g, 6.0 + i * .56, 12.4, math.pi / 2 + rnd.uniform(-.1, .1), ['#3b3b3b', '#4f7355', '#2f4a5e'][i % 3], rnd.uniform(-.12, .12))
    scooter(g, -7.2, 11.6, 1.3, '#39424b'); scooter(g, -6.1, 11.7, 1.4, '#4f7a8c'); g.box('plain', .9, .55, .06, 6.3, 9.1, .55, WOOD); [g.box('plain', .06, .06, .55, 6.3 + a, 9.1 + b, 0, WOOD) for a in (-.4, .4) for b in (-.22, .22)]; g.box('plain', .3, .22, .04, 6.2, 9.1, .61, CREAM); g.tube('glassy', .04, .12, 6.5, 9.05, .61, rgb('#b9783a'), 7)
    with g.at(7.3, 9.3, 0, -1.2): g.box('plain', .45, .42, .05, 0, 0, .36, rgb('#4f8291')); g.box('plain', .45, .05, .5, 0, .2, .4, rgb('#4f8291')); [g.box('plain', .05, .05, .36, a, b, 0, rgb('#4f8291')) for a in (-.19, .19) for b in (-.17, .17)]
    with g.at(-5.6, 8.4, 0, .5):  # the dog sleeps
        g.loft('cloth', [(-.42, 0, .1, .1, .1, 'x'), (-.25, 0, .15, .28, .24, 'x'), (.1, .02, .16, .3, .26, 'x'), (.3, .03, .17, .16, .16, 'x')], rgb('#b08a5a'), 9); g.ball('cloth', .42, -.06, .13, .24, .17, .16, rgb('#a67f50'), 8, 5); g.bar('cloth', (-.42, 0, .1), (-.6, -.22, .05), .025, rgb('#a67f50'))
    for x in (8.3, -8.6): plant(g, rnd, x, 6.0, 0, .9)
    with g.at(0, 23.2): g.box('brick', 27, .22, 1.9, 0, 0, 0, skip='u'); g.box('concrete', 27.1, .34, .1, 0, 0, 1.9, CONCRETE)


def warden(g, rnd):
    """The guard with his torch. He walks, so he is his own model on the website: he stands at 0, 0 and lights towards -x."""
    person(g, rnd, 0, 0, -math.pi / 2, 'man', .25, KHAKI, '#6b5d40')
    with g.at(0, 0, 0, -math.pi / 2, .8):
        g.tube('cloth', .125, .09, 0, 0, 1.7, rgb('#6b5d40'), 12); g.loft('cloth', [(0, -.12, 1.7, .2, .16), (0, -.15, 1.72, .18, .14)], rgb('#3a3326'), 8); g.box('plain', .36, .25, .05, 0, 0, .98, rgb('#3a2a1c'))
        g.bar('cloth', (.22, 0, 1.38), (.18, -.5, 1.12), .06, rgb(KHAKI), 7); g.ball('plain', .18, -.55, 1.1, .09, .11, .09, rgb('#7a4c31'), 7, 5); g.bar('metal', (.18, -.55, 1.12), (.18, -.84, 1.08), .035, DARK, 8); g.tube('metal', .001, .001); g.ball('light', .18, -.86, 1.08, .09, .05, .09)


def torch_light(g, spot=(-4.6, 0)):
    """Only for the Blender picture: on the website the light moves with the guard."""
    a = Vector((-.7, -.14, .86)); b = Vector((spot[0] - .0, spot[1], .5)); n = 24
    for i in range(n):
        p, q = i * 2 * math.pi / n, (i + 1) * 2 * math.pi / n; g.face('beam', [tuple(a + Vector((0, .05 * math.cos(p), .05 * math.sin(p)))), tuple(b + Vector((0, 1.0 * math.cos(p), .5 * math.sin(p)))), tuple(b + Vector((0, 1.0 * math.cos(q), .5 * math.sin(q)))), tuple(a + Vector((0, .05 * math.cos(q), .05 * math.sin(q))))], [(0, 0)] * 4)
    for k in range(7): s = 1.15 - k * .13; g.face('spot', [(spot[0] - .2 + 1.9 * s * math.cos(i * 2 * math.pi / 32), spot[1] + 1.1 * s * math.sin(i * 2 * math.pi / 32), .05 + k * .004) for i in range(32)], [(0, 0)] * 32)
