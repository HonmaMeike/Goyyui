"""Cab designs 02–08. Each has its own front section, truck trim and fixed main battery."""

from math import cos, pi, sin, tau

from metal import (
    Part,
    amber,
    black,
    brass,
    bronze,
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
    lamp_pair,
    navy,
    number,
    rail,
    rim,
    rotor,
    sides,
    steel,
    white,
)

# enamel, lining, ion light, warm/cold glass, dark trim
coats = [
    (),
    ("485277", "ed9c32", "ffac26", "ffed93", "23243c"),
    ("7942d9", "ab83f3", "bf71ff", "dceaff", "352580"),
    ("d7ebff", "498ad3", "55e5ff", "9bfcff", "204482"),
    ("b22618", "ff8a29", "ff6117", "fff280", "411e24"),
    ("ffab21", "ffdc5c", "ffd743", "fff7ad", "5d3840"),
    ("21b594", "fff3cb", "43ffb5", "bdffec", "086474"),
    ("14849a", "e3a340", "6ed7ff", "fff2ac", "0f435f"),
]


def running(b, lights, k, col, edge, tone, glass, dark):
    # Flanged tyres are centred on the two rails. The spoke webs and eccentric
    # counterweights rotate about the real axle, never the origin of the hull.
    b.box(black, (-0.04, 0.805, 0), (5.16, 0.452, 1.665), 0.052)
    b.box(iron, (0, 1.086, 0), (5.456, 0.368, 2.132), 0.088)
    b.box(dark, (-0.02, 1.248, 0), (5.579, 0.211, 2.579), 0.053)
    b.box(col, (0, 1.379, 0), (5.564, 0.127, 2.538), 0.03)
    for s in sides:
        b.box(edge, (-0.012, 1.275, 1.311 * s), (5.454, 0.078, 0.088), 0.018)
        b.box(graphite, (-0.12, 0.995, 1.065 * s), (4.581, 0.131, 0.218))
        for x in (-1.686, 1.686):
            b.box(steel, (x, 0.863, 1.123 * s), (1.795, 0.232, 0.289), 0.048)
            for j in sides:
                b.box(iron, (x + 0.521 * j, 0.852, 1.244 * s), (0.592, 0.171, 0.098), 0.016)
                if not far:
                    for i in range(4):
                        b.y(rim, x + 0.52 * j, 0.771 + i * 0.065, 1.193 * s, 0.126, 0.041, 8)
        if not far:
            for j in range(12):
                b.z(bronze, -2.366 + j * 0.427, 1.306, 1.357 * s, 0.034, 0.029, 6)
            b.box(steel, (-2.416, 0.889, s * 1.27), (0.422, 0.071, 0.183))
            lights.box(fire, (-2.72, 1.525, s * 1.16), (0.136, 0.136, 0.151))
    for i, x in enumerate((-2.186, -1.172, 0, 1.172, 2.186)):
        r = 0.533 if i == 2 else 0.463
        a = Part("Axle" + str(i), b, (x, r + 0.107, 0))
        a.anim = ["roll", r]
        if not far:
            a.z(black, 0, 0, 0, 0.121, 2.01, 8)
        for s in sides:
            a.z(steel, 0, 0, s * 1.026, r, 0.228, 20)
            a.z(iron, 0, 0, s * 1.158, r * 0.844, 0.076, 18)
            a.z(edge, 0, 0, s * 1.201, r * 0.368, 0.093, 12)
            if far:
                continue
            a.z(black, 0, 0, s * 0.918, r + 0.032, 0.043, 20)
            hoop(a, col, (0, 0, 1.202 * s), r * 0.764, 0.06, 0.062, 16, "z")
            for m in range(3):
                a.box(
                    graphite if k in (1, 4, 7) else edge,
                    (0, 0, s * 1.201),
                    (r * 1.35, 0.071, 0.06),
                    0,
                    m * pi / 3,
                )
            a.z(iron, 0, 0, s * 1.264, r * 0.258, 0.047, 10)
            a.z(rim, 0, 0, s * 1.292, r * 0.147, 0.042, 6)
            a.box(edge, (0, 0.258, s * 1.241), (0.28, 0.052, 0.026), 0.01)
    b.box(iron, (-2.809, 0.894, 0), (0.399, 0.245, 0.484), 0.036)
    b.box(steel, (-2.986, 0.891, 0), (0.124, 0.368, 0.667), 0.034)


