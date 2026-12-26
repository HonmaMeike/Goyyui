"""Six original multipart siege machines. Units match the train. Y is up, +Z faces the rails.
The three sockets are stable in both LODs. A lost weakpoint removes an entire subassembly.
"""

from math import cos, sin, tau
from metal import (
    Part,
    lamp,
    socket,
    sides,
    far,
    hoop,
    ellipsoid,
    rail,
    paint,
    black,
    iron,
    graphite,
    steel,
    rim,
    brass,
    bronze,
    white,
    fire,
    cyan,
)

dark = "12192b"
red = "c63826"
orange = "ef6526"
ember = "ff420c"
pearl = "f2eadc"
gold = "f9b347"
blood = "8a2330"
pink = "ff3475"
aqua = "45faff"
jade = "27ffb2"
deep = "241934"
amethyst = "7a47a4"


def lens(b, lamps, x, y, z, r, glow, metal=rim):
    """Recessed bullseye with two glass layers and a lip."""
    b.z(iron, x, y, z - r * 0.18, r, r * 0.56, 12)
    hoop(b, metal, (x, y, z + r * 0.16), r, r * 0.14, r * 0.23, 14, "z")
    hoop(lamps, glow, (x, y, z + r * 0.18), r * 0.76, r * 0.083, r * 0.075, 16, "z")
    lamps.z(glow, x, y, z + r * 0.18, r * 0.56, r * 0.24, 10, r * 0.45)
    lamps.z(white, x, y, z + r * 0.33, r * 0.32, r * 0.12, 10, r * 0.25)


def chevrons(b, x, y, z, n, s, size=1, color=brass):
    for i in range(n):
        b.box(
            color,
            (x + s * i * 0.245 * size, y, z),
            (0.132 * size, 0.34 * size, 0.045 * size),
            0.01,
            rz=-0.42 * s,
        )


def hinge(b, l, p, r, glow, accent):
    x, y, z = p
    b.z(iron, x, y, z, r, 1.48 * r, 10)
    b.z(accent, x, y, z + 0.67 * r, r * 0.77, r * 0.35, 10)
    l.z(glow, x, y, z + 0.863 * r, r * 0.42, r * 0.076, 8)
    b.z(black, x, y, z + 0.926 * r, r * 0.22, r * 0.14, 6)


def siege_gun(b, l, x, y, z, r, length, shell=orange, glow=fire):
    barrel = length / r
    for at, span, radius, c in [
        (0, 0.84, 1.2, iron),
        (0.08, 0.38, 1.25, shell),
        (0.53, 0.9, 0.73, graphite),
        (0.39, 0.085, 0.91, steel),
        (0.7, 0.42, 0.84, black),
        (0.84, 0.06, 0.96, brass),
        (0.93, 0.17, 1.12, iron),
        (1.02, 0.044, 1.08, shell),
    ]:
        b.z(c, x, y, z + length * at, r * radius, span * length, 10)
    for i in range(4):
        l.z(glow, x, y, z + length * (0.47 + i * 0.082), r * 0.85, r * 0.15, 12)
    b.z(black, x, y, z + length * 1.055, r * 0.87, r * 0.17, 14)
    hoop(l, glow, (x, y, z + length * 1.056 + r * 0.12), r * 0.70, r * 0.165, r * 0.1, 16, "z")
    l.z(white, x, y, z + length * 1.058 + r * 0.16, r * 0.33, r * 0.09, 10)
    for side in sides:
        b.box(
            steel,
            (x + side * r * 0.93, y + r * 0.2, z + length * 0.2),
            (r * 0.32, r * 0.78, r * barrel * 0.53),
            r * 0.09,
        )


