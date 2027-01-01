"""The old harbour, 06:04. Original looping scores for Last Train 2.0.

    python3 scripts/bell-score.py [harbor | leviathan]

The two pieces share the ship's bell and answer it in different metres.
Use the same in-house instruments, mastering and gapless MP3 export as score.py.
"""

from functools import lru_cache
import sys
import numpy as np
from score import CIRCLE, RATE, Song, eq, rise, unit


@lru_cache(maxsize=24)
def bell(midi):
    """Partial bank with slowly beating pairs, a low hum and a short clapper."""
    rng = np.random.default_rng(midi + 1304)
    t = np.arange(round(RATE * 4.3)) / RATE
    frequency = 440 * 2 ** ((midi - 69) / 12)
    bank = ((.499, .35, 1.13), (1, 1, .98), (1.198, .092, 3.65),
            (1.502, .32, 1.74), (2.002, .43, 2.3), (2.684, .22, 3.65),
            (3.994, .125, 5.04), (5.482, .10, 8.35), (6.81, .08, 10.1))
    result = np.zeros_like(t)
    for ratio, level, damping in bank:
        freq = frequency * ratio
        if freq > RATE * .43:
            continue
        angle = CIRCLE * freq * t + rng.random() * CIRCLE
        pair = np.sin(angle) + .59 * np.sin(angle + t * CIRCLE * (.54 + ratio * .46))
        result += pair * level * np.exp(-t * damping)
    hit = eq(rng.normal(size=len(t)), [700, 7150], 'bandpass')
    result += hit * np.exp(-t * 102) * .41
    return unit(result * rise(t, 5) * np.minimum(1, (t[-1] - t) * 2.4)).astype('f')


def peal(s, t, key, gain, side):
    s.send(bell(key), t, gain, side, .69, .24)


# Bass, then four independent string desks arranged low to high.
Bm = (35, 50, 54, 59, 66)
G9 = (31, 50, 55, 59, 69)
Ds = (42, 50, 57, 62, 64)
A = (33, 52, 57, 61, 64)
Em = (40, 52, 55, 59, 66)
D = (38, 50, 54, 57, 64)
G = (31, 50, 55, 59, 62)
F7 = (30, 49, 54, 58, 64)
Cs = (36, 48, 55, 60, 64)
Fs = (30, 49, 54, 59, 64)
BmA = (33, 50, 54, 59, 62)
E = (40, 52, 56, 59, 64)


def sea(s, t, chord, strength):
    for i, n in enumerate(chord[1:]):
        pan = (-.49, .25, -.18, .61)[i]
        s.n('pad', n, t + .015 * i, s.beats, strength * (1 - i * .083), pan, .43)
    s.n('bow', chord[1] - 12, t, s.beats * .89, strength * .72, .31, .46)