def cabin(b, lights, k, col, edge, tone, glass, dark):
    # Broad clerestory windows, overhead rain cap and an inset rear access door.
    x = -1.86
    b.box(dark, (x, 2.176, 0), (1.69, 1.741, 2.264), 0.135)
    b.box(col, (x, 1.981, 0), (1.778, 1.042, 2.361), 0.116)
    b.box(iron, (x, 2.669, 0), (1.732, 0.693, 2.309), 0.091)
    b.box(col, (x, 3.083, 0), (1.951, 0.213, 2.597), 0.083)
    b.box(edge, (x, 2.983, 0), (1.894, 0.061, 2.513), 0.017)
    b.box(iron, (x - 0.058, 3.228, 0), (1.23, 0.172, 1.938), 0.054)
    for s in sides:
        j = s * 1.167
        lights.box(glass, (x, 2.674, j), (1.498, 0.473, 0.04), 0.017)
        for d in (-0.751, 0, 0.751):
            b.box(edge, (x + d, 2.684, s * 1.213), (0.072, 0.538, 0.079), 0.017, 0.131)
        b.box(steel, (x, 2.392, s * 1.197), (1.662, 0.098, 0.084))
        if k in (1, 5):
            for yy in (2.61, 2.812):
                b.box(dark, (x, yy, s * 1.235), (1.643, 0.052, 0.055))
        else:
            for u in (-2.24, -1.5):
                lights.box(white, (u, 2.741, s * 1.197), (0.063, 0.272, 0.031), 0, -0.316)
        number(b, k + 1, x - 0.077, 1.879, s * 1.215, s, 0.421)
        rail(
            b, edge, [(-2.619, 1.432, s * 1.249), (-2.619, 2.191, s * 1.249), (-2.438, 2.307, s * 1.249)], 0.036
        )
        b.box(black, (-2.717, 2.655, 0.563 * s), (0.119, 0.613, 0.948), 0.032)
        lights.box(glass, (-2.787, 2.661, 0.563 * s), (0.048, 0.485, 0.813), 0.012)
        b.box(dark, (-2.828, 2.734, 0.563 * s), (0.038, 0.057, 0.814))
        b.box(steel, (-2.824, 1.879, 0.601 * s), (0.105, 0.715, 0.737), 0.054)
        for j in range(3):
            b.box(black, (-2.893, 1.716 + 0.157 * j, 0.597 * s), (0.051, 0.066, 0.478))
        lights.x(fire, -2.829, 1.269, s * 1.043, 0.087, 0.131, 8)
    # Boiler room, electronics bay and the bearing that carries the roof gun.
    b.box(dark, (-0.114, 2.264, 0), (2.17, 1.613, 2.26), 0.143)
    b.box(col, (0, 3.069, 0), (2.303, 0.311, 2.253), 0.107)
    b.box(iron, (0.119, 3.213, 0), (2.057, 0.167, 1.956), 0.041)
    b.y(black, 0.158, 3.312, 0, 0.955, 0.179, 18)
    b.y(edge, 0.158, 3.431, 0, 0.868, 0.068, 22)
    for s in sides:
        for i in range(4):
            v = -0.783 + 0.401 * i
            b.box(iron, (v, 3.18, s * 0.836), (0.136, 0.11, 0.36), 0.027)
        lights.box(tone, (0.126, 3.071, s * 1.153), (1.784, 0.055, 0.038))
        b.box(steel, (-1.091, 2.242, s * 1.178), (0.151, 1.583, 0.157), 0.042)
        b.z(edge, -1.096, 2.827, s * 1.261, 0.079, 0.048, 8)
        if not far:
            for j in (1.477, 2.869):
                b.x(bronze, 0.17, j, s * 1.184, 0.048, 2.294, 8)
            for j in [-0.867, -0.342, 0.614]:
                b.z(steel, j, 2.86, s * 1.216, 0.054, 0.058, 8)