def joint_leg(parent, i, s, p, width, reach, thin=False, weak=False):
    """A hip, knee, hydraulic ram, tapered shank and split foot. Names drive IK in-game."""
    color, trim, glow = (amethyst, "d590ff", jade) if thin else (orange, brass, fire)
    size = 0.65 if thin else 1
    x, y, z = p
    arm = Part("NodeB" if weak else "Hip" + str(i), parent, p)
    l = lamp(arm)
    hinge(parent, lamp(parent), p, 0.56 * size, glow, trim)
    a = (width * s, 1.35 + 0.32 * (i % 2) + (0.44 if thin else 0), reach)
    u, v, w = a
    arm.pipe(iron, (0, 0, 0), a, 0.49 * size, 8, 0.38 * size)
    arm.pipe(
        color, (u * 0.18, v * 0.18, w * 0.18), (u * 0.84, v * 0.84, w * 0.84), 0.62 * size, 7, 0.54 * size
    )
    arm.pipe(steel, (0, -0.36 * size, 0), (u, v - 0.38 * size, w), 0.19 * size, 8)
    l.pipe(
        glow,
        (u * 0.28, v * 0.28 + 0.22 * size, w * 0.28 + 0.5 * size),
        (u * 0.72, v * 0.72 + 0.22 * size, w * 0.72 + 0.5 * size),
        0.064,
        5,
    )
    shank = Part("Knee" + str(i), arm, a)
    l = lamp(shank)
    hinge(shank, l, (0, 0, 0), 0.64 * size, glow, trim)
    if weak:
        socket(shank, (0, 0, 0.62 * size), "SightB")
    toe = (s * (1.02 if thin else 0.56), -3.33 - v - y, 0.28 * w)
    dx, dy, dz = toe
    shank.pipe(black, (0, 0, 0), toe, 0.47 * size, 7, 0.21 * size)
    shank.pipe(
        color, (dx * 0.13, dy * 0.13, dz * 0.13), (dx * 0.6, dy * 0.6, dz * 0.6), 0.52 * size, 7, 0.35 * size
    )
    shank.pipe(
        trim,
        (dx * 0.56, dy * 0.56, dz * 0.56),
        (dx * 0.65, dy * 0.65, dz * 0.65),
        0.40 * size,
        8,
        0.36 * size,
    )
    shank.pipe(rim, (-s * 0.42 * size, -0.05, 0.04), (dx - s * 0.15, dy + 0.45, dz), 0.15 * size, 8)
    l.pipe(
        glow,
        (dx * 0.18, dy * 0.18, 0.47 * size + dz * 0.18),
        (dx * 0.47, dy * 0.47, 0.43 * size + dz * 0.47),
        0.07 * size,
        6,
    )
    if thin:
        shank.pipe(steel, (dx, dy + 1.18, dz), (dx + s * 0.4, dy - 0.12, dz), 0.255, 6, 0.018)
        shank.pipe(trim, (0, 0, 0), (-s * 0.32, 1.05, 0.2), 0.3, 6, 0.022)
    else:
        shank.box(graphite, (dx, dy + 0.32, dz), (1.06, 0.65, 1.2), 0.14)
        shank.box(iron, (dx, dy + 0.12, dz), (1.28, 0.28, 1.28), 0.07)
        for k in sides:
            shank.box(trim, (dx + k * 0.33, dy + 0.21, dz + 0.55), (0.26, 0.45, 0.44), 0.06, rx=0.32)
        shank.box(orange, (dx, dy + 0.63, dz), (0.82, 0.29, 0.88), 0.065)
        if not far:
            chevrons(shank, dx - 0.38, dy + 0.35, dz + 0.612, 4, 1, 0.82)
    return arm


def strider():
    """A railway bridge with six independent gantries masquerading as piers."""
    paint(orange, brass, fire)
    b = Part("Heart")
    l = lamp(b)
    b.box(black, (0, 0, 0), (5, 1.86, 3.25), 0.34)
    b.box(graphite, (0, 0.42, -0.09), (5.4, 1.34, 3.42), 0.24)
    b.box(orange, (0, 1.17, -0.13), (4.72, 0.42, 3.22), 0.16)
    b.box(iron, (0, -0.85, 0), (4.68, 0.54, 2.98), 0.21)
    # Bridge deck, lattice truss, handrails and counterweights.
    b.box(steel, (0, 1.6, -0.8), (6.3, 0.34, 1.05), 0.11)
    for z in [-1.21, -0.4]:
        b.box(bronze, (0, 2.46, z), (6.22, 0.15, 0.16), 0.044)
        for j in range(9):
            b.box(brass, ((j - 4) * 0.69, 2.04, z), (0.17, 1.02, 0.16), 0.045, rz=0.71 * (-1) ** j)
    for s in sides:
        b.box(red, (s * 2.01, 0.1, 1.4), (1.41, 1.12, 0.64), 0.22, rz=s * 0.12)
        b.box(orange, (s * 1.14, 0.65, 1.82), (1.36, 0.56, 0.54), 0.17, rz=s * 0.29)
        b.box(iron, (s * 1.51, 0.23, 1.85), (1.07, 0.34, 0.28), 0.094, rz=s * 0.23)
        l.box(ember, (s * 1.51, 0.23, 2.007), (0.82, 0.14, 0.075), 0.02, rz=s * 0.23)
        chevrons(b, 1.28 * s, -0.51, 1.7, 4, s)
        b.box(graphite, (s * 1.29, -0.85, 1.36), (1.55, 0.48, 0.85), 0.1, rz=-s * 0.29)
        for i in range(2):
            x = s * (1.12 + i * 0.64)
            b.y(iron, x, 1.31, -1.25, 0.32, 1.49 + i * 0.52, 10)
            b.y(steel, x, 2.09 + i * 0.24, -1.25, 0.37, 0.17, 10)
            l.y(fire, x, 2.19 + i * 0.24, -1.25, 0.26, 0.08, 10)
        for j in range(3):
            i = int(s > 0) * 3 + j
            joint_leg(
                b,
                i,
                s,
                (s * 2.08, -0.43, (j - 1) * 1.01),
                2.51 - abs(j - 1) * 0.56,
                (j - 1) * 1.59,
                weak=i == 5,
            )
    b.z(black, 0, -0.05, 1.64, 1.27, 0.76, 12)
    lens(b, l, 0, -0.05, 2.04, 1.13, ember, gold)
    socket(b, (0, -0.05, 2.52), "Eye")
    for i in range(8):
        a = i * tau / 8
        b.box(steel, (1.22 * cos(a), -0.05 + 1.22 * sin(a), 2.04), (0.28, 0.46, 0.38), 0.06, rz=a)
    # Anatomical right is on the viewer's left.
    b.box(iron, (-1.66, 1.18, 0.82), (1.74, 0.56, 1.54), 0.12)
    arm = Part("NodeA", b, (-1.66, 1.72, 0.82))
    la = lamp(arm)
    arm.box(orange, (0, 0, 0), (1.68, 1.26, 1.55), 0.25)
    siege_gun(arm, la, 0, 0.12, 0.41, 0.65, 1.97, red, cyan)
    socket(arm, (0, 0.12, 2.62), "SightA")
    for s in sides:
        arm.box(brass, (s * 0.74, 0.42, -0.2), (0.42, 0.78, 1.58), 0.16)
    b.box(iron, (1.69, 1.52, 0.84), (1.5, 1.26, 1.53), 0.23)
    for j in range(2):
        for k in range(2):
            lens(b, l, 1.37 + k * 0.62, 1.28 + j * 0.53, 1.645, 0.223, fire, bronze)
    for i in range(5):
        b.box(steel, ((i - 2) * 0.3, 1.43, 0.21), (0.15, 0.27, 1.56), 0.045)


