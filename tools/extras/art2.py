"""Pictures of what 1.2.0 adds: armor, traps, turrets and tools. Drawn like those in art.py. python art2.py sheet.png shows them all."""
import math, random, sys
from PIL import Image, ImageDraw, ImageFont
from art import PAL, Pic, slant, round_

PAL.update(clear=((58, 78, 96), (128, 158, 180), (160, 190, 210), (188, 214, 230), (232, 246, 252)),
    night=((8, 48, 20), (22, 110, 44), (44, 176, 70), (104, 232, 116), (206, 255, 200)),
    stone=((40, 40, 42), (84, 84, 88), (112, 112, 116), (142, 142, 146), (178, 178, 182)),
    pink=((96, 16, 62), (176, 40, 112), (222, 72, 152), (246, 122, 186), (255, 186, 220)),
    spark=((40, 90, 150), (70, 150, 220), (120, 200, 250), (184, 232, 255), (255, 255, 255)))


def line(p, pal, tone, *a, wide=1):
    """Through all the points, one after the other."""
    q = [(a[i], a[i + 1]) for i in range(0, len(a), 2)]
    for (x0, y0), (x1, y1) in zip(q, q[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        steep = abs(y1 - y0) >= abs(x1 - x0)
        for i in range(int(n) + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            for w in range(wide):
                p.dot(pal, max(1, tone - w), x + (w if steep else 0), y + (0 if steep else w))


# ------------------------------------------------------------------ worn and held up

def vest():
    """A plate carrier: a plate in front, wide shoulder straps, a belt around, and pouches for magazines."""
    p = Pic(32)
    p.lit('black', 8, 2, 12, 2, 13, 9, 7, 9); p.lit('black', 19, 2, 23, 2, 24, 9, 18, 9)
    p.rect('iron', 3, 8, 5, 5, 1); p.rect('iron', 3, 19, 5, 5, 1)
    p.poly('olive', 2, 8, 9, 12, 8, 19, 8, 23, 9, 25, 14, 25, 28, 6, 28, 6, 14)
    p.rect('black', 2, 3, 15, 4, 11); p.rect('black', 3, 3, 15, 1, 11); p.rect('black', 1, 25, 15, 4, 11)
    for y in (18, 22): p.rect('black', 0, 3, y, 4, 1); p.rect('black', 0, 25, y, 4, 1)
    p.rect('olive', 3, 8, 10, 16, 1); p.rect('olive', 3, 7, 13, 1, 14); p.rect('olive', 1, 24, 14, 1, 14)
    p.rect('olive', 1, 9, 12, 14, 5); p.rect('olive', 3, 9, 12, 14, 1); p.rect('olive', 2, 10, 13, 12, 3)
    p.rect('black', 1, 11, 13, 10, 2)
    p.rect('olive', 0, 7, 18, 18, 10)
    for x in (7, 13, 19):
        p.rect('olive', 2, x, 19, 5, 8); p.rect('olive', 1, x + 4, 19, 1, 8); p.rect('tan', 2, x, 19, 5, 3); p.rect('tan', 3, x, 19, 5, 1); p.rect('tan', 0, x, 22, 5, 1); p.rect('black', 2, x + 2, 21, 1, 3)
    return p.edge()


def helmet():
    """Round and deep over the ears, with rails at the side, a clip in front and a strap for the chin."""
    p = Pic(32)
    p.ball('olive', 16, 15, 12, 11.5)
    for q in [q for q in p.p if p.p[q][0] == 'olive' and (q[1] > 19 or q[1] > 16 and 9 <= q[0] <= 22)]: del p.p[q]
    p.rect('olive', 1, 9, 16, 14, 1); p.rect('olive', 0, 9, 17, 14, 1)
    p.rect('olive', 1, 4, 19, 5, 1); p.rect('olive', 1, 23, 19, 5, 1)
    p.rect('black', 2, 4, 13, 4, 3); p.rect('black', 4, 4, 13, 4, 1); p.rect('black', 1, 24, 13, 4, 3); p.rect('black', 3, 24, 13, 4, 1)
    p.rect('black', 2, 13, 9, 6, 6); p.rect('black', 4, 13, 9, 6, 1); p.rect('black', 0, 15, 11, 2, 3); p.dot('steel', 4, 14, 10); p.dot('steel', 4, 17, 10)
    line(p, 'leather', 4, 6, 20, 8, 24, 13, 28, wide=2); line(p, 'leather', 3, 25, 20, 23, 24, 18, 28, wide=2); p.rect('black', 3, 13, 27, 6, 3); p.rect('black', 4, 13, 27, 6, 1)
    return p.edge()


def riot_shield():
    """See-through, bent around you, with a black rim and the handle showing from behind."""
    p = Pic(32)
    p.poly('black', 2, 8, 1, 23, 1, 26, 4, 26, 27, 23, 30, 8, 30, 5, 27, 5, 4)
    p.poly('clear', 2, 9, 3, 22, 3, 24, 5, 24, 26, 22, 28, 9, 28, 7, 26, 7, 5)
    p.rect('clear', 3, 7, 5, 2, 21); p.rect('clear', 1, 22, 5, 3, 21)
    for i in range(9):
        for w in range(3): p.dot('clear', 4, 18 - i + w, 5 + i)
        p.dot('clear', 4, 22 - i, 5 + i)
    p.rect('black', 2, 7, 13, 18, 5); p.rect('black', 3, 7, 13, 18, 1); p.rect('black', 1, 7, 17, 18, 1)
    p.rect('white', 3, 10, 15, 12, 1); p.rect('white', 2, 10, 16, 12, 1)
    for x in (12, 15, 18): p.rect('black', 2, x, 15, 1, 2)
    p.rect('iron', 2, 12, 20, 8, 5); p.rect('clear', 2, 14, 22, 4, 3); p.rect('iron', 4, 12, 20, 8, 1); p.rect('leather', 3, 13, 21, 6, 1)
    p.rect('black', 4, 9, 1, 14, 1); p.rect('black', 3, 5, 5, 1, 21)
    return p.edge()


def night_vision():
    """Two tubes on a frame, green glass, and the straps for the head."""
    p = Pic(32)
    line(p, 'leather', 3, 3, 15, 4, 8, 9, 4, 22, 4, 27, 8, 28, 15, wide=2); p.rect('leather', 3, 9, 4, 14, 1); p.rect('leather', 1, 9, 5, 14, 1)
    p.rect('black', 2, 13, 5, 6, 8); p.rect('black', 4, 13, 5, 6, 1); p.rect('iron', 3, 15, 7, 2, 4)
    p.rect('black', 3, 6, 12, 20, 3); p.rect('black', 4, 6, 12, 20, 1); p.rect('lamp', 3, 21, 13, 1, 1)
    for x in (9.5, 22.5):
        p.ball('black', x, 20.5, 7, 7); p.ball('iron', x, 20.5, 5.6, 5.6); p.ball('night', x, 20.5, 4.4, 4.4)
        p.rect('night', 4, x - 3, 18, 2, 1); p.dot('night', 4, x - 3, 19)
    p.rect('black', 1, 15, 17, 2, 4)
    return p.edge()


# ------------------------------------------------------------------ weapons

def crossbow(loaded=True):
    """Seen from above like the game's own: short stiff limbs with wheels, a stock with holes, a scope on the rail."""
    def f(s, k):
        a = abs(k)
        b = 47 - (a / 17) ** 2 * 9
        if 16 <= a <= 21 and abs(s - 38) <= 3: return ('black', 0) if a in (18, 19) and abs(s - 38) <= 1 else ('iron', 4 if s > 38 else 2)
        if 4 < a <= 17 and abs(s - b) <= 2.4: return ('red', 3 if k < 0 else 2) if 8 <= a <= 11 else ('black', 4 if s > b + .8 else 2)
        if loaded and a <= 1 and 52 <= s <= 61: return 'steel', 4 if k < 0 or s > 59 else 2
        if loaded and a <= 0 and 47 <= s <= 52: return 'ash', 3
        if 24 <= s <= 36 and a <= 3: # scope
            if s in (24, 25, 35, 36): return 'black', 4 if k < 0 else 1
            return ('iron', 4 if k == -2 else 3 if k < 1 else 1) if a <= 2 else None
        if 45 <= s <= 50 and a <= 4: return 'iron', 4 if k < -2 else 2 if k < 3 else 1
        if 13 <= s <= 46 and a <= 3: return 'black', 4 if k == -3 else 3 if k < 0 else 2 if k < 2 else 1
        w = 27 + (18 - a) * -.15
        if loaded and 4 <= a <= 18 and abs(s - (25 + a * .72)) <= .8: return 'cord', 3
        if 1 <= s <= 12 and a <= 3 + (12 - s) * .28:
            if 4 <= s <= 9 and a <= 1.4: return None
            return 'black', 3 if k < 0 else 1 if s > 2 else 2
        if 13 <= s <= 16 and 3 < k <= 9: return 'black', 2
    return slant(f)


def taser():
    """A yellow pistol with two needles on wires, and a spark between them."""
    p = Pic(32)
    p.lit('yellow', 3, 9, 20, 9, 20, 16, 3, 16); p.rect('yellow', 4, 4, 10, 15, 1)
    p.rect('black', 2, 3, 14, 15, 2); p.rect('black', 3, 6, 11, 8, 1); p.rect('black', 2, 5, 7, 2, 2); p.rect('black', 2, 16, 7, 2, 2)
    p.lit('black', 3, 17, 10, 17, 8, 28, 1, 28); p.rect('yellow', 3, 4, 19, 3, 6); p.rect('yellow', 1, 6, 19, 1, 6)
    for y in (20, 22, 24): p.rect('yellow', 1, 4, y, 3, 1)
    p.rect('black', 2, 10, 20, 5, 1); p.rect('black', 2, 15, 17, 1, 3); p.rect('iron', 4, 11, 17, 1, 2)
    p.rect('black', 2, 20, 8, 3, 9); p.rect('black', 4, 20, 8, 1, 9); p.rect('iron', 4, 23, 10, 3, 1); p.rect('iron', 4, 23, 15, 3, 1)
    p.edge()
    for x, y, t in ((27, 9, 4), (28, 10, 3), (27, 11, 4), (26, 12, 3), (27, 12, 4), (28, 13, 4), (27, 14, 3), (26, 14, 2), (28, 15, 4), (29, 8, 2), (30, 12, 2), (30, 16, 2)): p.dot('spark', t, x, y)
    return p


def tranquilizer_gun():
    """A slim rifle with a wooden stock, a gas flask below, a scope, and the pink tuft of the dart."""
    p = Pic(64)
    p.lit('wood', 2, 28, 15, 26, 25, 26, 25, 31, 17, 33, 5, 39, 2, 38); p.rect('black', 2, 1, 28, 2, 11)
    p.lit('wood', 19, 32, 24, 32, 22, 40, 17, 40)
    p.tube('iron', 23, 25, 15, 6); p.rect('iron', 1, 27, 28, 5, 1)
    p.rect('black', 2, 24, 36, 8, 1); p.rect('black', 2, 31, 31, 1, 5); p.rect('black', 4, 28, 31, 1, 3)
    p.tube('iron', 38, 26, 18, 3); p.tube('steel', 32, 31, 16, 4); p.rect('blue', 3, 36, 31, 3, 4); p.rect('iron', 2, 48, 32, 2, 2)
    p.lit('wood', 32, 29, 45, 29, 45, 31, 32, 31)
    p.tube('black', 24, 18, 16, 4); p.tube('black', 22, 17, 3, 6); p.tube('black', 39, 17, 3, 6); p.rect('clear', 4, 42, 18, 1, 4)
    p.rect('black', 2, 27, 22, 2, 3); p.rect('black', 2, 35, 22, 2, 3); p.rect('black', 3, 31, 16, 3, 2)
    p.poly('pink', 2, 56, 25, 58, 26, 58, 28, 56, 29); p.rect('pink', 4, 56, 25, 1, 3); p.rect('steel', 4, 59, 27, 4, 1)
    return p.edge()


# ------------------------------------------------------------------ stands by itself

def legs(p, x, y, w, foot=58):
    line(p, 'iron', 2, x + 1, y, x + 2, foot, wide=3)
    line(p, 'iron', 4, x - 2, y, x - w, foot, wide=3); line(p, 'iron', 3, x + 3, y, x + w + 2, foot, wide=3)
    for a in (x - w - 2, x, x + w): p.rect('black', 3, a, foot, 7, 2)
    p.can('iron', x - 4, y - 5, 10, 6); p.rect('iron', 1, x - 4, y, 10, 1)


def sniper_turret():
    """One long barrel, a big scope that looks for monsters, and a camouflaged box."""
    p = Pic(64)
    legs(p, 23, 38, 15)
    p.lit('olive', 7, 20, 32, 20, 35, 23, 35, 33, 7, 33); p.rect('olive', 4, 8, 21, 24, 1)
    for x, y, w, h in ((10, 24, 6, 3), (19, 27, 7, 3), (27, 22, 5, 3), (12, 30, 5, 2)): p.rect('olive', 1, x, y, w, h)
    p.rect('tan', 2, 15, 25, 4, 2); p.rect('tan', 2, 26, 30, 5, 2)
    p.tube('iron', 35, 26, 5, 6); p.tube('iron', 40, 27, 17, 4); p.tube('black', 56, 25, 6, 8); p.rect('black', 0, 58, 26, 1, 6)
    p.tube('black', 12, 11, 18, 6); p.tube('black', 29, 9, 5, 10); p.rect('lamp', 3, 34, 11, 1, 6); p.rect('lamp', 4, 34, 12, 1, 2)
    p.rect('black', 2, 15, 17, 3, 3); p.rect('black', 2, 25, 17, 3, 3)
    p.rect('iron', 2, 3, 24, 4, 6); p.rect('lamp', 3, 10, 22, 2, 1)
    return p.edge()


def machine_gun_turret():
    """Two short barrels full of holes, a shield, and a belt of rounds out of its box."""
    p = Pic(64)
    legs(p, 25, 40, 15)
    p.lit('iron', 9, 20, 34, 20, 34, 35, 9, 35); p.rect('iron', 4, 10, 21, 23, 1)
    for x in (11, 31):
        for y in (23, 32): p.dot('steel', 4, x, y)
    for y in (20, 28):
        p.tube('black', 36, y, 18, 6); p.tube('iron', 54, y + 1, 6, 4); p.rect('black', 0, 60, y + 2, 1, 2)
        for x in range(39, 53, 4): p.rect('black', 0, x, y + 2, 2, 2)
    p.poly('olive', 2, 33, 12, 37, 15, 37, 38, 33, 40); p.rect('olive', 4, 33, 13, 1, 26); p.rect('olive', 1, 36, 16, 2, 22)
    p.can('olive', 5, 38, 15, 13); p.rect('olive', 4, 5, 38, 15, 1); p.rect('yellow', 3, 8, 44, 9, 1); p.rect('yellow', 2, 8, 46, 6, 1)
    for i in range(6): p.rect('gold', 4 if i % 2 else 2, 11 + i, 37 - i, 5, 1)
    p.ball('black', 21, 15.5, 5, 4.6); p.ball('lamp', 22.5, 15.5, 2.6, 2.6); p.rect('lamp', 4, 21, 14, 1, 1); p.rect('yellow', 3, 12, 25, 9, 2)
    for x in range(12, 21, 3): p.rect('black', 1, x, 25, 1, 2)
    return p.edge()


def mortar():
    """A tube that leans on two legs, on a round plate, with a bomb about to go in."""
    p = Pic(32)
    p.ball('iron', 9, 27.5, 7.5, 3); p.rect('iron', 0, 4, 28, 10, 1)
    line(p, 'iron', 4, 18, 17, 17, 29, wide=2); line(p, 'iron', 3, 19, 17, 26, 29, wide=2); p.rect('black', 3, 15, 29, 4, 1); p.rect('black', 3, 25, 29, 4, 1)
    p.rect('iron', 2, 18, 23, 5, 1)
    for x in range(32):
        for y in range(32):
            u, v = x + .5 - 8.5, y + .5 - 26.5
            t, k = (u * .56 - v * .83), (u * .83 + v * .56)
            if 0 <= t <= 22 and abs(k) <= 3.6:
                m = 3 if k < -2.4 else 4 if k < -1.2 else 3 if k < 0 else 2 if k < 2 else 1
                p.dot('black' if 11 <= t <= 13 or t > 20 or t < 2 else 'olive', m, x, y)
    p.edge()
    q = Pic(32)
    q.ball('green', 26, 5, 3.4, 3.4); q.rect('yellow', 3, 24, 5, 4, 1); q.rect('steel', 4, 28, 1, 2, 2); q.rect('iron', 3, 22, 8, 2, 2); q.dot('iron', 3, 24, 7)
    q.edge()
    p.p.update({k: v for k, v in q.p.items()})
    return p


# ------------------------------------------------------------------ bombs and tools

def claymore():
    """A bent plate on two pairs of legs, with a sight on top and wires out of it."""
    p = Pic(32)
    for x in (7, 22): line(p, 'black', 3, x, 22, x - 3, 29, wide=1); line(p, 'black', 3, x + 1, 22, x + 4, 29, wide=1)
    p.poly('olive', 2, 3, 9, 10, 7, 21, 7, 28, 9, 28, 22, 21, 20, 10, 20, 3, 22)
    for x in range(3, 29):
        on = [y for y in range(32) if p.p.get((x, y), ('',))[0] == 'olive']
        for y in on: p.dot('olive', 4 if y == on[0] else 1 if y >= on[-1] - 1 else 3 if x < 8 else 1 if x > 24 else 2, x, y)
    for x, w in ((7, 4), (12, 6), (19, 5)): p.rect('olive', 4, x, 11, w, 1); p.rect('olive', 0, x, 12, w, 1)
    for x, w in ((9, 6), (16, 7)): p.rect('olive', 4, x, 15, w, 1); p.rect('olive', 0, x, 16, w, 1)
    p.rect('black', 2, 14, 4, 4, 3); p.rect('black', 4, 14, 4, 4, 1); p.dot('lamp', 3, 16, 5)
    p.rect('iron', 3, 8, 4, 2, 3); p.rect('iron', 3, 22, 4, 2, 3)
    line(p, 'lamp', 2, 23, 3, 26, 2, 29, 4, 30, 7)
    return p.edge()


def door_charge():
    """Two pale blocks taped together, a clock with red numbers, and two wires."""
    p = Pic(32)
    p.lit('tan', 4, 7, 27, 7, 27, 27, 4, 27); p.rect('tan', 4, 5, 8, 22, 1); p.rect('tan', 0, 4, 17, 24, 1); p.rect('tan', 3, 4, 18, 24, 1); p.rect('tan', 1, 26, 8, 2, 19)
    for x in (7, 21): p.rect('black', 2, x, 6, 4, 22); p.rect('black', 3, x, 6, 1, 22); p.rect('black', 4, x, 6, 4, 1)
    p.rect('iron', 2, 9, 11, 14, 11); p.rect('iron', 4, 9, 11, 14, 1); p.rect('iron', 1, 22, 12, 1, 10); p.rect('black', 0, 11, 13, 10, 5)
    for x, a in ((12, '111101101111'), (17, '111001010010')):
        for i, c in enumerate(a):
            if c == '1': p.dot('lamp', 3, x + i % 3, 13 + i // 3)
    p.rect('slime', 3, 11, 19, 2, 2); p.rect('lamp', 2, 15, 19, 2, 2); p.rect('yellow', 3, 19, 19, 2, 2)
    line(p, 'lamp', 3, 12, 10, 12, 4, 17, 3, 18, 6); line(p, 'blue', 4, 19, 10, 20, 4, 25, 4, 25, 9)
    return p.edge()


def grappling_hook():
    """Three claws on a ring, and a coil of rope."""
    p = Pic(32)
    line(p, 'ash', 3, 17, 14, 13, 18, 12, 20, wide=2)
    p.ball('ash', 9.5, 22.5, 8.5, 7.5); p.ball('leather', 9.5, 22.5, 3.4, 2.8)
    for (x, y), (pal, t) in list(p.p.items()):
        if pal == 'ash' and y > 15 and int(math.hypot((x - 9) * .88, y - 22) * 1.0) % 2: p.dot(pal, max(0, t - 2), x, y)
    for (x, y) in [q for q in p.p if p.p[q][0] == 'leather']: del p.p[x, y]
    line(p, 'iron', 4, 17, 14, 22, 9, wide=3)
    line(p, 'steel', 3, 22, 9, 17, 3, 12, 3, 9, 7, wide=2); line(p, 'steel', 3, 23, 10, 29, 15, 29, 19, 25, 22, wide=2); line(p, 'steel', 4, 23, 8, 28, 3, 29, 1, wide=2)
    line(p, 'steel', 4, 9, 7, 9, 9); line(p, 'steel', 4, 25, 22, 23, 22); p.ball('iron', 23, 9, 2.5, 2.5)
    return p.edge()


def ammo_box():
    """Green steel with its lid open and rows of rounds in it."""
    p = Pic(32)
    p.lit('olive', 5, 3, 26, 3, 27, 9, 4, 9); p.rect('olive', 1, 6, 5, 20, 3); p.rect('iron', 3, 12, 1, 8, 1); p.rect('iron', 3, 12, 1, 1, 2); p.rect('iron', 3, 19, 1, 1, 2)
    p.rect('black', 0, 4, 10, 24, 5)
    for x in range(5, 27, 3): p.rect('gold', 3, x, 11, 2, 4); p.rect('gold', 1, x + 1, 11, 1, 4); p.rect('orange', 3, x, 9, 2, 2); p.dot('orange', 4, x, 9)
    p.lit('olive', 3, 14, 28, 14, 28, 29, 3, 29); p.rect('olive', 4, 3, 14, 26, 1); p.rect('olive', 3, 3, 15, 1, 14); p.rect('olive', 1, 27, 15, 2, 14)
    p.rect('olive', 1, 5, 17, 21, 1); p.rect('olive', 1, 5, 27, 21, 1)
    p.rect('iron', 3, 14, 13, 4, 5); p.rect('iron', 4, 14, 13, 4, 1); p.rect('iron', 1, 14, 17, 4, 1)
    for x in (7, 11, 15, 19, 23): p.rect('yellow', 3, x, 21, 2, 4); p.dot('yellow', 4, x, 20); p.rect('yellow', 1, x, 25, 2, 1)
    return p.edge()


# ------------------------------------------------------------------ from the Stone Age Mod

def bola():
    """Three round stones on cords that meet in a knot."""
    p = Pic(32)
    for x, y in ((7, 8), (24, 7), (18, 25)): line(p, 'leather', 4, 15, 15, (x + 15) // 2 + 1, (y + 15) // 2 - 1, x, y, wide=2)
    p.ball('leather', 15.5, 15.5, 2.6, 2.6)
    for x, y in ((7, 8), (24, 7), (18, 25)):
        p.ball('stone', x, y, 5.4, 5.2)
        line(p, 'leather', 3, x - 5, y, x + 4, y); line(p, 'leather', 2, x, y - 5, x, y + 4)
    return p.edge()


def stakes():
    """Three sharp stakes that lean outward, tied to a log."""
    p = Pic(32)
    for a, b in ((4, 0), (13, 1), (22, 0)):
        for i in range(26):
            x, y = a + 5 - i * .2, 4 + b + i
            w = 1 if i < 2 else 2 if i < 4 else 3 if i < 6 else 4
            for j in range(w): p.dot('ash' if i < 8 else 'wood', (3, 4, 2, 1)[j] if w == 4 else 4 - j, x + j - w / 2, y)
    p.tube('wood', 1, 19, 30, 5)
    for a in (5, 14, 23): p.rect('cord', 3, a, 18, 4, 7); p.rect('cord', 1, a, 20, 4, 1); p.rect('cord', 1, a, 23, 4, 1); p.rect('cord', 1, a + 3, 18, 1, 7)
    return p.edge()


def snare():
    """A bent stick, and a loop of rope that waits on the ground."""
    p = Pic(32)
    line(p, 'wood', 4, 5, 28, 5, 14, 8, 7, 14, 4, 20, 6, wide=3); p.rect('wood', 1, 4, 28, 5, 1)
    line(p, 'cord', 4, 21, 7, 21, 17, wide=2)
    for i in range(0, 720):
        a = math.radians(i / 2)
        for r in (0, 1): p.dot('cord', (4 if math.sin(a) < 0 else 2) - r + (1 if i // 2 % 30 < 12 else 0), 20.5 + (9 - r) * math.cos(a), 22.5 + (5.6 - r) * math.sin(a))
    p.rect('cord', 4, 20, 15, 4, 3); p.rect('cord', 2, 20, 17, 4, 1); p.rect('cord', 3, 4, 14, 4, 2); p.rect('cord', 1, 4, 16, 4, 1)
    return p.edge()


def parachute():
    """A round one, in panels, open above its pack."""
    p = Pic(32)
    p.ball('red', 16, 13.5, 15, 12)
    for q in [q for q in p.p if p.p[q][0] == 'red' and q[1] > 13 - (1 if q[0] % 7 in (2, 3, 4) else 0)]: del p.p[q]
    for (x, y), (pal, t) in list(p.p.items()):
        if pal == 'red':
            u = (x + .5 - 16) / max(1, 15 * math.sqrt(max(.01, 1 - ((y + .5 - 13.5) / 12) ** 2)))
            if int((u + 1) * 3.5) % 2: p.dot('white', t, x, y)
    for x, to in ((2, 12), (10, 14), (21, 17), (29, 19)): line(p, 'cord', 4, x, 13, to, 23)
    p.lit('olive', 11, 23, 20, 23, 21, 30, 10, 30); p.rect('black', 2, 13, 23, 1, 7); p.rect('black', 2, 18, 23, 1, 7); p.rect('gold', 3, 13, 26, 1, 1); p.rect('gold', 3, 18, 26, 1, 1)
    return p.edge()


def rabbit_snare():
    """A small loop of cord between two pegs, and a carrot in it."""
    p = Pic(32)
    for x in (4, 25):
        p.can('wood', x, 9, 3, 19); p.rect('ash', 3, x, 7, 3, 3); p.dot('ash', 4, x + 1, 6)
    line(p, 'cord', 4, 6, 11, 16, 12, 25, 11); p.rect('cord', 3, 4, 10, 3, 3); p.rect('cord', 3, 25, 10, 3, 3)
    for i in range(720):
        a = math.radians(i / 2)
        for r in (0, 1): p.dot('cord', (4 if math.sin(a) < 0 else 3) - r, 15.5 + (6.2 - r) * math.cos(a), 19 + (6.2 - r) * math.sin(a))
    p.rect('cord', 4, 14, 11, 3, 3)
    line(p, 'orange', 4, 12, 28, 18, 22, wide=3); p.rect('orange', 3, 16, 21, 4, 3); p.rect('green', 3, 19, 18, 2, 3); p.rect('green', 4, 20, 20, 3, 1)
    return p.edge()


def deadfall():
    """A heavy flat rock, held up by a stick with bait on it."""
    p = Pic(32)
    p.tube('wood', 9, 23, 17, 3); p.can('wood', 20, 10, 3, 18); p.can('ash', 11, 22, 3, 5); p.ball('red', 10.5, 23.5, 3, 2.6); p.rect('white', 3, 5, 23, 4, 2)
    p.poly('stone', 2, 2, 23, 1, 17, 22, 3, 28, 4, 30, 9, 28, 12)
    for x in range(32):
        on = [y for y in range(32) if p.p.get((x, y), ('',))[0] == 'stone']
        for y in on:
            f = (y - on[0]) / max(1, len(on) - 1)
            p.dot('stone', 4 if y == on[0] else 3 if f < .4 else 1 if f > .75 else 2, x, y)
    line(p, 'stone', 1, 11, 14, 14, 15, 15, 18); line(p, 'stone', 1, 21, 6, 22, 9, 25, 10)
    for x, y in ((6, 15), (7, 15), (17, 8), (18, 8), (19, 7)): p.dot('green', 3, x, y); p.dot('green', 2, x, y + 1)
    p.rect('green', 2, 1, 29, 30, 1); p.rect('leather', 2, 1, 30, 30, 1)
    return p.edge()


def pit_cover():
    """Thin sticks laid across a hole, with leaves to hide it. One corner is still open."""
    p = Pic(32)
    p.rect('leather', 1, 2, 2, 28, 28); p.rect('black', 0, 5, 5, 22, 22)
    for y in (7, 13, 19, 25): p.tube('ash', 2, y, 28, 2)
    for x in (7, 13, 19, 25): p.can('wood', x, 2, 2, 28)
    for i in range(64):
        x, y = i * 13 % 27 + 1, i * 13 // 27 * 27 // 31 + (i * 7) % 3 + 1
        if x + y > 42 or i % 9 == 4: continue
        g = 'green' if i % 4 else 'olive'
        p.rect(g, 2, x, y, 4, 3); p.rect(g, 4 if i % 3 else 3, x, y, 3, 1); p.dot(g, 1, x + 3, y + 2); p.dot(g, 1, x + 1, y + 1)
    return p.edge()


def dart():
    """A needle, a small tube of medicine, and a pink tuft."""
    def f(s, k):
        a = abs(k)
        if 33 <= s <= 44 and a <= .6: return 'steel', 4
        if 18 <= s <= 32 and a <= 2.2: return ('clear', 4 if k < -.6 else 2) if 21 <= s <= 29 else ('iron', 4 if k < 0 else 2)
        if 5 <= s <= 17 and a <= 1 + (17 - s) * .42: return 'pink', 4 if k < -1 else 3 if (int(s) + int(a)) % 3 else 1
    p = slant(f)
    return p


def claw():
    """What flies on the end of the rope."""
    def f(s, k):
        a = abs(k)
        if 8 <= s <= 34 and a <= 1.6: return 'iron', 4 if k < 0 else 2
        if 28 <= s <= 36 and a <= 3: return 'iron', 3 if k < 0 else 1
        if a <= 13 and abs(s - (36 - (a / 6.2) ** 2 * 2.6)) <= 1.8: return 'steel', 4 if s > 35 - (a / 6.2) ** 2 * 2.6 else 2
        if 11 < a <= 14 and 22 <= s <= 28: return 'steel', 3
    return slant(f)


# ------------------------------------------------------------------ worn, and on the blocks

def worn(what):
    """What the armor looks like on somebody: 64 by 32, laid out as the game's own."""
    im = Image.new('RGBA', (64, 32))
    r = random.Random(7)
    def box(pal, x, y, w, h, t=2, rough=True):
        for i in range(w):
            for j in range(h):
                k = 3 if j == 0 else 1 if j == h - 1 and h > 2 else t + (r.random() < .2) - (r.random() < .15) if rough else t
                im.putpixel((x + i, y + j), PAL[pal][max(0, min(4, k))] + (255,))
    if what == 'bulletproof_vest':
        for x in (20, 32): box('olive', x, 20, 8, 11)
        for x in (16, 28): box('black', x, 24, 4, 6)
        box('olive', 20, 16, 8, 4); box('black', 28, 16, 8, 4, 1)
        for x in (20, 26, 32, 38): box('black', x, 20, 2, 3); box('black', x, 16 if x < 30 else 20, 2, 3)
        box('black', 23, 20, 2, 1)
        for x in (20, 23, 26): box('tan', x, 26, 2, 4)
        box('olive', 21, 23, 6, 2, 1); box('olive', 33, 23, 6, 5, 1); box('black', 20, 30, 20, 1, 1); box('black', 16, 30, 4, 1, 1)
    elif what == 'combat_helmet':
        box('olive', 8, 0, 8, 8, 3)
        for x, h in ((0, 6), (8, 3), (16, 6), (24, 5)): box('olive', x, 8, 8, h)
        box('black', 11, 8, 2, 2); box('black', 1, 10, 5, 1); box('black', 18, 10, 5, 1)
        for x in (6, 17): box('leather', x, 14, 1, 2, 3, False)
        box('leather', 8, 15, 8, 1, 3, False)
    elif what == 'night_vision_goggles':
        for ox in (0, 32):
            if not ox:
                box('leather', 0, 10, 32, 1, 3, False); box('leather', 11, 0, 2, 8, 3, False); box('leather', 11, 8, 2, 2, 3, False)
            box('black', ox + 8, 11, 8, 3); box('iron', ox + 9, 10, 2, 1); box('iron', ox + 13, 10, 2, 1)
            for x in (9, 13):
                for y in (11, 12, 13):
                    for i in (0, 1): im.putpixel((ox + x + i, y), PAL['night'][4 if (y, i) == (11, 0) else 3 if y < 13 else 2] + (255,))
            box('black', ox + 6, 11, 2, 2); box('black', ox + 16, 11, 2, 2)
    return im


def skin(pal, how='noise'):
    """One side of a box: 16 by 16."""
    im, r = Image.new('RGBA', (16, 16)), random.Random(pal)
    for x in range(16):
        for y in range(16):
            if how == 'clear': im.putpixel((x, y), PAL['clear'][4 if (x + y) % 11 in (0, 1) else 3] + ((150 if (x + y) % 11 in (0, 1) else 84),)); continue
            t = r.choice((2, 2, 2, 3, 1)) if how == 'noise' else (3, 2, 2, 1)[(x + r.randrange(2)) % 4] if how == 'grain' else (4, 3, 1)[(x + y) % 3] if how == 'twist' else 3 if (x * 5 + y * 3) % 7 < 3 else r.choice((1, 2, 2, 4))
            im.putpixel((x, y), PAL[pal][t] + (255,))
    return im


SKINS = dict(x_wood=skin('ash', 'grain'), x_bark=skin('wood', 'grain'), x_rope=skin('cord', 'twist'), x_rock=skin('stone'), x_leaf=skin('green', 'leaf'), x_olive=skin('olive'), x_black=skin('black'), x_carrot=skin('orange'), x_clear=skin('clear', 'clear'))
MORE = dict(tactical_crossbow_empty=crossbow(False), tranquilizer_dart=dart(), grapple_claw=claw())
ARMOR = dict(bulletproof_vest=vest(), combat_helmet=helmet(), riot_shield=riot_shield(), night_vision_goggles=night_vision())
WEAPONS = dict(tactical_crossbow=crossbow(), taser=taser(), tranquilizer_gun=tranquilizer_gun(), bola=bola(), mortar=mortar(), claymore=claymore(), c4_door_charge=door_charge(),
    deadfall=deadfall(), snare=snare(), rabbit_snare=rabbit_snare(), pit_cover=pit_cover(), stakes=stakes())
TOOLS = dict(sniper_turret=sniper_turret(), machine_gun_turret=machine_gun_turret(), grappling_hook=grappling_hook(), parachute=parachute(), ammo_box=ammo_box())


def sheet(out, groups, cols=6, big=256):
    """Rows of cards, every picture in the middle of its own."""
    font = lambda s: ImageFont.truetype('C:/Windows/Fonts/ARLRDBD.TTF', s)
    cw, ch, at, y = big + 26, big + 62, [], 14
    for t, g in groups:
        at.append((t, y)); y += 56
        n = list(g.items())
        for i in range(0, len(n), cols):
            at += [(m, y, 20 + j * cw, p) for j, (m, p) in enumerate(n[i:i + cols])]
            y += ch
    im = Image.new('RGB', (cols * cw + 34, y + 10), (43, 46, 54))
    d = ImageDraw.Draw(im)
    for a in at:
        if len(a) == 2:
            d.text((26, a[1] + 6), a[0], font=font(32), fill=(255, 221, 40)); continue
        n, y, x, p = a
        d.rounded_rectangle((x + 4, y, x + cw - 6, y + ch - 10), 12, fill=(98, 104, 116))
        q = p.image()
        q = q.crop(q.getbbox())
        z = big // p.n
        q = q.resize((q.width * z, q.height * z), 0)
        im.paste(q, (x + (cw - q.width) // 2, y + 6 + (big - q.height) // 2), q)
        d.text((x + 16, y + big + 16), n.replace('_', ' ').title(), font=font(20), fill=(255, 255, 255))
    im.save(out)


if __name__ == '__main__':
    sheet(sys.argv[1], [('Weapons and traps', WEAPONS), ('Armor', ARMOR), ('Turrets and tools', TOOLS)], cols=4)
