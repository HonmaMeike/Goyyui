"""Hostile locomotives and destructible sections for Steel Hunt."""

from math import cos, pi, sin, tau

from cars import (
    arm,
    bogies,
    cask,
    cog,
    crates,
    cream,
    cross,
    drone,
    grille,
    mint,
    winglet,
)
from metal import (
    Part,
    amber,
    black,
    blue,
    brass,
    bronze,
    cyan,
    ellipsoid,
    far,
    fire,
    graphite,
    honey,
    hoop,
    ice,
    iron,
    ivory,
    lamp,
    navy,
    paint,
    rail,
    rim,
    rotor,
    ruby,
    sides,
    socket,
    steel,
    white,
)

gangs = {
    "raider": ("a63527", "f88336", "ff7843"),
    "bastion": ("536479", "d89c44", "ffc15c"),
    "hive": ("176561", "add44e", "7be6ac"),
    "ghost": ("d2edf4", "438cb9", "76dcff"),
    "apocalypse": ("66337e", "cf58b3", "ec8bff"),
    "ark": ("591631", "e32046", "ff516c"),
}
coal = "211f2c"
# Tinted in linear space at load time. Choose midtones to avoid losing
# the channels with which individual patch colours will be multiplied.
neutral = ("655867", "df8969", "ffbc91")


def enemy(name, lead):
    if name in ("drone", "bug"):
        return scout(name)
    c, a, g = gangs[name] if lead else neutral
    if not lead:
        paint(c, a, g)
    under = Part("Chassis")
    bogies(under, a, coal)
    b = Part("Hull", under)
    lights = lamp(b)
    if lead:
        cab(name, b, lights, c, a, g)
        return
    b.box(c, (0, 1.329, 0), (4.125, 0.607, 2.591), 0.067)
    b.box(coal, (0, 1.682, 0), (4.231, 0.188, 2.758), 0.051)
    for s in sides:
        for j in range(-2, 3):
            x = 0.764 * j
            b.box(a, (x, 1.317, 1.307 * s), (0.572, 0.366, 0.147), 0.036, rz=0.167)
            if not far:
                for v in sides:
                    b.z(iron, x + 0.164 * v, 1.321 + 0.027 * v, 1.391 * s, 0.05, 0.048, 6)
        lights.box(g, (0, 1.616, 1.381 * s), (3.491, 0.052, 0.063))
        if far:
            continue
        b.box(iron, (2.076 * s, 1.323, 0), (0.176, 0.56, 1.682), 0.071)
        for i in range(-2, 3):
            b.box(steel, (2.175 * s, 1.322, i * 0.297), (0.071, 0.402, 0.179), 0.031)
    if name in ("battery", "railgun"):
        heavy(b, lights, c, a, g, name == "railgun")
    else:
        equip(name, b, lights, c, a, g)