def ram(b, lights, k, col, edge, tone, glass, dark):
    # Split cowcatcher, road lamps and a replaceable serrated blade.
    width = [0, 1.531, 1.389, 1.506, 1.42, 1.399, 1.382, 1.468][k]
    x = [0, 3.426, 3.834, 3.754, 3.699, 3.58, 3.685, 3.555][k]
    b.box(iron, (2.671, 0.962, 0), (1.041, 0.467, 2.48), 0.084)
    for s in sides:

        def blade(c, outline, d, e):
            def at(y, u, m):
                dx = 0.295 if k == 1 else 0.468
                return (x - dx * y - (0.269 if k != 1 else 0.113) * u + m, y, s * u)

            b.loft(c, [[at(y, u, m) for y, u in outline] for m in [d, d + e]])

        blade(iron, [(0.217, 0.01), (1.235, 0.01), (1.235, 1.204), (0.217, width)], -0.27, 0.35)
        blade(col, [(0.359, 0.089), (1.184, 0.089), (1.184, 1.149), (0.359, width - 0.136)], 0.093, 0.046)
        blade(steel, [(0.197, 0.01), (0.346, 0.01), (0.346, width - 0.04), (0.197, width)], 0.016, 0.167)
        if k == 3:
            for j in range(4):
                u = 0.179 + j * 0.278
                blade(
                    ice,
                    [(0.16, u + 0.136), (0.95, u - 0.054), (1.065, u + 0.121), (0.932, u + 0.211)],
                    0.16,
                    0.051,
                )
        elif k in (1, 4):
            for i in range(3):
                u = 0.274 + i * 0.396
                blade(
                    edge, [(0.386, u), (0.386, u + 0.193), (1.123, u - 0.009), (1.123, u - 0.204)], 0.153, 0.051
                )
        else:
            for j in range(2):
                blade(
                    tone if not j else edge,
                    [
                        (0.478 + j * 0.199, 0.136),
                        (0.575 + j * 0.2, 0.136),
                        (0.891 + j * 0.192, 1.163),
                        (0.796 + j * 0.19, 1.163),
                    ],
                    0.157,
                    0.023,
                )
        if not far:
            for j in (0, 1):
                u = 0.116 + 1.031 * j
                blade(
                    bronze,
                    [(0.344, u + 0.087), (0.348, u + 0.17), (1.17, u + 0.035), (1.17, u - 0.022)],
                    0.152,
                    0.035,
                )
    slope = 0.33 if k == 1 else 0.451
    b.box(graphite, (x - 0.191, 0.727, 0), (0.236, 1.17, 0.148), 0.03, slope)