def forge(name):
    globals()[name]()


def drake():
    """Airship-scale wing spars covered by overlapping cutting feathers."""
    cobalt = "1166a6"
    sky = "25b2df"
    navy = "192a51"
    paint(cobalt, pearl, aqua)
    b = Part("Heart")
    l = lamp(b)
    b.z(iron, 0, 0, -0.8, 1.33, 3.58, 10, 0.95)
    for j in range(4):
        u = j / 4
        z = 0.5 - j * 0.86
        b.z(cobalt, 0, 0, z, 1.4 - u * 0.43, 0.86, 9, 1.25 - u * 0.42)
        b.z(rim, 0, 0, z + 0.38, 1.23 - u * 0.39, 0.1, 9)
        b.plate(pearl, [(-0.27, 0.85), (0.31, 0.88), (0.05, 1.9 - u * 0.36)], z - 0.2, 0.6)
        for s in sides:
            b.box(sky, (s * (0.88 - u * 0.2), 0.41, z), (0.94, 0.8, 0.85), 0.19, rz=s * 0.47, rx=-0.24)
            l.box(cyan, (s * (1.29 - u * 0.26), 0.11, z), (0.13, 0.17, 0.58), 0.032, rz=s * 0.47)
    # Kinematic tail. The last joint carries a luminous harpoon.
    p = b
    for i in range(6):
        span = 0.84 - i * 0.087
        p = Part("Tail" + str(i), p, (0, 0, -2.59 if not i else -0.9))
        p.z(navy, 0, 0, -0.26, span * 0.75, 1.27, 9)
        p.z(sky if i % 2 == 0 else cobalt, 0, 0, -0.2, span * 0.88, 0.68, 9, span)
        lamp(p).z(cyan, 0, 0, -0.57, span * 0.88, 0.08, 9)
        p.pipe(pearl, (0, span * 0.6, 0), (0, span * 1.55, -0.9), span * 0.38, 5, 0.012)
        if i == 5:
            for s in sides:
                p.pipe(pearl, (0, 0, -0.3), (0.53 * s, 0, -1.53), 0.27, 5, 0.015)
            lamp(p).pipe(cyan, (0, 0, -0.24), (0, 0, -2.05), 0.2, 6, 0.013)
    b.z(navy, 0, 0, 1, 0.96, 1.5, 10)
    face = Part("Crown", b, (0, 0.05, 1.4))
    lf = lamp(face)
    face.box(cobalt, (0, 0.31, 0.62), (1.92, 1.24, 1.9), 0.39)
    face.box(pearl, (0, 0.06, 1.79), (1.37, 0.66, 1.62), 0.24, rx=0.05)
    face.box(navy, (0, -0.28, 1.68), (1.22, 0.23, 1.55), 0.072)
    face.plate(sky, [(-0.47, 0.82), (0, 1.86), (0.47, 0.82), (0, 0.27)], 0.95, 0.73)
    lens(face, lf, 0, 0.77, 1.39, 0.44, aqua, gold)
    socket(face, (0, 0.72, 1.66), "Eye")
    jaw = Part("NodeA", face, (0, -0.47, 0.19))
    lj = lamp(jaw)
    jaw.box(navy, (0, -0.19, 1.07), (1.27, 0.39, 2.43), 0.13, rx=0.19)
    jaw.box(cobalt, (0, -0.21, 1.88), (1.23, 0.57, 1.14), 0.13, rx=0.19)
    lens(jaw, lj, 0, -0.3, 2.4, 0.36, fire, brass)
    socket(jaw, (0, -0.3, 2.66), "SightA")
    for s in sides:
        face.box(navy, (s * 0.76, 0.31, 1.09), (0.7, 0.47, 0.91), 0.1, ry=-s * 0.52, rz=s * 0.42)
        lf.box(fire, (s * 0.81, 0.34, 1.42), (0.74, 0.22, 0.25), 0.07, ry=-s * 0.52, rz=s * 0.42)
        face.box(gold, (s * 0.79, 0.59, 1.27), (0.95, 0.22, 0.42), 0.05, ry=-s * 0.52, rz=s * 0.43)
        face.pipe(gold, (s * 0.6, 0.78, 0.53), (1.37 * s, 1.59, -0.64), 0.34, 7, 0.16)
        face.pipe(pearl, (1.37 * s, 1.59, -0.64), (1.8 * s, 2.87, -1.47), 0.19, 7, 0.015)
        face.pipe(steel, (s * 0.73, 0.01, 0.69), (s * 1.8, -0.6, -0.2), 0.36, 5, 0.018)
        face.box(iron, (s * 0.32, 0.22, 2.52), (0.25, 0.18, 0.24), 0.06, rz=s * 0.41)
        for i in range(4):
            z = 1.18 + 0.35 * i
            face.pipe(
                white, (s * 0.51, -0.23, z), (s * 0.54, -0.55 - 0.12 * (i % 2), z - 0.08), 0.112, 6, 0.014
            )
            jaw.pipe(white, (s * 0.52, -0.27, z - 0.24), (s * 0.53, -0.08, z - 0.2), 0.089, 6, 0.012)
        jaw.box(brass, (s * 0.53, -0.3, 1.08), (0.27, 0.22, 2.64), 0.052, rx=0.18)
        # Folded talons.
        for i in range(2):
            z = 0.24 - 2.2 * i
            p = (s * (1.31 - i * 0.14), -1.18, z - 0.6)
            b.pipe(navy, (s * 0.67, -0.43, z), p, 0.32, 7)
            b.pipe(pearl, p, (p[0], -1.68, z + 0.68), 0.38, 7, 0.19)
            for d in sides:
                b.pipe(
                    brass,
                    (p[0] + d * 0.12, -1.61, z + 0.46),
                    (p[0] + d * 0.22, -2.02, z + 0.98),
                    0.145,
                    6,
                    0.012,
                )
        hinge(b, l, (s * 1.21, 0.26, 0.37), 0.51, aqua, steel)
        wing = Part("NodeB" if s < 0 else "PortWing", b, (s * 1.1, 0.52, -0.41))
        lw = lamp(wing)
        apex = (2.24 * s, 1.82, 0.65)
        tip = (s * 6.23, 0.39, -1.02)
        wing.pipe(navy, (0, 0, 0), apex, 0.39, 8, 0.47)
        wing.pipe(sky, apex, tip, 0.48, 7, 0.035)
        wing.pipe(gold, (2.1 * s, 2.06, 0.68), (s * 6.08, 0.44, -0.82), 0.15, 6, 0.024)
        wing.pipe(pearl, apex, (2.85 * s, 2.84, 0.74), 0.32, 6, 0.015)
        # Three-dimensional swept blades instead of a flat wing membrane.
        for j in range(6):
            u = 0.53 + j * 0.81
            y = 0.41 + j * 0.52 if j < 3 else 1.86 - (j - 2) * 0.25
            z = j * 0.23 if j < 3 else 0.64 - (j - 2) * 0.32
            x0 = s * u
            x1 = s * (1.94 + 0.91 * j)
            y1 = y - 1.53 + 0.06 * j
            z1 = -3.88 + 0.54 * j
            wing.loft(
                (cobalt, sky, pearl)[j % 3],
                [
                    [
                        (x0 + s * a, y + h, z + 0.38)
                        for a, h in [(-0.56, 0), (0, 0.46), (0.49, 0), (0, -0.18)]
                    ],
                    [(x1 + s * a, y1 + h, z1) for a, h in [(-0.14, 0), (0, 0.05), (0.24, 0), (0, -0.06)]],
                ],
            )
            lw.pipe(cyan, (x0, y + 0.46, z + 0.42), (x1, y1 + 0.09, z1), 0.072, 5, 0.027)
        siege_gun(wing, lw, 2.16 * s, 1.51, 0.46, 0.49, 0.91, cobalt, aqua)
        if s < 0:
            socket(wing, (2.16 * s, 1.51, 1.49), "SightB")


