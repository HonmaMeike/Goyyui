"""Legendary workshop pieces. Bake from the same enamel and lamp materials
as the chassis. The interface uses small transparent stills of these rigs.
"""

from math import cos, sin, tau
from metal import (
    Part,
    lamp,
    hoop,
    rail,
    rotor,
    ellipsoid,
    iron,
    graphite,
    steel,
    ivory,
    white,
    black,
    red,
    vermilion,
    brass,
    bronze,
    honey,
    cyan,
    ice,
)

jet = "10182b"
gold = "ffc24c"
glow = "fff08a"
mint = "21ffc6"
ruby = "ff3c35"
coral = "ff7d3b"
pink = "ff46e0"
plum = "6e3ab6"
violet = "ac6bff"
sea = "174497"
teal = "0f7197"
jade = "46ffc1"
lemon = "fffcce"
navy = "25345d"


def ring(b, color, z, r, w, d=0.12, n=24):
    hoop(b, color, (0, 0, z), r, w, d, n, "z")


def vanes(b, color, n, z, r, size, twist=0):
    for i in range(n):
        a = tau * i / n
        b.box(color, (r * cos(a), r * sin(a), z), size, 0.035, rz=a + twist)


def chain(b, l):
    # A tilted feed wheel and visible cartridges rising out of a steel belt.
    drum = rotor(b, (-0.12, -0.08, -0.14), "z", -0.84)
    dl = lamp(drum)
    drum.z(graphite, 0, 0, 0, 0.93, 0.7, 16)
    ring(drum, gold, 0.37, 0.72, 0.15)
    ring(dl, coral, 0.49, 0.58, 0.074)
    drum.z(iron, 0, 0, 0.51, 0.4, 0.36, 8)
    drum.z(honey, 0, 0, 0.69, 0.32, 0.16, 6)
    drum.z(black, 0, 0, 0.78, 0.17, 0.08, 6)
    dl.z(glow, 0, 0, 0.88, 0.095, 0.16, 6)
    vanes(drum, iron, 11, -0.07, 0.91, (0.33, 0.37, 0.81))
    for i in range(7):
        a = 0.93 + i * 0.342
        x, y = 1.19 * cos(a), 1.02 * sin(a)
        center = (x - 0.11, y - 0.33, 0.48 - 0.14 * i)
        dx, dy, dz = center

        def rod(color, h1, h2, r, r2=None, lit=False):
            dest = l if lit else b
            dest.pipe(color, (dx + h1 * 0.42, dy + h1, dz), (dx + h2 * 0.42, dy + h2, dz), r, 12, r2)

        rod(bronze, -0.64, 0.22, 0.181)
        rod(gold, -0.52, 0.15, 0.185)
        rod(glow, -0.58, -0.51, 0.19, lit=True)
        rod(honey, 0.13, 0.26, 0.184, 0.137)
        rod(vermilion, 0.26, 0.49, 0.139, 0.06)
        rod(glow, 0.49, 0.535, 0.061, 0.005, True)
        rod(graphite, -0.25, -0.08, 0.2)
    b.box(iron, (0.44, -0.56, 0.24), (1.02, 0.43, 0.76), 0.083, rz=0.33)
    b.box(bronze, (0.44, -0.64, 0.47), (1.04, 0.21, 0.49), 0.044, rz=0.33)
    b.box(brass, (0.48, -0.75, 0.57), (1.09, 0.21, 0.33), 0.065, rz=0.33)
    l.box(coral, (0.48, -0.75, 0.762), (0.76, 0.087, 0.068), 0.015, rz=0.33)