def battlement(b, lights, col, edge, tone, glass, dark):
    b.plate(
        dark,
        [(0.825, 1.357), (2.912, 1.334), (3.111, 1.827), (2.756, 3.053), (2.486, 3.235), (0.824, 3.12)],
        0,
        2.409,
    )
    b.box(col, (1.841, 3.112, 0), (1.945, 0.216, 2.594), 0.073)
    for s in sides:
        z = s * 1.25
        for j in range(3):
            x = -0.71 + 0.60 * j
            b.plate(
                col,
                [
                    (x - 0.23, 1.526),
                    (x + 0.21, 1.526),
                    (x + 0.311, 2.533),
                    (x + 0.15, 2.836),
                    (x - 0.243, 2.743),
                ],
                z,
                0.234,
            )
            lights.box(tone, (x, 2.638, s * 1.38), (0.25, 0.071, 0.049), 0, 0.18)
            for y in (1.71, 2.46):
                b.z(steel, x, y, s * 1.374, 0.075, 0.079, 6)
        b.plate(
            col,
            [(0.903, 1.409), (2.945, 1.256), (3.097, 1.848), (2.742, 2.667), (2.546, 2.878), (0.857, 2.856)],
            z,
            0.259,
        )
        b.box(edge, (1.398, 2.144, s * 1.396), (0.247, 1.374, 0.111), 0.023, 0.181)
        b.box(iron, (2.175, 2.274, s * 1.407), (1.124, 0.812, 0.117), 0.064)
        for j in range(4):
            b.box(steel, (1.81 + j * 0.226, 2.261, s * 1.479), (0.132, 0.564, 0.053), 0.018, 0.263)
        b.box(steel, (2.923, 2.237, 0.814 * s), (0.342, 1.754, 0.596), 0.111, 0.242)
        lights.box(glass, (3.087, 2.493, 0.845 * s), (0.073, 0.228, 0.437), 0.011, 0.242)
        lamp_pair(b, lights, (3.126, 1.552, 0.95 * s), s, 0.183)
    b.x(black, 3.076, 2.118, 0, 0.759, 0.238, 8)
    b.x(brass, 3.219, 2.118, 0, 0.676, 0.136, 8)
    b.x(iron, 3.303, 2.118, 0, 0.561, 0.128, 8)
    lights.x(tone, 3.391, 2.118, 0, 0.391, 0.055, 8)
    b.x(dark, 3.445, 2.118, 0, 0.232, 0.089, 8)
    for j in range(6):
        b.box(graphite, (1.197 + 0.257 * j, 3.223, 0), (0.122, 0.092, 1.885))


def runner(b, lights, col, edge, tone, glass, dark, icewolf=False):
    # Faceted arrow nose. Two streaks flank each windscreen, with independent
    # cooling slats or armoured ears so these sisters read differently at range.
    shape = [(0.446, 1.282), (3.283, 1.223), (3.584, 1.687), (2.933, 2.135), (1.688, 3.074), (0.463, 3.051)]
    b.plate(dark, shape, 0, 2.211)
    b.box(col, (2.536, 2.514, 0), (2.057, 0.183, 2.123), 0.048, -0.638)
    b.box(black, (2.287, 2.843, 0), (0.939, 0.151, 2.071), 0.049, -0.638)
    for s in sides:
        lights.box(glass, (2.319, 2.902, s * 0.468), (0.716, 0.071, 0.824), 0.025, -0.638)
        b.box(rim, (2.431, 2.849, s * 0.955), (1.186, 0.087, 0.087), 0.024, -0.638)
        b.plate(
            col, [(0.78, 1.538), (3.625, 1.47), (3.361, 1.951), (1.952, 2.569), (0.554, 2.704)], s * 1.14, 0.288
        )
        b.plate(edge, [(0.571, 2.814), (1.397, 3.044), (2.956, 2.183), (1.909, 2.379)], s * 1.139, 0.197)
        lights.box(tone, (2.416, 2.068, s * 1.286), (1.793, 0.087, 0.032), 0, -0.313)
        lights.box(tone, (3.422, 1.934, s * 0.66), (0.124, 0.154, 0.712), 0.02, -0.476)
        if icewolf:
            for j in range(3):
                u = 1.407 - 0.514 * j
                b.plate(
                    col,
                    [(u - 0.29, 1.66), (u + 0.264, 1.793), (u + 0.234, 2.743), (u - 0.156, 3.169 + j * 0.115)],
                    s * 1.25,
                    0.223,
                )
                lights.box(tone, (u + 0.01, 2.224, s * 1.364), (0.108, 0.681, 0.065), 0.019, -0.185)
            for j in range(3):
                x = -0.843 + 0.304 * j
                b.box(steel, (x, 2.19, 1.211 * s), (0.222, 1.056, 0.267), 0.036, -0.266)
                lights.box(ice, (x, 2.186, 1.356 * s), (0.057, 0.701, 0.044), 0, -0.266)
            b.plate(iron, [(2.143, 1.549), (3.271, 1.357), (3.508, 1.787), (2.817, 1.854)], s * 1.311, 0.183)
            b.plate(ivory, [(3.018, 0.831), (3.374, 1.642), (2.93, 1.719)], s * 1.321, 0.212)
        else:
            b.x(black, -0.092, 2.099, s * 1.224, 0.428, 2.061, 14)
            for i in range(6):
                x = -0.864 + i * 0.29
                b.x(edge, x, 2.099, s * 1.228, 0.446, 0.117, 14)
                lights.x(tone, x + 0.088, 2.099, s * 1.229, 0.434, 0.071, 14)
            b.plate(col, [(-1.262, 2.916), (0.32, 2.65), (0.763, 2.92), (-1.749, 3.454)], s * 1.263, 0.191)
            lights.box(ice, (-0.539, 3.144, s * 1.376), (1.877, 0.066, 0.054), 0, -0.185)
            b.plate(dark, [(0.71, 1.476), (2.376, 1.476), (1.802, 1.982), (1.162, 2.129)], s * 1.272, 0.206)
            lights.plate(
                tone, [(1.212, 1.578), (2.032, 1.559), (1.737, 1.898), (0.963, 2.116)], s * 1.383, 0.024
            )
    b.box(iron, (3.497, 1.647, 0), (0.374, 0.552, 0.468), 0.087, -0.56)
    lights.box(ice, (3.699, 1.684, 0), (0.079, 0.171, 0.305), 0.035, -0.56)