def maw():
    """Three counter-rotating rows of carbide teeth in a hot tunnel drill."""
    ironred = "9d271f"
    hot = "ff441b"
    sun = "ffcc38"
    paint(red, steel, hot)
    b = Part("Heart")
    l = lamp(b)
    # Thick curved tail disappears below the track bed.
    for i in range(5):
        a = -tau * 0.047 * i
        p = Part("Segment" + str(i), b, (0, -0.96 - i * 0.8, -0.86 - i * 0.76 + 0.05 * i * i))
        lp = lamp(p)
        radius = 1.91 - 0.135 * i
        p.y(iron, 0, 0, 0, radius, 1.35, 12, radius + 0.07)
        p.y(ironred if i % 2 else red, 0, 0.08, 0, radius + 0.22, 0.68, 12, radius + 0.08)
        lp.y(hot, 0, 0.49, 0, radius + 0.09, 0.11, 14)
        for j in range(8):
            a = j * tau / 8
            x, z = cos(a), sin(a)
            p.pipe(
                graphite,
                (x * radius, 0.37, z * radius),
                (x * (radius + 0.68), -0.84, z * (radius + 0.68)),
                0.31,
                6,
                0.054,
            )
            p.box(steel, (x * (radius + 0.15), 0.06, z * (radius + 0.15)), (0.41, 0.6, 0.25), 0.065, ry=-a)
    b.z(iron, 0, 0, -0.1, 2.28, 2.87, 16, 2.4)
    for i in range(3):
        b.z((red, graphite, ironred)[i], 0, 0, 0.84 - i * 0.93, 2.8 - 0.13 * i, 0.77, 14, 2.55 - i * 0.115)
    # Furnace iris remains when the rim of the jaw is gone.
    lens(b, l, 0, 0, 1.71, 1.22, hot, brass)
    socket(b, (0, 0, 2.19), "Eye")
    iris = Part("Iris", b, (0, 0, 1.59))
    inner = lamp(iris)
    for i in range(10):
        a = tau * i / 10
        x, y = cos(a), sin(a)
        iris.box(bronze, (x * 1.42, y * 1.42, 0), (0.57, 0.84, 0.54), 0.09, rz=a - 0.3)
        iris.box(iron, (x * 1.28, y * 1.28, 0.37), (0.55, 0.52, 0.36), 0.07, rz=a + 0.3)
        inner.box(sun, (x * 1.16, y * 1.16, 0.57), (0.36, 0.12, 0.09), 0.03, rz=a - 0.2)
    jaw = Part("NodeA", b, (0, 0, 1.43))
    lj = lamp(jaw)
    for r, z, d, c in [
        (2.73, -0.18, 0.56, steel),
        (2.61, 0.26, 0.58, iron),
        (2.38, 0.64, 0.29, red),
        (2.14, 0.76, 0.32, graphite),
    ]:
        hoop(jaw, c, (0, 0, z), r, 0.61, d, 24, "z")
    hoop(lj, hot, (0, 0, 0.58), 2.56, 0.145, 0.13, 22, "z")
    for i in range(12):
        a = i * tau / 12
        x, y = cos(a), sin(a)
        jaw.box(ironred if i % 2 else orange, (x * 2.48, y * 2.48, 0.45), (0.74, 0.65, 1.06), 0.13, rz=a)
        jaw.box(rim, (x * 2.36, y * 2.36, 0.96), (0.53, 0.7, 0.29), 0.07, rz=a + 0.27)
        jaw.pipe(
            pearl if i % 2 else gold,
            (x * 2.16, y * 2.16, 0.95),
            (x * 1.02 - y * 0.47, y * 1.02 + x * 0.47, 1.62),
            0.34,
            5,
            0.033,
        )
        lj.z(sun, x * 2.47, y * 2.47, 1.12, 0.13, 0.13, 7)
        if not far:
            jaw.pipe(
                steel,
                (x * 1.83 - y * 0.44, y * 1.83 + x * 0.44, 0.63),
                (x * 1.22 - y * 0.52, y * 1.22 + x * 0.52, 1.16),
                0.18,
                5,
                0.022,
            )
    socket(jaw, (-1.96, 1.27, 1.17), "SightA")
    for k in sides:
        blade = Part("NodeB" if k > 0 else "Fin", b, (k * 2.09, 0.02, -0.16))
        lb = lamp(blade)
        hinge(b, l, (k * 2.03, -0.18, 0.07), 0.69, hot, brass)
        for i in range(4):
            y = 1.51 - i * 0.96
            end = 3.02 - abs(i - 1) * 0.45
            blade.plate(
                red,
                [
                    (0, y + 0.6),
                    (k * 1.1, y + 0.48),
                    (k * (end - 0.31), y - 1.28),
                    (k * 1.03, y - 0.51),
                    (0, y - 0.26),
                ],
                0,
                0.86,
            )
            blade.pipe(iron, (0, y + 0.39, 0), (k * end, y - 1.62, -0.26), 0.4, 6, 0.07)
            blade.pipe(
                steel, (k * (end - 0.85), y - 0.78, 0), (k * (end + 0.28), y - 1.79, -0.26), 0.29, 6, 0.028
            )
            blade.pipe(brass, (k * 1.13, y + 0.46, 0.38), (k * (end - 0.26), y - 1.04, 0.33), 0.16, 6, 0.04)
            lb.pipe(hot, (k * 1.13, y + 0.18, 0.43), (k * (end - 0.48), y - 1.2, 0.44), 0.088, 5)
        lens(blade, lb, k * 1.31, 0.05, 0.77, 0.65, sun, bronze)
        if k > 0:
            socket(blade, (k * 1.31, 0.05, 1.21), "SightB")
    for s in sides:
        b.pipe(iron, (s * 0.75, 1.31, 0), (s * 1.4, 3.15, -0.25), 0.72, 8, 0.47)
        b.pipe(gold, (s * 1.4, 3.15, -0.25), (s * 2.08, 3.76, -0.75), 0.52, 6, 0.047)
        l.box(ember, (s * 1.16, 2.58, 0.46), (0.23, 0.97, 0.16), 0.04, rz=-s * 0.31)


