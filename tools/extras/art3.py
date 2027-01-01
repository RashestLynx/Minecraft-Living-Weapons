"""The knights' weapons: longsword, flanged mace and halberd. They came to the Stone Age Mod first. Drawn along the slant like the others:
s goes from the end of the handle to the tip, k across it. python tools/extras/art3.py sheet.png shows them."""
import art
from art import round_, slant


def longsword(s, k):
    """A blade with two edges and a groove, a straight crossguard that gets wider at its ends, room for two hands, a round pommel."""
    a = abs(k)
    if (s - 2.6) ** 2 + k * k <= 3.4 ** 2:
        if (s - 2.6) ** 2 + k * k <= 1.3: return 'gold', 3
        return 'steel', 4 if k < -1.5 else 2 if k < 1.5 else 1
    if 6 <= s <= 17 and a <= (2.1 if s in (11, 12) else 1.6):
        if s in (11, 12): return 'iron', 3 if k < 0 else 1
        return 'leather', max(1, round_(k, 2) + (1 if (s + k) % 4 < 2 else 0))
    if a <= 11 and abs(s - 19) <= (2 if a >= 9 else 1): return 'steel', 4 if s > 19 else 3 if s == 19 else 1
    if 21 <= s <= 63:
        w = 3.2 - (s - 21) * .018 if s < 54 else 2.6 * (63.4 - s) / 9.4
        if a <= w:
            if a < .8 and s < 46: return 'iron', 1
            if a < 1.8 and s < 46: return 'steel', 1 if k > 0 else 2
            return 'steel', 4 if k < 0 else 2


def flanged_mace(s, k):
    """Steel ribs, each with a point, stand around the head with gaps between them. All of it is metal but the grip."""
    a = abs(k)
    if 32 <= s <= 55:
        # How far a rib stands out: a short slope, a straight edge, and a nick under each corner
        w = 4 + (s - 32) * .9 if s < 37 else 8.6 if s <= 48 else 8.6 - (s - 48) * .85
        if 41 <= s <= 43: w = 6.2
        if a <= 1.2: return 'steel', 4 if k < .5 else 2
        if a <= 2.4: return 'iron', 0
        if a <= min(w, 4.6): return 'steel', 3 if k < 0 else 2
        if a <= 5.6 and w > 6: return 'iron', 0
        if a <= w: return 'steel', 4 if k < 0 else 3 if a > w - 1.5 else 1
    if 56 <= s <= 62 and a <= (62.6 - s) * .45: return 'steel', 4 if k < 0 else 2
    if 30 <= s <= 31 and a <= 3.2: return 'steel', 4 if s == 31 else 2 if k < 1 else 1
    if 17 <= s <= 18 and a <= 4.2: return 'steel', 4 if s == 18 and k < 2 else 2
    if 19 <= s <= 29 and a <= 1.8: return 'steel', 3 if k < -.5 else 2 if k < .9 else 1
    if 4 <= s <= 16 and a <= 1.7: return 'leather', max(1, round_(k, 2) + (1 if (s + k) % 5 < 2 else 0))
    if 0 <= s <= 3 and a <= 3 - (s == 0): return 'steel', 4 if k < -1 else 2 if k < 1.5 else 1


def halberd(s, k):
    """A spike as long as a hand, an axe blade that leans down, a beak on its back, and bands of steel down the shaft."""
    a, c = abs(k), 41
    # The axe
    if 3 <= k <= 15:
        t = (k - 3) / 12
        top, low = c + 3.4 + 3.2 * t ** 1.5, c - 3.4 - 7.5 * t ** 1.3
        edge = 14.4 - ((s - c + 2) / 9) ** 2 * 1.6
        if low <= s <= top and k <= edge:
            if k > edge - 1.6: return 'steel', 4
            if k > edge - 3.2: return 'steel', 3
            if (k - 6.6) ** 2 + (s - c) ** 2 <= 1.3: return 'iron', 0
            return 'steel', 2 if s > c - 3 else 1
    # The beak
    if -12.5 <= k <= -3:
        t = (-k - 3) / 9.5
        m = c + 1 - t * t * 5.5
        if abs(s - m) <= 3.2 * (1 - t) + .7: return 'steel', 4 if s > m + .6 else 2
    if abs(s - c) <= 5 and a <= 3: return 'iron', 4 if k <= -2 else 2 if k < 2 else 1
    if 47 <= s <= 48 and a <= 2.6: return 'steel', 3 if k < 0 else 1
    if 49 <= s <= 63:
        w = 2.3 if s < 53 else 2.3 * (63.6 - s) / 10.6
        if a <= w: return 'steel', 4 if k < 0 else 2
    if 0 <= s <= 35 and a <= 1.6:
        if s <= 2: return 'iron', 3 if k < 0 else 1
        if s >= 24: return ('steel', 1 if (s - 24) % 5 == 2 else 3) if a < .8 else ('ash', round_(k, 1.6))
        return 'ash', max(1, round_(k, 1.6))


KNIGHTS = dict(longsword=slant(longsword), flanged_mace=slant(flanged_mace), halberd=slant(halberd))
art.WEAPONS.update(KNIGHTS)

if __name__ == '__main__':
    import sys
    from art2 import sheet
    sheet(sys.argv[1], [('New weapons', KNIGHTS)], cols=3)