def furnace(b, lights, col, edge, tone, glass, dark):
    b.x(iron, 1.123, 2.271, 0, 1.054, 3.446, 20)
    for i in range(5):
        x = 0.456 + i * 0.504
        b.x(col, x, 2.271, 0, 1.073, 0.38, 20)
        b.x(bronze, x + 0.16, 2.271, 0, 1.119, 0.124, 20)
        lights.x(tone, x + 0.258, 2.271, 0, 1.051, 0.091, 20)
    b.x(black, 2.941, 2.259, 0, 1.133, 0.436, 16)
    b.x(edge, 3.196, 2.259, 0, 1.049, 0.209, 16)
    b.x(dark, 3.309, 2.259, 0, 0.917, 0.146, 16)
    lights.x(tone, 3.411, 2.259, 0, 0.738, 0.092, 16)
    lights.x(glass, 3.456, 2.259, 0, 0.599, 0.061, 14)
    gate = rotor(b, (3.513, 2.259, 0), "x", 0.561)
    hoop(gate, graphite, (0, 0, 0), 0.587, 0.089, 0.12)
    gate.x(iron, 0, 0, 0, 0.227, 0.171, 8)
    for j in range(8):
        a = tau * j / 8
        gate.box(bronze, (0, 0.394 * cos(a), 0.394 * sin(a)), (0.114, 0.672, 0.146), 0.013, rx=a + 0.51)
        b.x(honey, 3.354, 2.259 + 0.839 * cos(a), 0.839 * sin(a), 0.063, 0.097, 7)
    for s in sides:
        for j in range(2):
            x = -0.747 + j * 0.654
            b.y(black, x, 2.282, s * 1.133, 0.297, 1.587, 12)
            b.y(col, x, 2.804, s * 1.133, 0.357, 0.539, 12, 0.267)
            lights.y(tone, x, 2.473, s * 1.133, 0.307, 0.168)
            b.y(bronze, x, 3.081, s * 1.133, 0.283, 0.103)
            lights.y(amber, x, 3.14, s * 1.133, 0.163, 0.029)
        b.box(iron, (1.413, 1.842, s * 1.164), (2.324, 0.769, 0.433), 0.094)
        for j in range(6):
            x = 0.65 + 0.297 * j
            lights.box(tone, (x, 1.879, s * 1.389), (0.123, 0.393, 0.061), 0, 0.269)
        b.x(brass, 1.506, 2.431, s * 1.109, 0.114, 2.437, 10)
        lamp_pair(b, lights, (3.054, 1.461, s * 1.094), s, 0.235)