def core(b, l):
    # A superconducting barrel capped by a split pair of magnetic poles.
    b.z(iron, 0, 0, 0, 1.01, 0.94, 12)
    vanes(b, steel, 10, -0.13, 0.99, (0.37, 0.42, 1.01))
    ring(l, mint, 0.52, 1.03, 0.082)
    ring(b, teal, 0.65, 0.79, 0.27, 0.32)
    ring(b, brass, 0.8, 0.82, 0.078)
    ring(l, ice, 0.86, 0.65, 0.079)
    orb = rotor(b, (0, 0, 0.84), "z", 1.3)
    el = lamp(orb)
    ellipsoid(el, lemon, (0, 0, 0), (0.51, 0.51, 0.51), 8, 4)
    vanes(orb, navy, 3, 0.06, 0.61, (0.52, 0.32, 0.29), 0.27)
    vanes(el, mint, 3, 0.24, 0.61, (0.39, 0.18, 0.12), 0.27)
    for s in (-1, 1):
        b.box(iron, (s * 1.12, 0, 0.45), (0.68, 1.78, 0.91), 0.19, rz=-s * 0.16)
        b.box(ivory, (s * 1.18, 0.12, 0.56), (0.52, 1.41, 0.79), 0.13, rz=-s * 0.16)
        b.box(teal, (s * 1.23, 0.12, 0.95), (0.29, 1.03, 0.17), 0.07, rz=-s * 0.16)
        l.box(mint, (s * 1.23, 0.12, 1.04), (0.124, 0.83, 0.07), 0.02, rz=-s * 0.16)
        for sign in (-1, 1):
            rail(
                b,
                brass,
                [
                    (s * 0.27, sign * 0.85, 0.4),
                    (s * 0.68, sign * 1.21, 0.31),
                    (s * 1.1, sign * 1.0, 0.21),
                    (s * 1.1, sign * 0.68, 0.18),
                ],
                0.13,
                9,
            )


def phoenix(b, l):
    b.z(bronze, 0, -0.16, 0, 0.69, 0.58, 6)
    l.z(ruby, 0, -0.16, 0.34, 0.58, 0.18, 6)
    # Crimson turbine blades open to reveal a white-hot shield crystal.
    for s in (-1, 1):
        fin = Part("Wing", b, (0, 0, 0))
        fin.anim = ["rock", "y", s * 0.21, 3.14]
        light = lamp(fin)
        for i in range(3):
            y = 1.13 - i * 0.47
            x = 1.74 - i * 0.14
            fin.plate(
                gold if not i else vermilion,
                [
                    (s * 0.1, y - 1.03),
                    (s * 0.83, y - 0.43),
                    (s * x, y),
                    (s * (x - 0.29), y - 0.54),
                    (s * 0.14, y - 1.39),
                ],
                -0.16 + i * 0.049,
                0.32,
            )
            light.plate(
                glow if not i else coral,
                [(s * 0.37, y - 0.95), (s * (x - 0.14), y - 0.15), (s * (x - 0.33), y - 0.41)],
                0.17 + i * 0.043,
                0.057,
            )
        b.plate(red, [(0, -0.48), (s * 0.48, -0.94), (0, -1.54)], 0, 0.39)
    diamond = [(0, 1.14), (0.61, 0.13), (0.42, -0.64), (0, -1.17), (-0.42, -0.64), (-0.61, 0.13)]
    for i, (part, c, k) in enumerate(
        [(b, iron, 1), (b, gold, 0.89), (b, red, 0.76), (l, coral, 0.64), (l, glow, 0.46), (l, white, 0.22)]
    ):
        part.plate(c, [(x * k, y * k) for x, y in diamond], 0.31 + i * 0.12, 0.19)


def void(b, l):
    b.z(iron, 0, 0, -0.48, 0.81, 2.51, 14)
    for i in range(5):
        ring(b, plum, -1.69 + 0.43 * i, 0.87, 0.18, 0.22, 12)
        ring(l, pink, -1.58 + 0.43 * i, 0.86, 0.08, 0.074)
    ring(b, jet, 0.74, 0.87, 0.29, 0.63, 12)
    ring(b, violet, 1.01, 0.91, 0.16)
    ring(l, pink, 1.224, 0.702, 0.089)
    ring(l, lemon, 1.244, 0.601, 0.05)
    b.z("030119", 0, 0, 1.14, 0.56, 0.3, 24)
    spin = rotor(b, (0, 0, 0.87), "z", -1.57)
    shine = lamp(spin)
    vanes(spin, graphite, 5, 0, 1, (0.57, 0.53, 0.94), 0.35)
    vanes(spin, plum, 5, 0.38, 1, (0.53, 0.45, 0.28), 0.35)
    vanes(shine, pink, 5, 0.54, 1, (0.47, 0.13, 0.08), 0.35)
    for i in range(3):
        s = tau * i / 3
        rail(
            shine,
            violet,
            [
                (cos(s + 0.22 * n) * (0.13 + n * 0.076), sin(s + 0.22 * n) * (0.13 + n * 0.076), 0.49)
                for n in range(7)
            ],
            0.041,
        )