def cab(name, b, lights, c, a, g):
    height = {"ark": 3.623, "bastion": 3.353, "ghost": 2.93, "raider": 2.748}.get(name, 3.104)
    b.box(coal, (0, 1.266, 0), (4.509, 0.419, 2.756), 0.103)
    b.box(c, (-1.235, (height + 1.197) * 0.5, 0), (2.014, height - 1.192, 2.571), 0.127)
    b.box(black, (-1.211, height - 0.339, 0), (2.094, 0.674, 2.67), 0.104)
    b.box(a, (-1.231, height + 0.052, 0), (2.24, 0.19, 2.863), 0.045)
    b.box(iron, (-1.285, height + 0.166, 0), (1.957, 0.141, 2.388), 0.04)
    b.box(c, (0.901, 1.803, 0), (2.462, 1.39, 2.346), 0.213)
    b.plate(
        coal, [(-0.489, 2.344), (-0.193, height - 0.123), (0.491, height - 0.131), (2.143, 2.333)], 0, 2.098
    )
    b.x(black, 1.841, 1.892, 0, 0.883, 0.786, 14)
    b.x(a, 2.166, 1.892, 0, 0.762, 0.333, 14)
    b.x(iron, 2.381, 1.892, 0, 0.619, 0.189, 14)
    lights.x(g, 2.511, 1.892, 0, 0.453, 0.118, 14)
    if not far:
        hoop(b, steel, (2.491, 1.892, 0), 0.611, 0.064, 0.079, 14)
        b.x(black, 2.58, 1.892, 0, 0.232, 0.073, 10)
        lights.x(white, 2.631, 1.892, 0, 0.146, 0.067, 10)
        for i in range(6):
            b.box(graphite, (-1.962 + 0.267 * i, height + 0.244, 0), (0.157, 0.091, 1.861), 0.02)
    for s in sides:
        lights.plate(
            g,
            [
                (-2.06, height - 0.469),
                (-1.846, height - 0.184),
                (-0.349, height - 0.184),
                (-0.484, height - 0.572),
            ],
            1.342 * s,
            0.042,
        )
        b.box(c, (1.098, 1.754, s * 1.164), (2.374, 1.278, 0.368), 0.116, rz=-0.082)
        b.box(black, (1.571, 2.135, 1.352 * s), (1.193, 0.314, 0.166), 0.039, rz=-0.213)
        lights.box(g, (1.672, 2.103, 1.449 * s), (0.914, 0.142, 0.047), 0.02, rz=-0.213)
        b.box(coal, (2.054, 1.128, s * 0.836), (0.392, 0.351, 1.776), 0.054, ry=0.125 * s)
        if not far:
            for j in range(3):
                b.box(
                    coal,
                    (-1.693 + j * 0.515, height - 0.346, 1.386 * s),
                    (0.07, 0.529, 0.092),
                    0.023,
                    rz=-0.284,
                )
            grille(b, -1.245, (height + 0.73) / 2, 1.31 * s, 1.637, height - 2.265, 4, 0.127)
            rail(
                b,
                bronze,
                [
                    (-2.057, 1.411, 1.442 * s),
                    (-2.057, height - 0.708, 1.442 * s),
                    (-0.277, height - 0.708, 1.442 * s),
                    (-0.277, 1.412, 1.442 * s),
                ],
                0.059,
            )
            for j in range(3):
                b.box(iron, (0.069 + 0.313 * j, 1.773, s * 1.395), (0.227, 0.71, 0.168), 0.038, rz=0.339)
                lights.box(g, (0.065 + 0.313 * j, 1.765, s * 1.481), (0.107, 0.461, 0.057), rz=0.339)
            for j in (0.413, 0.982, 1.473):
                b.x(steel, 2.307, 1.121, j * s, 0.11, 0.11, 6)
        # Class-specific silhouette visible even at pursuit distance.
        if name == "raider":
            for i in range(3):
                x = -1.605 + i * 0.591
                length = 1.119 + 0.192 * i
                b.pipe(
                    black,
                    (x, height - 0.331, s * 1.012),
                    (x - 0.491, height - 0.331 + length, 1.126 * s),
                    0.172,
                    10,
                    0.201,
                )
                b.pipe(
                    rim,
                    (x - 0.301, height - 0.331 + length * 0.69, 1.092 * s),
                    (x - 0.441, height - 0.396 + length, 1.111 * s),
                    0.219,
                    10,
                )
                lights.y(fire, x - 0.5, height - 0.336 + length, s * 1.126, 0.158, 0.162, 8)
            for i in range(4):
                z = (i + 0.5) * 0.394 * s
                b.pipe(a, (2.135, 1.076, z), (2.873, 0.192 + 0.126 * i, z), 0.221, 7, 0.031)
            q = rotor(b, (1.628, 1.397, s * 1.535), "z", -1.453)
            cog(q, steel, (0, 0, 0), 0.496, s, 12)
        elif name == "bastion":
            b.plate(c, [(1.522, 0.354), (2.897, 0.321), (2.46, 1.12), (2.101, 1.228)], s * 0.782, 1.553)
            for i in range(3):
                b.box(a, (2.691, 0.719, s * (0.203 + i * 0.517)), (0.158, 0.816, 0.211), 0.031, rz=0.503)
            for i in range(4):
                b.plate(
                    steel,
                    [
                        (-2.172 + i * 1.07, 0.885),
                        (-1.502 + i * 1.07, 0.76),
                        (-1.26 + i * 1.07, 1.001),
                        (-1.201 + i * 1.07, 1.423),
                        (-2.161 + i * 1.07, 1.394),
                    ],
                    s * 1.467,
                    0.27,
                )
                if not far:
                    b.z(black, -1.691 + i * 1.07, 1.141, 1.621 * s, 0.169, 0.118, 8)
            b.x(coal, -0.656, height + 0.399, 1.107 * s, 0.311, 2.581, 10)
            b.x(a, 0.616, height + 0.399, 1.107 * s, 0.375, 0.432, 10)
            b.x(black, 0.846, height + 0.399, 1.107 * s, 0.281, 0.091, 10)
            lights.x(g, 0.919, height + 0.399, 1.107 * s, 0.179, 0.083, 10)
        elif name == "hive":
            for x in (-1.652, -0.791, 0.07):
                for h in (0, 0.609):
                    y = height + 0.422 + h
                    b.z(coal, x + h * 0.419, y, 1.158 * s, 0.405, 0.522, 6)
                    b.z(a, x + h * 0.419, y, 1.417 * s, 0.306, 0.169, 6)
                    lights.z(g, x + h * 0.419, y, 1.537 * s, 0.187, 0.093, 6)
            winglet(b, lights, -0.486, 1.357, s, a, g, 1.742)
            b.pipe(a, (2.19, 1.093, 1.18 * s), (2.719, 0.621, 1.329 * s), 0.159, 7)
            b.pipe(steel, (2.719, 0.621, 1.329 * s), (2.957, 1.271, 0.832 * s), 0.149, 7, 0.019)
        elif name == "ghost":
            for i in range(4):
                x = -1.646 + i * 0.787
                b.pipe(
                    a, (x, 1.441, 1.438 * s), (x - 1.074, 2.542 + 0.446 * (i % 2), s * 1.716), 0.258, 6, 0.053
                )
                lights.pipe(
                    ice,
                    (x - 0.252, 1.867, 1.559 * s),
                    (x - 1.187, 2.636 + 0.447 * (i % 2), s * 1.77),
                    0.096,
                    6,
                    0.019,
                )
            for i in range(4):
                b.pipe(
                    c,
                    (2.267, 1.203, (0.321 + i * 0.326) * s),
                    (2.856, 0.117 + 0.146 * i, (0.382 + i * 0.371) * s),
                    0.159,
                    6,
                    0.015,
                )
            b.pipe(c, (-1.619, height + 0.156, 0.729 * s), (-2.42, height + 1.247, 1.239 * s), 0.239, 7, 0.03)
        elif name == "apocalypse":
            b.box(coal, (-0.714, height + 0.351, s * 0.682), (2.716, 0.648, 0.786), 0.096)
            b.box(a, (0.932, height + 0.392, 0.673 * s), (3.682, 0.417, 0.288), 0.072)
            lights.box(g, (1.628, height + 0.424, 0.831 * s), (2.149, 0.147, 0.096), 0.025)
            b.box(c, (1.196, height + 0.694, 1.014 * s), (2.658, 0.291, 0.231), 0.052)
            for i in range(3):
                b.box(
                    steel,
                    (0.696 + i * 0.391, height + 0.414, 0.966 * s),
                    (0.151, 0.757, 0.181),
                    0.04,
                    rz=-0.252,
                )
            b.plate(coal, [(1.857, 1.236), (2.93, 0.236), (1.62, 0.409)], 1.012 * s, 1.073)
        else:
            for i in range(3):
                x = -1.623 + i * 0.72
                b.pipe(
                    a,
                    (x, height - 0.235, 1.157 * s),
                    (x - 0.481, height + 1.256 - 0.325 * i, 1.477 * s),
                    0.203,
                    7,
                    0.021,
                )
                b.pipe(
                    black,
                    (x, height - 0.113, s * 1.21),
                    (x - 0.256, height + 0.658 - 0.178 * i, 1.412 * s),
                    0.267,
                    7,
                    0.162,
                )
            b.plate(coal, [(1.491, 0.959), (2.39, 0.213), (2.932, 0.144), (2.164, 1.269)], 0.849 * s, 1.527)
            b.pipe(a, (1.917, 1.471, 1.326 * s), (2.817, 0.203, 1.618 * s), 0.226, 8, 0.042)
    if name == "ark":
        turn = rotor(b, (-0.842, 4.691, 0), "x", 0.587)
        hoop(turn, a, (0, 0, 0), 0.984, 0.141, 0.219, 10)
        hoop(lamp(turn), g, (0, 0, 0), 0.829, 0.047, 0.141, 14)
        for i in range(6):
            u = tau * i / 6
            turn.box(black, (0, 0.921 * cos(u), 0.921 * sin(u)), (0.408, 0.406, 0.254), 0.061, rx=u)
        ellipsoid(lights, g, (-0.842, 4.691, 0), (0.376, 0.376, 0.376))
        b.x(black, -0.498, 4.692, 0, 0.162, 0.16, 10)
        b.x(black, -1.206, 4.692, 0, 0.162, 0.16, 10)