def weaver():
    """Eight sprung needle legs, a hanging hive and articulated fangs."""
    violet = "904ed1"
    lilac = "d397ff"
    purple = "4a2572"
    paint(violet, lilac, jade)
    b = Part("Heart")
    l = lamp(b)
    ellipsoid(b, deep, (0, 0, -0.75), (2.03, 1.49, 2.65), 14, 7)
    for i in range(4):
        r = 1.49 + 0.38 * sin(0.35 + i * 0.91)
        z = 0.18 - i * 0.79
        b.z(purple if i % 2 else amethyst, 0, 0.12, z, r, 0.46, 10, r - 0.1)
        l.z(jade, 0, 0.13, z - 0.31, r - 0.11, 0.09, 10)
        b.pipe(lilac, (0, 1.17, z), (0, 2.18 + 0.28 * i, z - 0.61), 0.37, 5, 0.03)
    # Facial mask, lens cluster and separately hinged fangs.
    b.box(iron, (0, 0.21, 1.25), (3.13, 1.86, 1.86), 0.6)
    b.plate(
        violet, [(-1.67, 1.06), (0, 1.57), (1.67, 1.06), (1.12, 0.31), (0, -0.46), (-1.12, 0.31)], 2.12, 0.54
    )
    lens(b, l, 0, 0.34, 2.49, 0.62, pink, lilac)
    socket(b, (0, 0.34, 2.88), "Eye")
    for s in sides:
        b.plate(purple, [(s * 0.47, 0.36), (s * 1.54, 1.27), (s * 1.46, 0.08), (s * 1.17, -0.43)], 2.45, 0.3)
        b.pipe(steel, (s * 0.31, 0.98, 2.26), (s * 1.67, 1.98, 2.35), 0.21, 5, 0.034)
        for j in range(3):
            lens(
                b,
                l,
                s * (0.81 + 0.26 * j),
                0.34 + 0.22 * j,
                2.64 - j * 0.031,
                0.216 - j * 0.023,
                jade,
                amethyst,
            )
        fang = Part("Fang" + str(int(s > 0)), b, (s * 0.96, -0.51, 1.95))
        fl = lamp(fang)
        tip = (s * 0.52, -0.85, 0.63)
        fang.pipe(amethyst, (0, 0, 0), tip, 0.42, 7, 0.31)
        fang.pipe(lilac, tip, (-s * 0.38, -1.13, 1.24), 0.31, 6, 0.035)
        fl.pipe(jade, tip, (-s * 0.31, -0.97, 1.19), 0.091, 5, 0.023)
        for j in range(4):
            i = int(s > 0) * 4 + j
            joint_leg(
                b,
                i,
                s,
                (s * 1.4, -0.31, -1.59 + j * 0.97),
                1.69 if j in (0, 3) else 2.92,
                [-2.55, -0.98, 1.35, 2.96][j],
                thin=True,
            )
    a = Part("NodeA", b, (-0.84, 1.36, -1.46))
    la = lamp(a)
    ellipsoid(a, purple, (0, 0.27, 0), (1.43, 1.73, 1.62), 16, 8)
    for i in range(6):
        q = i * tau / 6
        x, z = sin(q), cos(q)
        ellipsoid(a, violet, (x * 0.99, 0.14, z * 1.01), (0.63, 1.5, 0.64), 9, 5)
        ellipsoid(la, jade, (x * 1.23, 0.52, z * 1.22), (0.37, 0.85, 0.37), 8, 5)
        a.pipe(lilac, (x * 0.55, 1.23, z * 0.55), (x * 1.34, 2.28, z * 1.34), 0.23, 5, 0.023)
    a.y(iron, 0, 1.93, 0, 0.89, 0.36, 10)
    la.y(pink, 0, 2.12, 0, 0.68, 0.22, 10, 0.26)
    lens(a, la, -0.16, 0.89, 1.49, 0.59, jade, gold)
    socket(a, (-0.16, 0.89, 1.88), "SightA")
    nozzle = Part("NodeB", b, (1.31, 0.76, 0.14))
    ln = lamp(nozzle)
    nozzle.pipe(iron, (0, 0, 0), (0.86, 0.73, 0.46), 0.43, 8, 0.66)
    siege_gun(nozzle, ln, 0.74, 0.91, 0.4, 0.61, 1.64, violet, jade)
    for s in sides:
        rail(
            nozzle,
            lilac,
            [(0.74 + s * 0.32, 1.13, 0.06), (0.74 + s * 0.62, 1.94, 0.41), (0.74 + s * 0.52, 1.66, 1.24)],
            0.125,
        )
    socket(nozzle, (0.74, 0.91, 2.28), "SightB")