def clock(b, l):
    ring(b, brass, 0, 1.22, 0.098, 0.34)
    ring(l, ice, 0.13, 1.13, 0.037)
    sector = rotor(b, (0, 0, 0), "z", 0.68)
    vanes(sector, ivory, 12, 0.19, 1.12, (0.23, 0.061, 0.07))
    for s in (-1, 1):
        for i in (-1, 1):
            b.box(sea, (s * 0.91, i * 0.91, -0.09), (0.35, 0.31, 0.46), 0.066, rz=0.78)
            l.z(cyan, s * 0.91, i * 0.91, 0.2, 0.099, 0.18, 6)
        b.y(iron, 0, s * 1.06, 0.15, 0.69, 0.26, 8)
        b.y(gold, 0, s * 1.11, 0.15, 0.75, 0.078, 8)
        b.y(sea, 0, s * 1.18, 0.15, 0.59, 0.15, 8)
        l.y(ice, 0, s * 0.89, 0.16, 0.62, 0.09, 8)
        rail(b, ivory, [(s * 0.65, -0.94, 0.15), (s * 0.79, 0, 0.15), (s * 0.65, 0.94, 0.15)], 0.081)
    for i, (p, c, k, z) in enumerate(
        [(b, navy, 1, 0.15), (b, teal, 0.86, 0.39), (l, cyan, 0.73, 0.49), (l, ice, 0.6, 0.58)]
    ):
        p.plate(
            c,
            [
                (x * k, y * k)
                for x, y in [
                    (-0.58, 0.89),
                    (0.58, 0.89),
                    (0.13, 0),
                    (0.58, -0.89),
                    (-0.58, -0.89),
                    (-0.13, 0),
                ]
            ],
            z,
            0.28,
        )
    l.y(white, 0, 0, 0.78, 0.046, 0.86, 8)
    for j in range(4):
        l.box(white, (0.07 * (-1) ** j, -0.41 - j * 0.081, 0.77), (0.066, 0.069, 0.071), 0.006, rz=0.47)


def hunt(b, l):
    # A gold-plated chip with a bright ruby targeting lens.
    b.box(jet, (0, 0, 0), (2.11, 2.11, 0.43), 0.29)
    b.box(red, (0, 0, 0.22), (1.96, 1.96, 0.27), 0.25)
    b.box(navy, (0, 0, 0.37), (1.76, 1.76, 0.16), 0.21)
    for i in range(4):
        a = tau * i / 4
        for k in (-2, -1, 0, 1, 2):
            b.box(
                gold,
                (cos(a) * 1.16 + sin(a) * k * 0.31, sin(a) * 1.16 - cos(a) * k * 0.31, -0.07),
                (0.52, 0.14, 0.21),
                0.03,
                rz=a,
            )
        angle = a + tau / 8
        l.z(coral, cos(angle) * 1.01, sin(angle) * 1.01, 0.5, 0.084, 0.11, 8)
    b.z(black, 0, 0, 0.51, 0.68, 0.26, 18)
    ring(b, brass, 0.65, 0.67, 0.1)
    ring(l, ruby, 0.74, 0.54, 0.05)
    lens = rotor(b, (0, 0, 0.88), "z", 0.66)
    vanes(lens, ivory, 4, 0, 0.54, (0.49, 0.13, 0.15))
    ellipsoid(l, ruby, (0, 0, 0.64), (0.43, 0.43, 0.35), 14, 7)
    ellipsoid(l, glow, (0, 0, 0.95), (0.21, 0.21, 0.159), 8, 5)
    l.z(white, 0, 0, 1.09, 0.113, 0.08, 12)


items = {f.__name__: f for f in (chain, core, phoenix, void, clock, hunt)}


def assemble(key):
    base = Part("Artifact")
    items[key](base, lamp(base))