def heavy(b, lights, c, a, g, railgun):
    b.y(black, 0, 1.911, 0, 1.337, 0.351, 16, 1.187)
    lights.y(g, 0, 2.057, 0, 1.218, 0.069, 16)
    t = Part("Traverse", b, (0, 2.104, 0))
    t.y(c, 0, 0.063, 0, 1.183, 0.206, 16, 0.969)
    for s in sides:
        t.box(a, (-0.121, 0.499, 0.741 * s), (1.274, 0.736, 0.249), 0.081, rz=0.169)
        t.z(iron, 0, 0.638, 0.887 * s, 0.335, 0.21, 14)
        lamp(t).z(g, 0, 0.638, 1.017 * s, 0.162, 0.108, 12)
    p = Part("Elevation", t, (0, 0.654, 0))
    q = Part("Slide", p)
    ll = lamp(q)
    q.box(coal, (-0.106, 0.069, 0), (1.579, 1.072, 1.449), 0.13)
    q.box(c, (-0.171, 0.476, 0), (1.331, 0.415, 1.557), 0.09)
    if not far:
        for j in range(4):
            q.box(rim, (-0.581 + j * 0.278, 0.7, 0), (0.127, 0.064, 1.159), 0.024)
    if railgun:
        ll.x(g, 1.479, 0, 0, 0.202, 2.14, 12)
        q.x(a, 0.916, 0, 0, 0.461, 0.647, 14)
        for j in sides:
            q.box(c, (1.711, 0, j * 0.396), (2.624, 0.653, 0.364), 0.117)
            ll.box(g, (1.982, 0.029, j * 0.588), (2.191, 0.163, 0.072), 0.021)
            if not far:
                for i in range(4):
                    q.box(steel, (0.939 + i * 0.359, 0.101, j * 0.658), (0.175, 0.633, 0.123), 0.028, rz=0.211)
                q.box(rim, (2.786, 0.02, 0.432 * j), (0.469, 0.712, 0.421), 0.051)
        socket(q, (3.129, 0, 0))
    else:
        for s in sides:
            z = 0.39 * s
            q.x(steel, 1.364, 0.021, z, 0.278, 1.941, 12, 0.199)
            q.x(black, 2.159, 0.021, z, 0.306, 0.428, 12)
            ll.x(g, 2.389, 0.021, z, 0.202, 0.046, 10)
            if not far:
                q.x(a, 1.536, 0.021, z, 0.309, 0.163, 12)
                q.x(iron, 1.034, 0.021, z, 0.323, 0.576, 12)
                q.x(coal, 2.429, 0.021, z, 0.135, 0.061, 10)
            socket(q, (2.466, 0.021, z))