def citadel():
    """A cathedral of batteries on a pair of independently sprung land treads."""
    ochre = "d58b24"
    yellow = "feba2b"
    signal = "ff3527"
    paint(yellow, rim, signal)
    b = Part("Heart")
    l = lamp(b)
    b.box(black, (0, -0.89, -0.41), (8.6, 2.02, 4.07), 0.35)
    b.box(ochre, (0, -0.16, -0.39), (8.27, 1.16, 4.18), 0.21)
    b.box(graphite, (0, 0.34, -0.32), (8.74, 0.51, 4.39), 0.14)
    # Tracks, bolted wheels, armored sponsons and a bank of missile wells.
    for s in sides:
        t = Part("Track" + str(int(s > 0)), b, (3.31 * s, -2.01, 0.26))
        lt = lamp(t)
        t.box(black, (0, 0, 0), (2.31, 2.44, 5.26), 0.66)
        t.box(graphite, (0, 0.08, 0.2), (2.42, 1.76, 4.66), 0.43)
        for k in range(8):
            a = k * tau / 8
            t.box(steel, (0, 0.91 * sin(a), 1.93 + 0.85 * cos(a)), (2.26, 0.28, 0.41), 0.051, rx=-a)
            t.box(iron, (0, 0.91 * sin(a), 1.93 + 0.94 * cos(a)), (1.78, 0.14, 0.34), 0.03, rx=-a)
        for i in range(5):
            z = -1.92 + i * 0.93
            t.x(iron, s * 1.24, 0, z, 0.59, 0.24, 10)
            t.x(rim, s * 1.4, 0, z, 0.44, 0.18, 10)
            t.x(ochre, s * 1.53, 0, z, 0.31, 0.135, 8)
            t.x(iron, s * 1.6, 0, z, 0.17, 0.15, 6)
            t.box(steel, (0, -1.11, z), (2.42, 0.29, 0.79), 0.077)
        t.box(ochre, (0, 0.86, 1.94), (2.77, 0.81, 2.47), 0.19)
        t.box(iron, (0, 0.77, 3.18), (2.37, 0.51, 0.066), 0.02)
        chevrons(t, -s * 0.96, 0.77, 3.23, 7, s, 1.35, yellow)
        for j in sides:
            lt.box(pearl, (j * 1.08, 1.07, 3.23), (0.42, 0.24, 0.1), 0.06)
        for j in range(3):
            x = s * (1.54 + j * 1.12)
            b.box(graphite, (x, 0.78, -1.4), (1.04, 1.24, 1.57), 0.19)
            for k in range(2):
                b.y(black, x, 1.47, k * 0.65 - 1.78, 0.41, 0.19, 8)
                b.y(rim, x, 1.63, k * 0.65 - 1.78, 0.29, 0.19, 8)
                l.y(fire, x, 1.82, k * 0.65 - 1.78, 0.24, 0.22, 8, 0.041)
        b.box(iron, (s * 4.6, 0.22, -0.08), (1.29, 2.21, 3.72), 0.31)
        b.box(yellow, (s * 4.76, 1.21, -0.08), (1.3, 0.53, 3.63), 0.16)
        b.box(ochre, (s * 5.17, 0.19, -0.24), (0.44, 1.47, 3.34), 0.12)
        for row in range(3):
            for k in range(2):
                lens(b, l, s * (4.39 + 0.52 * k), -0.39 + 0.51 * row, 1.82, 0.221, signal, steel)
        for j in range(3):
            y = j * 0.41
            b.box(black, (s * 5.4, -0.3 + y, -0.15), (0.06, 0.19, 2.67), 0.02)
            l.box(fire, (s * 5.45, -0.3 + y, -0.13), (0.019, 0.06, 2.34))
        b.y(iron, s * 4.51, 1.81, -1.22, 0.39, 1.43, 9)
        b.y(steel, s * 4.51, 2.46, -1.22, 0.51, 0.29, 9)
        l.y(ember, s * 4.51, 2.61, -1.22, 0.38, 0.09, 9)
    # Bunker face and castle bridge.
    b.box(iron, (0, -0.74, 1.71), (4.79, 2.36, 1.74), 0.38)
    b.box(graphite, (0, -0.19, 2.25), (4.64, 0.68, 1.42), 0.19)
    b.box(black, (0, 1.23, -1.38), (2.91, 2.21, 1.46), 0.16)
    b.box(steel, (0, 2.57, -1.26), (3.34, 1.12, 1.8), 0.27)
    b.box(yellow, (0, 3.1, -1.26), (3.58, 0.33, 1.92), 0.07)
    for i in range(7):
        l.box(ember, ((i - 3) * 0.44, 2.64, -0.35), (0.31, 0.23, 0.11), 0.018)
    for s in sides:
        b.plate(
            yellow, [(s * 0.71, 0.16), (s * 2.39, 0.27), (s * 2.03, -1.69), (s * 0.95, -1.91)], 2.81, 0.71
        )
        b.box(iron, (s * 1.46, -0.64, 3.17), (1.1, 0.67, 0.16), 0.068)
        for j in range(3):
            l.box(signal, (s * 1.45, -0.8 + j * 0.19, 3.28), (0.74, 0.088, 0.051))
        rail(b, steel, [(s * 1.25, 2.73, -1.27), (s * 1.25, 3.48, -1.27), (s * 1.59, 4.58, -1.44)], 0.092)
        l.y(signal, s * 1.59, 4.59, -1.44, 0.14, 0.26, 7)
    lens(b, l, 0, -0.58, 3.04, 1, signal, brass)
    socket(b, (0, -0.58, 3.47), "Eye")
    a = Part("NodeA", b, (-1.41, 0.89, 0.68))
    la = lamp(a)
    a.y(iron, 0, -0.3, 0, 1.82, 0.54, 14)
    a.box(ochre, (0, 0.51, 0), (3.98, 1.53, 2.84), 0.27)
    a.box(yellow, (0, 1.11, -0.22), (3.83, 0.54, 2.66), 0.17)
    for j in [-1, 0, 1]:
        siege_gun(a, la, 1.21 * j, 0.61, 1.21, 0.493, 3.46 - abs(j) * 0.45, steel, signal)
    socket(a, (0, 0.61, 5.03), "SightA")
    tower = Part("NodeB", b, (2.43, 0.76, 0.6))
    lt = lamp(tower)
    tower.y(graphite, 0, 0.39, 0, 1.09, 1.33, 12, 0.83)
    tower.y(yellow, 0, 0.96, 0, 1.18, 0.36, 12)
    tower.y(iron, 0, 1.88, 0, 0.78, 1.63, 9)
    for i in range(4):
        tower.y(steel, 0, 1.31 + 0.33 * i, 0, 0.93, 0.18, 11)
        lt.y(aqua, 0, 1.48 + 0.33 * i, 0, 0.91, 0.16, 11)
    crown = Part("Shield", tower, (0, 2.89, 0))
    lc = lamp(crown)
    ellipsoid(lc, aqua, (0, 0, 0), (0.67, 0.67, 0.67))
    hoop(crown, gold, (0, 0, 0), 1.1, 0.24, 0.32, 16, "z")
    hoop(lc, cyan, (0, 0, 0.17), 0.99, 0.052, 0.067, 16, "z")
    socket(tower, (0, 2.89, 0.8), "SightB")