def hive(b, lights, col, edge, tone, glass, dark):
    b.plate(
        col,
        [(0.15, 1.447), (2.757, 1.259), (3.419, 1.884), (3.209, 2.516), (2.234, 3.092), (0.607, 3.111)],
        0,
        2.133,
    )
    b.box(black, (2.84, 2.922, 0), (1.074, 0.231, 1.972), 0.053, -0.54)
    for s in sides:
        lights.box(glass, (2.88, 2.996, 0.461 * s), (0.906, 0.068, 0.829), 0.021, -0.54)
        # Two honeycomb banks sunk into a dark recess.
        b.box(black, (0.423, 2.184, 1.161 * s), (2.968, 1.364, 0.288), 0.118)
        for j in range(5):
            x = -0.584 + j * 0.492
            for y in [1.964, 2.516] if j % 2 == 0 else [2.234]:
                b.z(col, x, y, 1.333 * s, 0.324, 0.189, 6)
                b.z(iron, x, y, 1.449 * s, 0.269, 0.076, 6)
                lights.z(tone, x, y, 1.501 * s, 0.15, 0.047, 6)
        b.plate(dark, [(1.866, 1.496), (2.774, 1.624), (3.164, 2.449), (2.146, 2.851)], 1.158 * s, 0.296)
        for v in (1.99, 2.34, 2.66):
            b.box(edge, (v, 2.139, 1.328 * s), (0.158, 0.918, 0.092), 0.023, 0.32)
        b.x(iron, 3.189, 1.711, s * 0.977, 0.353, 0.525, 6)
        lights.x(tone, 3.463, 1.711, s * 0.977, 0.253, 0.115, 6)
        b.pipe(black, (1.631, 3.037, 0.743 * s), (1.942, 3.547, 0.928 * s), 0.051)
        lights.y(tone, 1.942, 3.579, 0.928 * s, 0.109, 0.151, 6)
    b.x(black, 3.366, 2.029, 0, 0.663, 0.376, 6)
    b.x(edge, 3.587, 2.029, 0, 0.536, 0.118, 6)
    lights.x(white, 3.659, 2.029, 0, 0.313, 0.08, 6)


def ambulance(b, lights, col, edge, tone, glass, dark):
    # Rounded bullet cab, porcelain brow, two independent field reservoirs.
    b.x(edge, 1.293, 2.127, 0, 1.147, 2.367, 20, 0.948)
    ellipsoid(b, edge, (2.459, 2.113, 0), (1.186, 0.953, 0.958), 18, 9)
    b.x(col, 1.762, 2.125, 0, 1.132, 0.196, 20)
    lights.x(tone, 1.903, 2.131, 0, 1.084, 0.083, 20)
    for s in sides:
        b.box(dark, (2.751, 2.768, 0.52 * s), (0.88, 0.273, 0.759), 0.113, -0.544, ry=s * 0.23)
        lights.box(ice, (2.836, 2.844, 0.555 * s), (0.675, 0.089, 0.611), 0.034, -0.544, ry=s * 0.23)
        b.x(dark, -0.128, 1.953, s * 1.135, 0.358, 2.163)
        lights.x(tone, -0.094, 1.953, s * 1.137, 0.374, 1.416)
        for x in (-0.956, -0.45, 0.037, 0.649, 0.926):
            b.x(edge, x, 1.953, s * 1.136, 0.402, 0.117)
        b.z(edge, 1.38, 2.22, s * 1.073, 0.58, 0.184, 20)
        b.z(col, 1.38, 2.22, s * 1.186, 0.473, 0.097, 20)
        for w, h in [(0.209, 0.657), (0.657, 0.209)]:
            lights.box(white, (1.38, 2.221, s * 1.254), (w, h, 0.073))
        b.box(steel, (2.681, 1.706, s * 0.858), (1.22, 0.373, 0.43), 0.069, 0.083)
        lamp_pair(b, lights, (3.249, 1.758, s * 0.851), s, 0.154, False)
        lights.box(white, (-0.086, 2.614, s * 1.14), (1.583, 0.104, 0.057))
    b.x(col, 3.452, 2.117, 0, 0.532, 0.297, 20, 0.411)
    lights.x(ice, 3.634, 2.117, 0, 0.329, 0.138, 18, 0.16)