def equip(name, b, lights, c, a, g):
    if name == "command":
        b.box(c, (-0.312, 2.564, 0), (3.247, 1.675, 2.365), 0.158)
        b.box(black, (-0.311, 2.968, 0), (3.346, 0.531, 2.441), 0.088)
        b.box(a, (-0.32, 3.421, 0), (3.435, 0.193, 2.593), 0.047)
        for s in sides:
            lights.box(g, (-0.346, 2.969, s * 1.228), (2.926, 0.246, 0.061))
            for j in range(-2, 3):
                x = -0.276 + 0.574 * j
                b.box(iron, (x, 2.908, 1.27 * s), (0.109, 0.617, 0.091), 0.026, rz=-0.148)
            if not far:
                grille(b, -0.326, 2.178, 1.218 * s, 2.819, 0.436, 3)
            b.y(steel, -1.517, 4.109, 0.946 * s, 0.059, 1.318)
            lights.y(g, -1.517, 4.794, 0.946 * s, 0.076, 0.22, 9)
            b.y(iron, 1.685, 2.266, 0.843 * s, 0.332, 0.894, 12)
        b.y(black, 0.154, 3.682, 0, 0.507, 0.441, 14)
        t = rotor(b, (0.154, 4.012, 0), "y", 1.19)
        t.box(a, (0, 0, 0), (0.362, 0.474, 2.186), 0.083)
        lamp(t).box(g, (0.213, 0.03, 0), (0.071, 0.177, 1.961))
    elif name == "ammo":
        for s in sides:
            for j in range(4):
                x = -1.464 + 0.956 * j
                z = 0.651 * s
                b.y(ruby, x, 2.458, z, 0.392, 1.339, 14)
                b.y(brass, x, 3.264, z, 0.37, 0.39, 12, 0.073)
                lights.y(fire, x, 2.964, z, 0.417, 0.149, 14)
                if not far:
                    b.y(black, x, 2.104, z, 0.421, 0.201, 14)
                    for a1 in (-0.34, 0.34):
                        b.box(cream, (x, 2.531, s * 1.075), (0.483, 0.119, 0.069), 0.022, rz=a1 * 2.33)
            b.box(iron, (0, 1.993, s * 1.113), (4.034, 0.253, 0.193), 0.043)
            if not far:
                b.box(a, (0, 2.774, s * 1.126), (3.839, 0.087, 0.115))
    elif name == "cargo":
        for s in sides:
            for j in sides:
                crates(b, lights, j * 0.993, 2.307, s * 0.649, 1.851, 1.031, 1.228, bronze, honey, s)
                if not far:
                    for r in sides:
                        b.box(brass, (j * 0.993, 2.338, s * 1.326), (1.551, 0.114, 0.087), 0.012, rz=r * 0.499)
                b.box(iron, (j * 0.984, 2.821, 0), (0.104, 0.11, 2.579))
            crates(b, lights, 0, 3.173, 0.56 * s, 2.47, 0.656, 0.91, a, ivory, s)
            lights.box(honey, (0, 2.278, s * 1.331), (0.469, 0.131, 0.078))
    elif name == "repair":
        for s in sides:
            b.box(cream, (0, 2.212, 1.009 * s), (3.931, 0.937, 0.533), 0.117)
            for k in sides:
                b.z("13634d", k * 1.118, 2.22, 1.259 * s, 0.437, 0.166, 14)
                cross(lights, k * 1.118, 2.22, 1.367 * s, 0.594)
            if not far:
                cog(rotor(b, (0, 2.199, 1.331 * s), "z", 1.017), steel, (0, 0, 0), 0.331, s, 10)
        t = Part("Shop", b, (0, 2.348, 0))
        t.box(iron, (0, -0.181, 0), (3.79, 0.588, 1.587), 0.114)
        arm(t, lamp(t), c, g, "medic")
    elif name == "hangar":
        b.box(c, (0, 2.274, 0), (3.991, 0.931, 2.272), 0.128)
        b.box(black, (0, 2.842, 0), (4.208, 0.295, 2.979), 0.071)
        for s in sides:
            b.box(black, (0, 2.241, 1.171 * s), (3.759, 0.7, 0.3), 0.08)
            lights.box(g, (0, 2.501, 1.341 * s), (3.577, 0.083, 0.062))
            for j in range(-1, 2):
                b.box(steel, (j * 1.201, 2.102, 1.384 * s), (0.967, 0.097, 0.289))
                if not far:
                    drone(b, lights, j * 1.193, 2.289, s * 1.434, 0.622, a, g)
            for j in range(-3, 4):
                lights.box(g, (j * 0.572, 3.004, 1.326 * s), (0.321, 0.049, 0.089))
        for j in range(-1, 2):
            drone(b, lights, 1.298 * j, 3.262, 0, 1.189, a, g)
    elif name == "frost":
        for j in range(-1, 2):
            x = j * 1.214
            cask(b, lights, x, 2.609, 0, 0.564, 1.561, navy, ice, True)
            for s in sides:
                b.pipe(steel, (x, 1.872, 0.887 * s), (x, 2.618, 1.224 * s), 0.397, 10, 0.249)
                lights.pipe(cyan, (x, 2.338, 1.104 * s), (x, 3.048, 1.511 * s), 0.279, 8, 0.064)
                if not far:
                    b.y(blue, x, 2.074, 0.953 * s, 0.445, 0.121, 10)
    elif name == "shield":
        b.y(c, 0, 1.968, 0, 1.309, 0.431, 16, 0.844)
        lights.y(g, 0, 2.396, 0, 0.436, 0.547, 12)
        ellipsoid(lights, g, (0, 3.174, 0), (0.529, 0.529, 0.529))
        for s in sides:
            t = rotor(b, (0, 3.167, 0), "y", s * 0.711)
            hoop(
                t, a if s > 0 else steel, (0, 0, 0), 0.994 + 0.163 * s, 0.122, 0.203, 12, "z" if s > 0 else "x"
            )
            if not far:
                hoop(lamp(t), g, (0, 0, 0), 0.863 + 0.163 * s, 0.071, 0.111, 12, "z" if s > 0 else "x")
            b.y(iron, s * 1.609, 2.457, 0, 0.324, 1.389, 10)
            b.y(a, s * 1.609, 3.133, 0, 0.387, 0.289, 10)
            lights.y(g, s * 1.609, 3.452, 0, 0.214, 0.603, 10, 0.036)