def harbor():
    # Two long swells per bar. A lone reed calls across the bay,
    # the dock answers in horns, then both ride the same departing train.
    s = Song('harbor', 174, 32, beats=6, warm=.232)
    phrases = [
        (Bm, (0, 66, 71, 73, 0, 69)), (G9, (74, 0, 0, 71, 0, 66)),
        (Ds, (64, 0, 66, 69, 0, 73)), (A, (71, 0, 69, 64, 0, 0)),
        (Em, (0, 64, 66, 71, 0, 74)), (G, (79, 0, 0, 78, 74, 71)),
        (BmA, (73, 0, 69, 66, 0, 62)), (F7, (64, 0, 0, 70, 0, 73)),
        (G, (74, 0, 78, 79, 0, 0)), (D, (0, 76, 74, 69, 0, 66)),
        (Em, (67, 0, 71, 78, 0, 76)), (Bm, (74, 0, 0, 0, 73, 74)),
        (G9, (81, 0, 0, 79, 0, 74)), (A, (76, 0, 73, 69, 0, 64)),
        (Fs, (66, 0, 0, 71, 0, 69)), (F7, (70, 0, 0, 0, 0, 0)),
        (Em, (0, 0, 83, 79, 0, 78)), (Bm, (74, 0, 0, 0, 0, 0)),
        (G9, (0, 0, 81, 78, 0, 76)), (D, (74, 0, 0, 0, 0, 0)),
        (Cs, (0, 67, 72, 76, 0, 71)), (Em, (74, 0, 71, 67, 0, 64)),
        (A, (64, 0, 69, 73, 0, 76)), (F7, (73, 0, 0, 82, 0, 85)),
        (Bm, (86, 0, 0, 83, 0, 78)), (G9, (81, 0, 79, 74, 0, 71)),
        (D, (69, 0, 73, 78, 0, 76)), (A, (73, 0, 0, 0, 69, 73)),
        (G, (79, 0, 78, 74, 0, 71)), (Em, (76, 0, 0, 71, 67, 64)),
        (Fs, (66, 0, 0, 71, 0, 73)), (F7, (70, 0, 0, 0, 0, 0)),
    ]
    for j, (ch, melody) in enumerate(phrases):
        t, low = j * 6, ch[0]
        distant = 16 <= j <= 19
        drive = .38 if distant else .67 if j < 4 else .88 if j < 8 or j == 31 else 1
        sea(s, t, ch, .139 if distant else .121)
        s.n('bass', low, t, 2.55, .31 * (.6 + drive * .4))
        s.n('bass', low + 12 if j % 2 else low, t + 3, 1.82, .219 * drive)
        if j % 4 == 0:
            peal(s, t, ch[2] + 12, .29, -.25)
            s.hit('ride', t, drive * .24, j, -.5)
        if j % 8 == 7:
            s.hit('swell', t + 6 - 2.99 / s.q, .27, j, .47)
        if distant:
            s.theme('glass', j, melody, 1, .26, -.12, .59, .31)
            s.n('reed', ch[3] + 12, t + .03, 4.75, .148, .28, .57)
            peal(s, t + 3, ch[4], .21, .54)
        else:
            s.theme('reed' if j < 8 else 'bow', j, melody, 1, .257, -.16, .41, .13)
            if j >= 8:
                s.theme('horn', j, melody, 1, .208, .21, .35, .06, -12)
            if j >= 24:
                s.n('bow', ch[4], t, 2.94, .15, .59, .51)
                s.n('bow', ch[3], t + 3, 2.78, .15, .64, .54)
        for i, v in enumerate((1, 2, 4, 3, 4, 2) if j % 2 else (2, 3, 4, 1, 3, 4)):
            s.n('felt', ch[v] + (12 if i in (1, 4, 5) else 0), t + i + .026,
                .94, (.147 if i % 3 else .213), -.52 if i % 2 else .49, .42, .115)
            if not distant:
                key = ch[(1, 2, 1, 3, 1, 2)[i]]
                s.n('bow', key, t + i, .46 if i % 3 else .66, drive * .15, -.35)
                s.hit('hat', t + i + .03, .092 * drive, i, .46)
        if distant:
            s.hit('tom', t + 3, .155, 2, .12)
            continue
        s.hit('kick', t, drive * .47)
        s.hit('tom', t + 3, drive * .39, 1, -.23)
        s.hit('air', t + 3.02, drive * .43, 1, -.37)
        s.hit('rim', t + 4.5, .082 * drive, 2, .61)
        if j >= 4:
            s.hit('kick', t + (5 if j % 2 else 2.5), drive * .26)
            s.hit('snare', t + 3.03, drive * .174)
            s.hit('iron', t + 1.52, drive * .13, j, -.58)
        if j % 4 == 3:
            for i, v in enumerate((.18, .14, .246, .31)):
                s.hit('tom', t + 4 + i / 2, v * drive, 2 - i // 2, .37 - .21 * i)
    s.render()


def leviathan():
    # A two-bar 3+3+2 reply in the low voices. The original harbour call
    # appears twice above the last quarter, first backwards, then in brass.
    s = Song('leviathan', 156, 32, warm=.21)
    changes = [
        Bm, Bm, Cs, F7, Bm, G, Em, Fs,
        Bm, Cs, BmA, F7, G, E, Cs, F7,
        Em, Cs, G, D, Em, Bm, Fs, F7,
        Bm, G9, Ds, A, Cs, Em, Fs, F7,
    ]
    answers = [
        (66, 0, 0, 62, 0, 59, 0, 54), (60, 0, 0, 0, 59, 0, 0, 0),
        (55, 0, 60, 67, 0, 64, 0, 60), (61, 0, 0, 58, 0, 0, 54, 0),
        (71, 0, 0, 66, 0, 62, 0, 59), (67, 0, 0, 0, 71, 0, 74, 0),
        (76, 0, 0, 71, 67, 0, 64, 0), (66, 0, 0, 0, 0, 0, 0, 0),
        (0, 66, 71, 74, 0, 0, 0, 78), (79, 0, 0, 72, 0, 0, 71, 0),
        (69, 0, 0, 73, 0, 74, 0, 0), (70, 0, 66, 61, 0, 64, 0, 0),
        (67, 0, 0, 0, 74, 0, 0, 78), (76, 0, 0, 71, 0, 68, 0, 64),
        (67, 0, 0, 72, 0, 76, 0, 0), (73, 0, 70, 0, 0, 0, 0, 0),
        (0, 71, 67, 64, 0, 0, 0, 0), (0, 0, 0, 0, 67, 0, 0, 0),
        (0, 79, 74, 71, 0, 0, 0, 0), (0, 0, 0, 0, 69, 0, 0, 0),
        (76, 0, 0, 78, 0, 79, 0, 0), (78, 0, 0, 74, 0, 71, 0, 0),
        (73, 0, 0, 71, 0, 0, 66, 0), (70, 0, 0, 0, 0, 0, 0, 0),
        (0, 69, 73, 0, 71, 0, 66, 0), (74, 0, 0, 79, 0, 0, 78, 0),
        (0, 66, 71, 0, 73, 0, 69, 0), (76, 0, 0, 73, 0, 0, 69, 0),
        (72, 0, 0, 79, 0, 0, 83, 0), (81, 0, 79, 76, 0, 0, 71, 0),
        (73, 0, 0, 71, 0, 0, 69, 0), (70, 0, 0, 66, 0, 0, 0, 0),
    ]
    for j, (ch, notes) in enumerate(zip(changes, answers)):
        t, low = 4 * j, ch[0]
        mirror = 16 <= j < 20
        power = .58 if mirror else 1.1 if j >= 24 else 1
        sea(s, t, ch, .098 if not mirror else .146)
        if j % 2 == 0:
            peal(s, t, ch[1], .31, -.36)
            s.hit('anvil', t, .28, j, .17)
        if j % 4 == 0:
            s.hit('ride', t, power * .34, j, -.42)
        if j % 8 == 7:
            s.hit('swell', t + 4 - 2.97 / s.q, .341, j, -.37)
        if mirror:
            s.theme('glass', j, notes, .5, .32, .37, .58, .4)
            s.n('reed', ch[2] + 12, t + .08, 3.76, .182, -.33, .56, .19)
            s.n('bass', low, t, 3.55, .236)
            s.hit('kick', t, .34)
            peal(s, t + 2.48, ch[4] + 12, .23, -.47)
            continue
        s.theme('horn', j, notes, .5, .306, .1, .39, .09)
        if j >= 8:
            s.theme('bow', j, notes, .5, .164, -.29, .46, .09, 12 if 20 <= j < 24 else 0)
        for i, v in enumerate((1, 2, 3, 1, 4, 2, 3, 2)):
            hit = i in (0, 3, 6)
            s.n('bow', ch[v], t + i * .5, .31 if hit else .22, .201 if hit else .15, -.5)
            s.n('pulse', ch[1] - 12 if hit else ch[2], t + i * .5, .19, .153 if hit else .106, .42)
            if hit:
                s.n('bass', low, t + i * .5, .71, .315)
                s.hit('tom', t + i * .5, .332, i // 3, i * .14 - .42)
            else:
                s.hit('hat', t + i * .5 + .019, .098, i, .58)
            if j >= 24 and i % 2:
                s.n('pluck', ch[v] + 12, t + i * .5 + .25, .24, .114, .59, .27)
        s.hit('kick', t, .48)
        s.hit('kick', t + (2.5 if j % 2 else 1.5), .347)
        s.hit('snare', t + 2.01, .274)
        s.hit('iron', t + 2, .225, 1, -.49)
        s.hit('air', t + 2.01, .375, j, .5)
        if j % 4 == 3:
            for n in range(4):
                s.hit('tom', t + 3 + n * .25, .21 + .03 * n, 2 - n // 2, .52 - n * .26)
    s.render()


if __name__ == '__main__':
    for name in sys.argv[1:] or ['harbor', 'leviathan']:
        {'harbor': harbor, 'leviathan': leviathan}[name]()