def arbiter():
    """A suspended orrery. The orbital mirror and gravity gyroscope can be broken separately."""
    bone = "eeeacf"
    rose = "fe1760"
    coal = "231f39"
    copper = "cb8841"
    paint(bone, gold, rose)
    b = Part("Heart")
    l = lamp(b)
    ellipsoid(b, coal, (0, 0, 0), (1.96, 2.22, 1.87), 18, 10)
    b.y(iron, 0, -2.34, 0, 0.41, 2.74, 8, 1.64)
    b.y(gold, 0, -2.05, 0, 1.31, 0.21, 8, 1.39)
    l.y(rose, 0, -3.54, 0, 0.14, 1.61, 8, 0.43)
    lens(b, l, 0, 0, 1.63, 1.55, rose, gold)
    socket(b, (0, 0, 2.31), "Eye")
    dial = Part("Dial", b, (0, 0, 1.87))
    ld = lamp(dial)
    hoop(dial, graphite, (0, 0, 0), 1.78, 0.27, 0.32, 24, "z")
    for j in range(12):
        a = tau * j / 12
        x, y = cos(a), sin(a)
        dial.box(
            gold if j % 3 else pearl,
            (1.75 * x, 1.75 * y, 0.072),
            (0.87 if j % 3 == 0 else 0.43, 0.38, 0.29),
            0.06,
            rz=a,
        )
        ld.box(rose, (1.71 * x, 1.71 * y, 0.22), (0.34, 0.12, 0.07), 0.02, rz=a)
    for s in sides:
        for j in range(3):
            x = s * (0.36 + 0.39 * j)
            h = 2.78 - 0.21 * j
            b.pipe(gold, (x, -0.54, 1.12), (x * 1.44, -h, 0.81), 0.27, 4, 0.047)
            b.pipe(bone, (x * 1.48, -h + 0.81, 0.77), (x * 0.74, -h - 0.92, 0.65), 0.32, 4, 0.029)
        # Layered radiating blade-wings, with a glowing channel down the spine.
        for j in range(3):
            blade = Part("Blade" + str(int(s > 0) * 3 + j), b, (s * 1.49, 1.63 - j * 1.46, -0.67))
            lb = lamp(blade)
            y = 2.85 - 2.35 * j
            x = s * (3.82 + 0.55 * (j == 1))
            mid = (s * 1.66, y * 0.37, -0.41)
            blade.pipe(coal, (0, 0, 0), mid, 0.46, 6, 0.53)
            blade.pipe(copper, mid, (x, y, -1.61), 0.52, 5, 0.035)
            blade.loft(
                bone,
                [
                    [
                        (s * (0.22 + d), q, 0.08 + h)
                        for d, q, h in [
                            (-0.17, 0, 0),
                            (0, 0.77, -0.53),
                            (0.16, -0.1, -0.97),
                            (0.02, -0.46, -0.28),
                        ]
                    ],
                    [
                        (s * (1.52 + d), y * 0.48 + q, -0.39 + h)
                        for d, q, h in [
                            (-0.26, 0, 0.14),
                            (0, 0.85, -0.31),
                            (0.24, -0.1, -0.78),
                            (0.1, -0.39, -0.31),
                        ]
                    ],
                    [
                        (x + s * d, y + q, -1.47 + h)
                        for d, q, h in [(-0.02, 0, 0.04), (0, 0.19, 0), (0.08, 0, -0.04), (0, -0.075, 0)]
                    ],
                ],
            )
            lb.pipe(rose, (s * 0.31, 0.18, 0.14), (s * 1.58, y * 0.56, -0.04), 0.12, 5)
            lb.pipe(rose, (s * 1.58, y * 0.56, -0.04), (x, y, -1.36), 0.13, 5, 0.027)
            blade.pipe(iron, (s * 0.67, -0.31, 0.15), (s * 2.72, y * 0.56 - 0.59, -0.55), 0.25, 5, 0.016)
            hinge(blade, lb, (s * 0.28, 0, 0.17), 0.44, rose, gold)
    mirror = Part("NodeA", b, (0, 1.56, 0.05))
    lm = lamp(mirror)
    mirror.y(coal, 0, 0.56, 0, 0.98, 1.13, 10, 1.42)
    for s in sides:
        mirror.pipe(bone, (s * 0.71, 0.1, 0), (s * 2.11, 2.61, 0.09), 0.52, 5, 0.05)
        mirror.pipe(gold, (s * 1.59, 1.29, 0.49), (s * 2.18, 2.68, 0.16), 0.16, 5, 0.032)
    mirror.y(gold, 0, 0.85, 0, 1.47, 0.26, 10)
    hoop(mirror, bone, (0, 1.92, 0), 1.37, 0.32, 0.52, 16, "z")
    hoop(lm, rose, (0, 1.92, 0.28), 1.26, 0.063, 0.13, 18, "z")
    lens(mirror, lm, 0, 1.92, 0.33, 0.91, aqua, gold)
    socket(mirror, (0, 1.92, 0.93), "SightA")
    mirror.pipe(gold, (0, 2.86, 0), (0, 4.18, 0), 0.31, 5, 0.015)
    ring = Part("NodeB", b, (0, 0.36, -1.41))
    lr = lamp(ring)
    for r, w, z, c in [(4.32, 0.15, 0, gold), (4.07, 0.29, 0.05, coal), (3.63, 0.16, 0, bone)]:
        hoop(ring, c, (0, 0, z), r, w, 0.2, 42, "z")
    hoop(lr, aqua, (0, 0, 0.17), 3.91, 0.1, 0.11, 40, "z")
    for i in range(16):
        angle = i * tau / 16
        x, y = cos(angle), sin(angle)
        ring.box(
            gold, (x * 3.91, y * 3.91, 0.17), (1.35 if i % 4 == 0 else 0.77, 0.19, 0.24), 0.027, rz=angle
        )
        if i % 4:
            lr.z(rose, x * 4.39, y * 4.39, 0.09, 0.127, 0.23, 6)
        else:
            lens(ring, lr, x * 4.15, y * 4.15, 0.36, 0.44, aqua, gold)
    socket(ring, (4.15, 0, 0.63), "SightB")