def scout(name):
    b = Part("Core")
    lights = lamp(b)
    fly = name == "drone"
    armour = "16645a" if fly else "bc4e25"
    eye = mint if fly else "ff4821"
    b.box(coal, (0, 0, 0), (1.148, 0.689, 1.116), 0.194)
    b.box(armour, (0, 0.209, -0.015), (1.263, 0.491, 1.103), 0.143)
    b.box(black, (0, 0.079, 0.513), (1.045, 0.372, 0.223), 0.068)
    lights.box(eye, (0, 0.088, 0.638), (0.862, 0.158, 0.063))
    if not far:
        for j in [-1, 0, 1]:
            b.box(black, (0, 0.46, -0.179 + j * 0.206), (0.671, 0.078, 0.133), 0.04)
        b.z(iron, 0, -0.087, -0.567, 0.267, 0.232, 10)
        lights.z(eye, 0, -0.096, -0.716, 0.177, 0.147, 10)
    for s in sides:
        if fly:
            b.box(steel, (0.783 * s, 0.107, 0), (0.867, 0.217, 0.44), 0.046)
            hoop(b, graphite, (1.19 * s, 0.191, 0), 0.598, 0.113, 0.216, 14, "y")
            if far:
                lights.y(mint, 1.19 * s, 0.187, 0, 0.466, 0.091, 12)
            else:
                hoop(lights, mint, (1.19 * s, 0.311, 0), 0.573, 0.061, 0.03, 14, "y")
                a = rotor(b, (1.19 * s, 0.231, 0), "y", 32 * s)
                a.y(brass, 0, 0, 0, 0.131, 0.292, 10)
                for j in range(3):
                    a.box(rim, (0, 0, 0), (0.971, 0.063, 0.131), 0.019, ry=j * pi / 3, rx=0.19)
                b.pipe(armour, (0.479 * s, 0.193, -0.29), (0.898 * s, 0.712, -0.763), 0.103, 7, 0.063)
                lights.y(mint, 0.912 * s, 0.712, -0.772, 0.078, 0.115, 7)
        else:
            b.pipe(cream, (0.397 * s, -0.12, 0.488), (0.321 * s, -0.468, 0.927), 0.139, 7, 0.032)
            for i in (-1, 0, 1):
                leg = Part("Tripod", b, (0.461 * s, -0.02, i * 0.322))
                leg.anim = ["rock", "x", 0.269 * s * (-1 if i else 1), 9.21]
                leg.pipe(armour, (0, 0, 0), (0.51 * s, 0.24, 0.283 * i), 0.142, 8, 0.117)
                leg.pipe(steel, (0.51 * s, 0.24, 0.283 * i), (0.678 * s, -0.654, 0.413 * i), 0.143, 8, 0.036)
                if not far:
                    leg.x(black, 0.523 * s, 0.235, 0.291 * i, 0.182, 0.211, 10)
                    lamp(leg).x(amber, 0.648 * s, 0.235, 0.291 * i, 0.084, 0.052, 10)