def pioneer(b, lights, col, edge, tone, glass, dark):
    # Observatory cab with armoured portholes, brass ladders and a compass card.
    b.box(col, (1.878, 2.123, 0), (2.029, 1.656, 2.341), 0.183)
    b.box(navy, (1.942, 2.954, 0), (2.198, 0.284, 2.407), 0.078)
    b.box(edge, (1.934, 3.095, 0), (2.082, 0.08, 2.324), 0.022)
    b.box(iron, (2.939, 2.098, 0), (0.375, 1.436, 2.012), 0.123, 0.092)
    b.x(bronze, 3.117, 2.093, 0, 0.824, 0.257, 16)
    b.x(honey, 3.259, 2.093, 0, 0.732, 0.129, 16)
    b.x(dark, 3.354, 2.093, 0, 0.628, 0.184, 20)
    rotor_b = rotor(b, (3.462, 2.093, 0), "x", 0.283)
    for i in range(4):
        q = pi * i / 2
        v, w = cos(q), sin(q)
        rotor_b.box(ivory, (0, 0.28 * v, 0.28 * w), (0.116, 0.529, 0.087), 0.018, rx=q)
        rotor_b.box(brass, (0, 0.598 * v, 0.598 * w), (0.175, 0.182, 0.222), 0.035, rx=q)
    lights.x(ice, 3.549, 2.093, 0, 0.18, 0.12, 12)
    for s in sides:
        for j in range(2):
            x = 1.293 + 0.885 * j
            b.z(dark, x, 2.404, s * 1.179, 0.421, 0.128, 18)
            b.z(edge, x, 2.404, s * 1.273, 0.366, 0.148, 18)
            lights.z(glass, x, 2.404, s * 1.357, 0.296, 0.054, 16)
            b.box(bronze, (x, 2.404, s * 1.392), (0.035, 0.59, 0.04))
        lamp_pair(b, lights, (3.018, 2.741, s * 0.968), s, 0.206)
        b.box(bronze, (2.613, 1.61, s * 1.206), (0.422, 0.767, 0.186), 0.044)
        b.box(iron, (-0.118, 2.195, s * 1.187), (1.587, 1.28, 0.233), 0.094)
        for j in range(4):
            y = 1.79 + 0.247 * j
            b.box(steel, (-0.141, y, s * 1.319), (1.283, 0.097, 0.151), 0, rx=0.27)
        for x in (-0.942, 0.714):
            rail(b, edge, [(x, 1.461, s * 1.31), (x, 2.779, s * 1.312), (x + 0.246, 2.961, s * 1.197)], 0.052)
        lights.box(tone, (1.702, 1.776, s * 1.189), (1.216, 0.093, 0.054))
        b.pipe(brass, (-2.338, 3.084, 0.914 * s), (-2.701, 3.822, 0.914 * s), 0.051)
        lights.y(amber, -2.701, 3.866, 0.914 * s, 0.064, 0.162, 8)


def engine(k):
    from battery import cannon

    b = Part("Hull")
    lights = lamp(b)
    c = coats[k]
    running(b, lights, k, *c)
    cabin(b, lights, k, *c)
    ram(b, lights, k, *c)
    if k == 3:
        runner(b, lights, *c, True)
    else:
        [None, battlement, runner, None, furnace, hive, ambulance, pioneer][k](b, lights, *c)
    cannon(b, k, *c)
