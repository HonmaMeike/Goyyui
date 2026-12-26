"""Rolling stock and their folding roof stations. The floor of a socket
stays at the game's original height for the whole family of modules."""

from math import cos, pi, sin, tau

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
    leather,
    navy,
    number,
    paint,
    rail,
    rim,
    rotor,
    ruby,
    sides,
    socket,
    steel,
)

mint, aqua, leaf, green = "7cffe5", "22d9cc", "99e643", "14866b"
rose, blush, lavender, violet = "e96499", "ffcee8", "cb94ff", "7441c9"
cream = "f6dfbc"
paints = [
    ("dd7330", ivory),
    ("39ab87", mint),
    ("e84731", amber),
    ("5bc1e5", ice),
    ("8b5ae8", lavender),
    ("dc649c", blush),
    ("f05631", "ff8c5b"),
    ("1cab95", mint),
    ("2385de", cyan),
    ("31ad77", mint),
    ("477dd0", ice),
    ("85ca32", "cbff66"),
    ("e88c33", ivory),
    ("e4ac46", honey),
    ("345fce", "8fbaff"),
    ("f46838", amber),
    ("8743d4", lavender),
    ("1893a8", aqua),
]


def bogies(b, col, dark=iron, hostile=False):
    b.box(black, (0, 0.744, 0), (4.192, 0.455, 1.852), 0.08)
    b.box(dark, (0, 0.978, 0), (4.292, 0.17, 2.378), 0.055)
    for i in sides:
        x = 1.19 * i
        if not far:
            b.box(black, (2.151 * i, 0.692, 0), (0.29, 0.341, 0.52), 0.041)
            b.box(steel, (2.26 * i, 0.702, 0), (0.127, 0.236, 0.634), 0.042)
            for s in sides:
                b.box(iron, (2.09 * i, 0.751, 0.802 * s), (0.22, 0.232, 0.492), 0.026)
                b.box(dark, (x, 0.67, s * 0.872), (1.864, 0.216, 0.513), 0.048)
                b.box(bronze, (0, 0.792, s * 1.129), (0.95, 0.133, 0.082), 0.031)
        for j in sides:
            axle = Part("Axle", b, (x + 0.445 * j, 0.493, 0))
            axle.anim = ["roll", 0.382]
            if far:
                axle.z(iron, 0, 0, 0, 0.383, 2.29, 16)
            else:
                axle.z(black, 0, 0, 0, 0.136, 2.246)
            for s in sides:
                if far:
                    axle.z(col, 0, 0, s * 1.164, 0.187, 0.096, 12)
                    continue
                axle.z(black, 0, 0, 0.948 * s, 0.414, 0.102, 18)
                axle.z(steel, 0, 0, 1.039 * s, 0.381, 0.161, 18)
                axle.z(iron, 0, 0, 1.131 * s, 0.333, 0.089, 18)
                for n in range(4):
                    axle.box(graphite, (0, 0, 1.187 * s), (0.62, 0.081, 0.044), 0.015, rz=n * pi * 0.25)
                axle.z(col, 0, 0, 1.224 * s, 0.172, 0.108, 10)
                axle.z(black, 0, 0, 1.285 * s, 0.124, 0.067, 10)
                axle.z(rim, 0, 0, 1.329 * s, 0.075, 0.059, 6)
    for s in sides:
        b.box(col, (0, 0.971, s * 1.199), (4.035, 0.074, 0.076))
        if far:
            continue
        for i in range(-5, 6):
            b.z(steel, i * 0.38, 0.973, s * 1.247, 0.026, 0.031, 6)
        for i in sides:
            b.box(dark, (i * 1.19, 0.799, s * 1.168), (1.72, 0.15, 0.187), 0.032)
            for j in sides:
                b.z(rim, i * 1.19 + j * 0.627, 0.796, s * 1.269, 0.044, 0.046, 6)
            rail(
                b,
                black,
                [(i * 1.74, 0.773, s * 1.145), (i * 1.698, 0.53, s * 1.21), (i * 1.621, 0.36, s * 1.223)],
                0.048,
            )


def foundation(b, lights, y, col, glow, flat, index):
    base = navy if col in (blue, "2385de", "345fce", "5bc1e5", "477dd0") else graphite
    b.box(base, (0, (1.011 + y) / 2, 0), (4.025, y - 1.011, 2.084 if flat else 1.894), 0.103)
    b.box(iron, (0, y + 0.064, 0), (4.196, 0.172, 2.407), 0.046)
    if not far:
        b.box(steel, (0, y + 0.151, 0), (3.971, 0.017, 2.244))
        b.box(graphite, (0, y + 0.166, 0), (3.892, 0.033, 2.136), 0.014)
        for x in (-1.89, 1.89):
            for k in range(-4, 5):
                b.box(iron, (x, y + 0.181, k * 0.21), (0.204, 0.022, 0.074))
        for x in (-1, 1):
            b.box(iron, (x * 2.012, (y + 1) / 2, 0), (0.122, y - 0.98, 1.754), 0.056)
            end = 2.087 * x
            if index % 3 == 0:
                # A pair of side-opening blast doors.
                for j in sides:
                    b.box(col, (end, (1.037 + y) / 2, j * 0.379), (0.08, y - 1.201, 0.691), 0.033)
                    b.box(iron, (end + 0.066 * x, y - 0.386, j * 0.379), (0.079, 0.244, 0.523), 0.022)
                    lights.box(glow, (end + 0.117 * x, y - 0.386, j * 0.379), (0.03, 0.131, 0.415))
                    b.box(brass, (end + 0.059 * x, 1.313, j * 0.118), (0.066, 0.179, 0.073), 0.018)
                    b.box(steel, (end + 0.069 * x, 1.168, j * 0.373), (0.077, 0.068, 0.56), 0.012)
            elif index % 3 == 1:
                # Gangway ladder beside a recessed equipment hatch.
                b.box(col, (end, (1.037 + y) / 2, -0.316), (0.091, y - 1.23, 0.852), 0.031)
                for i in range(4):
                    b.box(
                        iron,
                        (end + 0.066 * x, 1.252 + i * (y - 1.516) / 3, -0.32),
                        (0.066, 0.103, 0.633),
                        0.018,
                    )
                    b.box(rim, (end + 0.092 * x, 1.212 + i * (y - 1.378) / 3, 0.478), (0.072, 0.058, 0.696))
                for z in (0.218, 0.742):
                    b.y(steel, end + 0.079 * x, (y + 1.035) / 2, z, 0.043, y - 0.973)
            else:
                for j in sides:
                    for i in range(2):
                        z = (i * 0.425 + 0.227) * j
                        rail(
                            b,
                            brass if not i else col,
                            [
                                (end, 1.049, z),
                                (end + 0.076 * x, 1.243, z),
                                (end + 0.076 * x, y - 0.316, z),
                                (end, y - 0.158, z),
                            ],
                            0.092,
                            9,
                        )
                        b.y(steel, end + 0.076 * x, (y + 1.063) / 2, z, 0.115, 0.144, 10)
            for side in sides:
                b.box(iron, (end, y - 0.116, side * 0.989), (0.191, 0.259, 0.276), 0.036)
                lights.box(
                    fire if x < 0 else glow, (end + 0.099 * x, y - 0.116, side * 0.989), (0.042, 0.099, 0.184)
                )
    for s in sides:
        b.box(col, (0, y - 0.034, s * 1.171), (4.261, 0.146, 0.197), 0.031)
        for x in (-1.978, 1.978):
            b.box(iron, (x, (1.043 + y) / 2, 1.085 * s), (0.186, y - 0.974, 0.233), 0.038)
            lights.box(glow, (x, y - 0.078, 1.284 * s), (0.12, 0.096, 0.047))
            if far:
                continue
            b.box(bronze if flat else steel, (x, (1.079 + y) / 2, 1.226 * s), (0.095, y - 1.312, 0.064), 0.022)
            b.box(brass, (x, 1.119, 1.178 * s), (0.251, 0.161, 0.192), 0.02)
            b.box(iron, (x * 0.829, y + 0.162, s * 0.946), (0.417, 0.093, 0.226), 0.027)
            lights.box(glow, (x * 0.829, y + 0.212, s * 0.946), (0.252, 0.016, 0.071))
            for h in sides:
                b.z(rim, x, 1.195 + (y - 1.411) * (h + 1) / 2, 1.269 * s, 0.036, 0.053, 6)


def cask(b, lights, x, y, z, r, h, color, glow, rad=False):
    b.y(color, x, y, z, r, h, 14)
    for s in sides:
        b.y(iron, x, y + s * h * 0.437, z, r * 1.085, 0.151, 14)
        lights.y(glow, x, y + s * h * 0.294, z, r * 1.009, 0.052, 14)
        if not far:
            b.y(steel, x, y + s * h * 0.504, z, r * 0.847, 0.088, 14)
    if not far:
        b.y(black, x, y + h * 0.5 + 0.082, z, r * 0.463, 0.163, 10)
        b.y(brass, x, y + h * 0.5 + 0.155, z, r * 0.584, 0.052, 12)
    if rad:
        lights.y(glow, x, y, z, r * 1.011, 0.36 * h, 14)


def crates(b, lights, x, y, z, w, h, d, col, glow, s):
    b.box(col, (x, y, z), (w, h, d), 0.068)
    b.box(iron, (x, y + h * 0.44, z), (w + 0.018, h * 0.146, d + 0.016), 0.024)
    if far:
        return
    for j in sides:
        b.box(steel, (x + j * w * 0.327, y, z), (0.078, h + 0.061, d + 0.046), 0.017)
    b.box(iron, (x, y + 0.036, z + d * s * 0.5), (0.315, 0.216, 0.068), 0.024)
    lights.box(glow, (x, y + 0.051, z + s * (d * 0.5 + 0.042)), (0.188, 0.073, 0.023))
    b.box(brass, (x, y - h * 0.408, z + d * s * 0.5), (w * 0.963, 0.055, 0.061), 0.013)


def grille(b, x, y, z, w, h, n, skew=0):
    b.box(black, (x, y, z), (w + 0.114, h + 0.074, 0.088), 0.032)
    for i in range(n):
        b.box(
            steel,
            (x, y + h * ((0.5 + i) / n - 0.5), z + (0.064 if z > 0 else -0.064)),
            (w, 0.073, 0.103),
            0.021,
            rx=skew,
        )


def winglet(b, lights, x, y, s, col, glow, m=1):
    p = [
        (x - 0.89 * m, y - 0.105),
        (x - 0.537 * m, y + 0.19),
        (x + 0.881 * m, y + 0.19),
        (x + 0.47 * m, y - 0.105),
    ]
    b.plate(col, p, s * 1.295, 0.433)
    lights.plate(
        glow,
        [
            (p[0][0] + 0.036, y - 0.094),
            (p[0][0] + 0.146, y - 0.009),
            (p[-1][0] + 0.09, y - 0.009),
            (p[-1][0] - 0.014, y - 0.094),
        ],
        s * 1.537,
        0.029,
    )


def cross(b, x, y, z, k):
    b.box(ice, (x, y, z), (k, 0.317 * k, 0.054))
    b.box(ice, (x, y, z), (0.317 * k, k, 0.055))


def cog(b, c, p, r, s=1, teeth=10):
    x, y, z = p
    b.z(c, x, y, z, r, 0.117, 20)
    if far:
        return
    for i in range(teeth):
        a = i * tau / teeth
        b.box(c, (x + cos(a) * r, y + sin(a) * r, z), (r * 0.376, r * 0.259, 0.106), 0.012, rz=a)
    b.z(graphite, x, y, z + 0.068 * s, r * 0.642, 0.036, 20)
    b.z(bronze, x, y, z + 0.098 * s, r * 0.288, 0.071, 8)
    b.z(brass, x, y, z + 0.146 * s, r * 0.173, 0.036, 6)
    for i in range(5):
        a = i * tau / 5
        b.z(rim, x + cos(a) * r * 0.46, y + sin(a) * r * 0.46, z + 0.09 * s, r * 0.074, 0.052, 6)


def drone(b, lights, x, y, z, k, col, glow):
    b.box(iron, (x, y, z), (0.921 * k, 0.267 * k, 0.442 * k), 0.066 * k)
    b.box(col, (x + 0.173 * k, y + 0.014 * k, z), (0.629 * k, 0.322 * k, 0.539 * k), 0.074 * k)
    lights.box(glow, (x + 0.492 * k, y, z), (0.049 * k, 0.131 * k, 0.311 * k))
    for side in sides:
        b.box(
            rim,
            (x - 0.083 * k, y, z + side * 0.443 * k),
            (0.34 * k, 0.089 * k, 0.58 * k),
            0.023,
            ry=side * 0.455,
        )
        b.x(iron, x - 0.233 * k, y, z + side * 0.647 * k, 0.133 * k, 0.65 * k, 8)
        lights.x(glow, x - 0.57 * k, y, z + side * 0.647 * k, 0.084 * k, 0.066 * k, 8)


def fighting(name, b, lights, s, y, c, g):
    z = 1.148 * s
    if name == "guard":
        for i in range(-2, 3):
            x = i * 0.741
            b.plate(
                c,
                [
                    (x - 0.347, 2.135),
                    (x - 0.345, 1.292),
                    (x - 0.159, 1.079),
                    (x + 0.277, 1.079),
                    (x + 0.347, 1.214),
                    (x + 0.347, 1.872),
                    (x + 0.165, 2.135),
                ],
                s * 1.146,
                0.361,
            )
            b.box(iron, (x, 1.724, 1.326 * s), (0.616, 0.268, 0.097), 0.025)
            lights.box(g, (x, 1.764, 1.386 * s), (0.49, 0.073, 0.032))
            if far:
                continue
            b.box(bronze, (x, 1.256, 1.343 * s), (0.412, 0.063, 0.061))
            for j in sides:
                b.z(steel, x + 0.176 * j, 1.459, 1.359 * s, 0.069, 0.062, 6)
                b.z(iron, x + 0.176 * j, 1.459, 1.395 * s, 0.033, 0.024, 6)
        if not far:
            rail(
                b,
                rim,
                [
                    (-1.89, 2.01, s * 1.346),
                    (-1.61, 2.135, s * 1.402),
                    (1.48, 2.135, s * 1.402),
                    (1.79, 2.02, s * 1.346),
                ],
                0.042,
            )
            number(b, 1, 0, 1.414, s * 1.426, s, 0.24)
    elif name == "sky":
        b.box(c, (0, 1.319, z), (3.58, 0.491, 0.293), 0.094)
        winglet(b, lights, -0.048, 1.522, s, cream, g, 2)
        for i in range(3):
            x = (i - 1) * 0.793
            b.z(navy, x, 1.326, 1.389 * s, 0.322, 0.403, 12)
            lights.z(g, x, 1.326, 1.599 * s, 0.231, 0.043, 12)
            if not far:
                hoop(b, steel, (x, 1.326, 1.641 * s), 0.298, 0.071, 0.081, 12, "z")
                for j in range(3):
                    b.box(iron, (x, 1.326, 1.661 * s), (0.583, 0.047, 0.055), 0.009, rz=j * pi / 3)
                b.z(c, x, 1.326, 1.707 * s, 0.106, 0.088, 10)
        if not far:
            for i in range(3):
                b.box(c, (1.35 + i * 0.144, 1.574, s * 1.521), (0.072, 0.271, 0.035), rz=0.771)
            number(b, 6, -1.527, 1.426, 1.53 * s, s, 0.22)
    elif name == "silo":
        # Side wells stay accessible with the full four deck guns.
        b.box(c, (0, 1.655, s * 1.105), (3.547, 1.014, 0.265), 0.097)
        for i in range(5):
            x = -1.49 + i * 0.706
            angle = -0.398
            b.box(iron, (x, 1.604, s * 1.299), (0.568, 1.034, 0.522), 0.08, rz=angle)
            b.pipe(c, (x + 0.163, 1.973, 1.299 * s), (x + 0.351, 2.424, 1.299 * s), 0.213, 12, 0.066)
            lights.pipe(g, (x + 0.266, 2.211, 1.299 * s), (x + 0.299, 2.28, 1.299 * s), 0.149, 12, 0.128)
            if not far:
                b.box(steel, (x + 0.189, 2.048, s * 1.299), (0.597, 0.113, 0.553), 0.026, rz=angle)
                b.box(bronze, (x - 0.148, 1.251, s * 1.299), (0.612, 0.127, 0.548), 0.018, rz=angle)
                b.box(c, (x, 1.592, s * 1.564), (0.339, 0.502, 0.04), 0.018, rz=angle)
                for j in range(2):
                    lights.box(
                        ivory,
                        (x + 0.017 - 0.05 * j, 1.661 - 0.112 * j, s * 1.596),
                        (0.236, 0.061, 0.018),
                        rz=angle,
                    )
        if s < 0:
            socket(b, (0.28, 2.45, s * 1.3), "Aux")
    elif name == "carrier":
        b.box(black, (0, 1.633, s * 1.054), (3.742, 0.99, 0.23), 0.042)
        for j in sides:
            b.box(c, (0, 1.614 + j * 0.445, s * 1.223), (3.747, 0.171, 0.421), 0.026)
            lights.box(g, (0, 1.634 + j * 0.371, s * 1.377), (3.47, 0.061, 0.064))
        b.box(c, (0, 1.586, s * 1.237), (0.279, 0.83, 0.316), 0.043)
        for j in sides:
            x = j * 0.928
            if not far:
                b.box(navy, (x, 1.392, s * 1.307), (1.324, 0.099, 0.765), 0.024)
                for k in sides:
                    b.box(honey, (x + k * 0.593, 1.451, 1.347 * s), (0.056, 0.021, 0.714))
                cpt = Part("Cradle", b, (x, 1.627, 1.285 * s))
                cpt.anim = ["rock", "x", 0.159, j * 1.662]
                drone(cpt, lamp(cpt), 0, 0, 0.097 * s, 0.761, cream, g)
            else:
                b.box(cream, (x, 1.614, 1.298 * s), (0.88, 0.254, 0.664))
            for k in sides:
                lights.box(ice, (x + k * 0.56, 1.817, s * 1.208), (0.148, 0.072, 0.072))
        if s < 0:
            socket(b, (0.91, 1.781, s * 1.717), "Aux")
    elif name == "maglev":
        b.box(navy, (0, 1.55, 1.066 * s), (3.689, 0.886, 0.339), 0.084)
        for u in sides:
            b.x(c, 0.0, 1.592 + u * 0.292, 1.259 * s, 0.179, 3.578, 12)
            lights.box(g, (0, 1.592 + u * 0.292, 1.446 * s), (3.542, 0.105, 0.048))
        for k in range(-2, 3):
            x = k * 0.683
            b.box(steel, (x, 1.606, 1.397 * s), (0.392, 0.941, 0.29), 0.066, rz=0.214)
            b.box(c, (x, 1.606, 1.569 * s), (0.272, 0.863, 0.162), 0.042, rz=0.214)
            if not far:
                for j in sides:
                    b.z(rim, x - j * 0.064, 1.606 + j * 0.313, 1.659 * s, 0.069, 0.046, 6)
        if not far:
            rail(
                b,
                bronze,
                [(-1.678, 1.42, z), (-1.82, 1.45, 1.514 * s), (-1.82, 1.868, 1.514 * s), (-1.678, 1.88, z)],
                0.091,
            )
    elif name == "sprayer":
        for x in (-1.34, 0.26):
            b.x(c, x + 0.518, 1.583, s * 1.1, 0.447, 1.463, 16)
            for i in (-1, 1):
                b.x(iron, x + 0.522 + i * 0.432, 1.583, s * 1.1, 0.471, 0.147, 14)
                if not far:
                    b.x(steel, x + 0.522 + i * 0.602, 1.583, s * 1.1, 0.463, 0.051, 14)
            if not far:
                b.box(iron, (x + 0.533, 1.583, s * 1.554), (0.572, 0.319, 0.082), 0.034)
            for j, clr in enumerate([ice, amber, leaf]):
                lights.box(clr, (x + 0.363 + j * 0.168, 1.583, 1.612 * s), (0.083, 0.183, 0.039), rz=-0.205)
        if not far:
            for i in sides:
                b.x(steel, 1.576 * i, 1.58, 1.108 * s, 0.285, 0.26, 12)
                rail(
                    b,
                    honey,
                    [
                        (i * 1.612, 1.58, 1.15 * s),
                        (i * 1.774, 1.58, s * 1.336),
                        (i * 1.774, 2.064, s * 1.336),
                        (-i * 1.794, 2.064, s * 1.336),
                    ],
                    0.049,
                )
    elif name == "arcCar":
        b.box(c, (0, 1.65, 1.062 * s), (3.778, 0.866, 0.326), 0.089)
        for j in range(5):
            x = (j - 2) * 0.732
            b.z(iron, x, 1.62, s * 1.204, 0.379, 0.225, 6)
            lights.z(g, x, 1.62, s * 1.336, 0.284, 0.086, 6)
            if far:
                continue
            hoop(b, brass, (x, 1.62, s * 1.387), 0.327, 0.06, 0.088, 6, "z")
            b.z(c, x, 1.62, s * 1.396, 0.203, 0.093, 6)
            b.z(black, x, 1.62, s * 1.448, 0.148, 0.037, 6)
            lights.z(ice, x, 1.62, s * 1.469, 0.086, 0.037, 6)
        if not far:
            for j in sides:
                b.x(bronze, 0, 1.631 + j * 0.406, 1.254 * s, 0.055, 3.57)
    elif name == "zenith":
        b.box(c, (0, 1.622, 1.109 * s), (3.76, 1.027, 0.296), 0.096)
        for j in sides:
            for k in range(3):
                x = (0.691 + k * 0.372) * j
                b.box(cream, (x, 1.649, 1.332 * s), (0.341, 0.927 - 0.104 * k, 0.222), 0.055, rz=j * 0.142)
                lights.box(g, (x, 1.679, 1.453 * s), (0.141, 0.616 - 0.084 * k, 0.043), 0.02, rz=j * 0.142)
        b.z(navy, 0, 1.589, 1.291 * s, 0.498, 0.285, 16)
        lights.z(g, 0, 1.589, 1.468 * s, 0.309, 0.194, 14)
        if far:
            return
        ring = rotor(b, (0, 1.589, 1.541 * s), "z", s * 0.466)
        hoop(ring, brass, (0, 0, 0), 0.433, 0.07, 0.12, 20, "z")
        for j in range(4):
            a = j * pi / 2
            ring.box(cream, (0.39 * cos(a), 0.39 * sin(a), 0), (0.247, 0.121, 0.172), 0.017, rz=a)
        lights.z(ice, 0, 1.589, 1.572 * s, 0.18, 0.05, 14)
    else:
        raise ValueError(name)


def carriage(name, index):
    c, g = paints[index]
    paint(c)
    b = Part("Hull")
    lights = lamp(b)
    y = 2.54 if name in ("cargo", "volt") else (1.87 if name == "sky" else 2.24)
    bogies(b, c)
    foundation(b, lights, y, c, g, name in ("guard", "cargo", "hauler"), index)
    support = name in (
        "cargo",
        "forge",
        "frost",
        "volt",
        "aegis",
        "medic",
        "reactor",
        "biolab",
        "radar",
        "hauler",
    )
    for s in sides:
        (service if support else fighting)(name, b, lights, s, y, c, g)
    if support:
        roof = Part("Roof", b, (0, y + 0.15, 0))
        workspace(name, roof, lamp(roof), c, g)


def service(name, b, lights, s, y, c, g):
    z = s * 1.182
    if name == "cargo":
        for i in range(3):
            x = -1.213 + 1.213 * i
            crates(b, lights, x, 1.72, s * 1.132, 1.155, 1.214, 0.395, c if i != 1 else green, g, s)
            if not far:
                b.box(iron, (x, 1.163, 1.351 * s), (0.944, 0.072, 0.058))
                for j in sides:
                    b.box(brass, (x + 0.306 * j, 2.112, s * 1.368), (0.089, 0.221, 0.041), rz=-0.444)
        if not far:
            rail(
                b,
                steel,
                [(-1.811, 2.302, z), (-1.811, 2.334, 1.428 * s), (1.811, 2.334, 1.428 * s), (1.811, 2.302, z)],
                0.048,
            )
            number(b, 2, 1.226, 1.514, s * 1.375, s, 0.327)
    elif name == "forge":
        b.box(c, (0, 1.529, 1.12 * s), (3.651, 0.889, 0.286), 0.078)
        for x in (-1.301, 1.301):
            b.box(iron, (x, 1.652, 1.302 * s), (0.826, 0.814, 0.189), 0.042)
            lights.box(amber, (x, 1.603, 1.406 * s), (0.613, 0.642, 0.064))
            if not far:
                for j in [-0.233, 0, 0.233]:
                    b.box(black, (x + j, 1.632, s * 1.463), (0.096, 0.742, 0.061), 0.011, rz=-0.103)
        for i, (x, h, r) in enumerate([(-0.388, 1.673, 0.393), (0.406, 1.493, 0.344), (0.154, 1.99, 0.172)]):
            p = rotor(b, (x, h, s * 1.374), "z", (-1 if i == 1 else 1) * 0.72 * 0.393 / r)
            cog(p, brass if i == 0 else steel, (0, 0, 0), r, s, 12 if i == 0 else (10 if i == 1 else 6))
        if not far:
            b.x(brass, 0, 1.139, 1.397 * s, 0.056, 3.69)
            b.x(steel, 0, 2.098, 1.371 * s, 0.046, 3.76)
    elif name == "frost":
        b.box(c, (0, 1.631, 1.081 * s), (3.721, 0.968, 0.213), 0.089)
        for i in range(-2, 3):
            x = i * 0.696
            cask(b, lights, x, 1.565, 1.218 * s, 0.282, 0.916, cream if i % 2 == 0 else navy, ice, True)
            if not far:
                b.box(rim, (x + 0.141, 1.619, 1.487 * s), (0.057, 0.484, 0.048))
        if not far:
            for h in [1.252, 1.895]:
                rail(
                    b,
                    navy,
                    [
                        (-1.861, h, 1.15 * s),
                        (-1.804, h, 1.584 * s),
                        (1.804, h, 1.584 * s),
                        (1.861, h, 1.15 * s),
                    ],
                    0.051,
                )
            number(b, 4, 0.1, 1.567, s * 1.556, s, 0.264)
    elif name == "volt":
        b.box(c, (0, 1.731, s * 1.067), (3.61, 1.216, 0.295), 0.08)
        for k in range(3):
            x = (k - 1) * 1.159
            lights.y(g, x, 1.754, 1.303 * s, 0.266, 1.124, 12)
            for j in range(3 if far else 5):
                b.y(
                    black if j % 2 else bronze,
                    x,
                    1.28 + j * (0.46 if far else 0.231),
                    1.303 * s,
                    0.36,
                    0.141,
                    12,
                )
        if not far:
            rail(
                b,
                brass,
                [
                    (-1.83, 1.299, z),
                    (-1.736, 1.299, 1.752 * s),
                    (-1.736, 2.283, 1.752 * s),
                    (1.746, 2.283, 1.752 * s),
                    (1.746, 1.299, 1.752 * s),
                    (1.858, 1.299, z),
                ],
                0.052,
            )
            b.x(rim, 0, 1.268, 1.701 * s, 0.047, 3.557)
    elif name == "aegis":
        for j in range(-2, 3):
            x = j * 0.739
            outline = [
                (x - 0.354, 1.439),
                (x, 1.039),
                (x + 0.354, 1.439),
                (x + 0.354, 2.072),
                (x - 0.354, 2.072),
            ]
            b.plate(c if j % 2 == 0 else navy, outline, 1.157 * s, 0.463)
            lights.plate(
                g,
                [
                    (x - 0.257, 1.611),
                    (x, 1.306),
                    (x + 0.257, 1.611),
                    (x + 0.257, 1.785),
                    (x, 1.5),
                    (x - 0.257, 1.785),
                ],
                1.398 * s,
                0.035,
            )
            if not far:
                for o in sides:
                    b.z(rim, x + o * 0.234, 1.921, 1.402 * s, 0.044, 0.055, 8)
                b.box(steel, (x, 2.059, s * 1.274), (0.696, 0.119, 0.316), 0.033)
    elif name == "medic":
        b.box(cream, (0, 1.586, 1.122 * s), (3.76, 1.032, 0.39), 0.103)
        for k in sides:
            b.box(c, (1.147 * k, 1.553, s * 1.294), (1.307, 0.65, 0.259), 0.086)
            b.box(black, (1.147 * k, 1.635, 1.432 * s), (1.147, 0.319, 0.123), 0.051)
            lights.box(mint, (1.147 * k, 1.669, 1.492 * s), (1.024, 0.142, 0.057))
            if not far:
                for j in [-0.321, 0.021, 0.361]:
                    b.box(navy, (1.147 * k + j, 1.647, 1.539 * s), (0.045, 0.281, 0.048))
                rail(
                    b,
                    rim,
                    [
                        (0.601 * k, 1.253, 1.39 * s),
                        (0.601 * k, 1.164, 1.502 * s),
                        (1.728 * k, 1.164, 1.502 * s),
                        (1.728 * k, 1.253, 1.392 * s),
                    ],
                    0.03,
                )
        b.z(green, 0, 1.593, s * 1.337, 0.464, 0.198, 16)
        cross(lights, 0, 1.593, 1.453 * s, 0.652)
        if not far:
            hoop(b, brass, (0, 1.593, s * 1.432), 0.454, 0.033, 0.046, 20, "z")
    elif name == "reactor":
        lights.x(cyan, 0, 1.639, 1.026 * s, 0.448, 3.61, 14)
        for j in range(-3, 4):
            x = j * 0.528
            b.x(iron, x, 1.639, 1.026 * s, 0.539, 0.308, 14)
            if not far:
                b.x(steel, x, 1.639, 1.026 * s, 0.555, 0.082, 14)
        for j in sides:
            b.box(c, (0, 1.649 + j * 0.387, 1.533 * s), (3.718, 0.171, 0.164), 0.034)
            if not far:
                b.box(rim, (0, 1.649 + j * 0.387, 1.622 * s), (3.494, 0.059, 0.049))
        if not far:
            b.z(navy, 0, 1.633, 1.621 * s, 0.403, 0.123, 6)
            lights.z(ice, 0, 1.633, 1.709 * s, 0.218, 0.089, 6)
    elif name == "biolab":
        b.box(green, (0, 1.541, 1.084 * s), (3.617, 0.9, 0.244), 0.09)
        for i in range(-1, 2):
            x = 1.202 * i
            b.z(iron, x, 1.589, 1.237 * s, 0.524, 0.351, 16)
            lights.z(g, x, 1.589, 1.427 * s, 0.383, 0.062, 16)
            if far:
                continue
            hoop(b, c, (x, 1.589, 1.474 * s), 0.442, 0.085, 0.092, 16, "z")
            for j in range(3):
                u = j * 2 * pi / 3 + 0.572 * i
                v = x + 0.207 * sin(u)
                w = 1.589 + 0.191 * cos(u)
                b.z(green, v, w, 1.478 * s, 0.108, 0.047, 8)
                lights.z(mint, v - 0.04, w + 0.047, 1.513 * s, 0.029, 0.027, 8)
            b.z(green, x, 1.589, 1.476 * s, 0.055, 0.039, 8)
    elif name == "radar":
        for j in sides:
            x = 1.092 * j
            b.box(c, (x, 1.594, 1.16 * s), (1.452, 1.024, 0.349), 0.082)
            b.box(black, (x, 1.664, 1.339 * s), (1.212, 0.502, 0.056), 0.028)
            lights.box(ice, (x, 1.694, 1.379 * s), (1.097, 0.31, 0.039))
            if not far:
                for k in sides:
                    b.box(iron, (x + k * 0.195, 1.672, 1.406 * s), (0.081, 0.451, 0.058), rz=-0.21)
                b.box(iron, (x, 1.996, s * 1.392), (1.307, 0.108, 0.353), 0.034)
                grille(b, x, 1.282, 1.363 * s, 0.93, 0.143, 2)
        if not far:
            for k in range(5):
                b.box(rim, (0, 1.154 + 0.207 * k, s * 1.265), (0.617, 0.066, 0.07), 0.015)
            for i in sides:
                b.y(steel, 0.231 * i, 1.586, s * 1.192, 0.043, 1.183)
    elif name == "hauler":
        for i in sides:
            x = i * 0.921
            crates(b, lights, x, 1.633, s * 1.193, 1.78, 0.969, 0.463, c, g, s)
            for j in sides:
                b.box(iron, (x, 1.648, s * 1.501), (1.347, 0.122, 0.076), 0.015, rz=j * 0.503)
            b.z(graphite, x, 1.65, s * 1.56, 0.207, 0.107, 8)
            lights.z(g, x, 1.65, s * 1.639, 0.092, 0.074, 8)
            if not far:
                for j in sides:
                    for o in sides:
                        b.z(rim, x + 0.67 * j, 1.628 + o * 0.31, 1.499 * s, 0.052, 0.087, 6)


def arm(b, lights, c, g, kind):
    # A magnetic grab, articulated precision welder and repair claw use
    # different tools but share a powered base and a brass hydraulic ram.
    x = -0.776 if kind == "cargo" else (-1.031 if kind == "medic" else -0.894)
    b.y(iron, x, 0.113, 0, 0.598, 0.223, 16)
    lights.y(g, x, 0.222, 0, 0.487, 0.117, 16)
    q = Part("Hoist", b, (x, 0.245, 0))
    q.anim = ["rock", "y", 0.221 if kind == "cargo" else 0.358, 0.877 if kind == "medic" else 0.631]
    q.y(steel, 0, 0.047, 0, 0.46, 0.139, 16)
    q.box(c, (0, 0.271, 0), (0.659, 0.481, 0.62), 0.065)
    p = (0, 0.406, 0)
    elbow = (0.59, 1.438, 0) if kind == "cargo" else (0.733, 1.251, 0)
    end = (1.95, 1.62, 0) if kind == "cargo" else ((1.921, 0.74, 0) if kind == "forge" else (2.096, 1.097, 0))
    q.pipe(c, p, elbow, 0.248, 8, 0.19)
    q.pipe(c, elbow, end, 0.197, 8, 0.138)
    for i, (xv, yv, zv) in enumerate([p, elbow, end]):
        q.z(iron, xv, yv, zv, 0.26 - i * 0.021, 0.728 - i * 0.091, 12)
        if far:
            continue
        for j in sides:
            q.z(brass, xv, yv, j * (0.354 - 0.046 * i), 0.197 - i * 0.018, 0.091, 12)
            q.z(steel, xv, yv, j * (0.409 - 0.046 * i), 0.119 - i * 0.016, 0.057, 8)
    if not far:
        for s in sides:
            q.pipe(iron, (0.322, 0.191, 0.226 * s), (0.754, 0.845, 0.226 * s), 0.088, 8)
            q.pipe(rim, (0.697, 0.757, 0.226 * s), (0.963, 1.243, 0.226 * s), 0.058, 8)
            q.pipe(
                cream,
                (elbow[0] + 0.18, elbow[1] + 0.029, 0.161 * s),
                (end[0] - 0.241, end[1] + 0.064, 0.161 * s),
                0.061,
            )
            rail(
                q,
                black,
                [
                    (-0.103, 0.469, s * 0.223),
                    (0.087, 1.008, s * 0.223),
                    (0.43, elbow[1] + 0.086, s * 0.218),
                    elbow,
                ],
                0.041,
            )
    x, y, _ = end
    ll = lamp(q)
    if kind == "cargo":
        for s in sides:
            q.y(steel, x, y - 0.347, s * 0.126, 0.038, 0.561)
        q.y(iron, x, y - 0.721, 0, 0.228, 0.194, 14, 0.487)
        q.y(c, x, y - 0.853, 0, 0.491, 0.169, 14)
        ll.y(g, x, y - 0.965, 0, 0.347, 0.079, 14)
        for j in sides:
            crates(b, lights, 0.763, 0.312, j * 0.584, 1.846, 0.568, 0.993, leather if j == 1 else bronze, g, j)
    elif kind == "medic":
        q.y(iron, x, y - 0.184, 0, 0.225, 0.268, 10)
        ll.y(cyan, x, y - 0.336, 0, 0.193, 0.067, 10)
        for s in sides:
            q.pipe(cream, (x, y - 0.244, 0.116 * s), (x, y - 0.39, 0.358 * s), 0.102, 7)
            q.pipe(steel, (x, y - 0.39, 0.358 * s), (x - 0.03, y - 0.649, 0.234 * s), 0.077, 7, 0.044)
            crates(b, lights, -0.991, 0.223, 0.73 * s, 1.35, 0.353, 0.544, cream, g, s)
        b.box(iron, (1.041, 0.13, 0), (1.431, 0.26, 1.478), 0.061)
        b.box(green, (1.041, 0.27, 0), (1.268, 0.058, 1.331), 0.019)
        lights.box(ice, (1.041, 0.311, 0), (0.857, 0.025, 0.234))
        lights.box(ice, (1.041, 0.311, 0), (0.219, 0.026, 0.821))
    else:
        q.pipe(black, end, (x - 0.196, y - 0.286, 0), 0.193, 9, 0.123)
        ll.pipe(amber, (x - 0.187, y - 0.28, 0), (x - 0.323, y - 0.446, 0), 0.079, 9, 0.026)
        b.box(steel, (1.049, 0.122, 0), (1.587, 0.244, 1.431), 0.06)
        b.box(iron, (1.049, 0.266, 0), (1.381, 0.064, 1.231), 0.015)
        lights.box(fire, (1.049, 0.311, 0), (0.861, 0.041, 0.36))
        for j in sides:
            cask(b, lights, -1.451, 0.57, j * 0.729, 0.302, 0.931, ruby, amber)
            if not far:
                b.box(brass, (1.027, 0.369, j * 0.498), (1.486, 0.196, 0.176), 0.021)
                for v in range(4):
                    b.box(iron, (0.569 + v * 0.31, 0.396, j * 0.502), (0.101, 0.174, 0.185), rz=0.359)


def workspace(name, b, lights, c, g):
    if name in ("cargo", "medic", "forge"):
        arm(b, lights, c, g, name)
    elif name == "frost":
        b.box(iron, (0, 0.155, 0), (3.413, 0.316, 1.596), 0.097)
        for i in (-1, 1):
            x = i * 0.813
            b.y(c, x, 0.593, 0, 0.731, 0.637, 20, 0.622)
            lights.y(ice, x, 0.913, 0, 0.588, 0.068, 16)
            b.y(navy, x, 0.977, 0, 0.589, 0.101, 16)
            f = rotor(b, (x, 1.048, 0), "y", i * 2.427)
            for j in range(3 if far else 6):
                a = tau * j / (3 if far else 6)
                f.box(rim, (0.299 * cos(a), 0, -0.299 * sin(a)), (0.464, 0.066, 0.168), 0.026, ry=a, rx=0.196)
            f.y(iron, 0, 0.078, 0, 0.197, 0.141, 12)
            lamp(f).y(cyan, 0, 0.159, 0, 0.119, 0.045, 10)
            if far:
                continue
            hoop(b, cream, (x, 1.043, 0), 0.668, 0.107, 0.15, 18, "y")
            for s in sides:
                rail(
                    b,
                    rim,
                    [
                        (x - 0.66, 0.249, 0.688 * s),
                        (x - 0.499, 0.575, 0.711 * s),
                        (x + 0.499, 0.575, 0.711 * s),
                        (x + 0.66, 0.249, 0.688 * s),
                    ],
                    0.058,
                )
    elif name == "hauler":
        for j in sides:
            for k in sides:
                crates(
                    b, lights, 0.905 * j, 0.523, k * 0.526, 1.716, 0.984, 0.954, leather if j == k else c, g, k
                )
            if not far:
                b.box(iron, (j * 0.917, 1.029, 0), (0.123, 0.066, 2.074))
                b.box(iron, (j * 0.917, 0.531, 1.033), (0.123, 1.074, 0.046))
                b.box(iron, (j * 0.917, 0.531, -1.033), (0.123, 1.074, 0.046))
    elif name == "volt":
        b.box(black, (0, 0.176, 0), (3.306, 0.316, 1.622), 0.092)
        for j in sides:
            x = j * 0.892
            lights.y(g, x, 0.93, 0, 0.272, 1.198, 16)
            for o in range(4):
                b.y(bronze, x, 0.427 + o * 0.313, 0, 0.57 - 0.059 * o, 0.172, 16)
                if not far:
                    b.y(honey, x, 0.449 + o * 0.313, 0, 0.594 - 0.059 * o, 0.053, 16)
            ellipsoid(b, rim, (x, 1.599, 0), (0.482, 0.252, 0.482))
            hoop(lights, g, (x, 1.594, 0), 0.499, 0.119, 0.055, 18, "y")
            if not far:
                rail(b, steel, [(x, 0.379, -0.757), (x, 0.976, -0.757), (x, 0.976, -0.266)], 0.087)
                rail(b, steel, [(x, 0.379, 0.757), (x, 0.976, 0.757), (x, 0.976, 0.266)], 0.087)
    elif name == "aegis":
        for j in range(-1, 2):
            x = j * 1.177
            b.y(iron, x, 0.157, 0, 0.565, 0.342, 12)
            b.y(c, x, 0.359, 0, 0.43, 0.169, 12)
            y = 1.011 if j else 1.247
            b.y(navy, x, (y + 0.398) / 2, 0, 0.196, y - 0.289, 8)
            ellipsoid(lights, g, (x, y, 0), (0.291, 0.291, 0.291))
            r = rotor(b, (x, y, 0), "y", (-1 if not j else 1) * 0.751)
            hoop(r, rim, (0, 0, 0), 0.496, 0.121, 0.212, 6, "z")
            if not far:
                hoop(lamp(r), ice, (0, 0, 0), 0.376, 0.041, 0.118, 6, "z")
                hoop(r, bronze, (0, 0, 0), 0.505, 0.053, 0.091, 6, "x")
                r.box(c, (0, 0.412, 0), (0.351, 0.253, 0.249), 0.051)
    elif name == "reactor":
        b.y(navy, 0, 0.127, 0, 0.911, 0.321, 18)
        lights.y(cyan, 0, 0.864, 0, 0.521, 1.381, 16)
        for v in range(4):
            b.y(c, 0, 0.363 + v * 0.371, 0, 0.781, 0.199, 16)
            if not far:
                b.y(rim, 0, 0.376 + v * 0.371, 0, 0.81, 0.059, 16)
        b.y(iron, 0, 1.566, 0, 0.681, 0.231, 16, 0.442)
        lights.y(ice, 0, 1.689, 0, 0.402, 0.077, 12)
        a = rotor(b, (0, 0, 0), "y", 0.553)
        for i in range(4):
            v = i * pi / 2
            x, z = 0.896 * cos(v), -0.896 * sin(v)
            a.box(graphite, (x, 0.877, z), (0.227, 1.209, 0.366), 0.056, ry=v)
            lamp(a).box(cyan, (1.016 * cos(v), 0.877, -1.016 * sin(v)), (0.078, 0.918, 0.189), 0.025, ry=v)
        for j in sides:
            cask(b, lights, 1.436 * j, 0.539, 0, 0.399, 0.98, cream, g)
    elif name == "biolab":
        # Strong backlight in the tank, a suspended sample on a rotating tray.
        for j in sides:
            x = j * 0.871
            b.y(iron, x, 0.169, 0, 0.74, 0.352, 16)
            b.y(c, x, 0.371, 0, 0.639, 0.103, 16)
            b.y(c, x, 1.56, 0, 0.682, 0.144, 16)
            b.y(iron, x, 1.707, 0, 0.646, 0.17, 16, 0.412)
            lights.y(g, x, 1.823, 0, 0.321, 0.088, 12)
            for k in range(4):
                v = pi * k / 2 + pi / 4
                xx = x + 0.566 * cos(v)
                z = 0.566 * sin(v)
                b.y(steel, xx, 0.952, z, 0.062, 1.159, 8)
                lights.y(g, xx, 0.952, z, 0.069, 0.831, 8)
            lights.y(g, x, 0.929, 0, 0.228, 1.123, 10)
            a = rotor(b, (x, 0.992, 0), "y", j * 0.799)
            for h in range(4):
                p = (0.259 * cos(h * 1.83), -0.308 + h * 0.195, 0.259 * sin(h * 1.83))
                ellipsoid(a, green, p, (0.229, 0.217, 0.233), 9, 5)
                lamp(a).y(mint, p[0], p[1], p[2], 0.24, 0.079, 10)
    elif name == "radar":
        b.y(iron, 0, 0.186, 0, 0.861, 0.341, 18)
        lights.y(g, 0, 0.381, 0, 0.659, 0.131, 16)
        b.y(c, 0, 0.773, 0, 0.424, 0.721, 14, 0.216)
        a = rotor(b, (0, 1.24, 0), "y", 0.68)
        a.z(iron, 0, 0, 0, 0.321, 0.611, 14)
        a.pipe(steel, (0, 0.081, 0), (0.449, 0.403, 0), 0.381, 18, 1.034)
        a.pipe(cream, (0.449, 0.403, 0), (0.511, 0.449, 0), 1.033, 18)
        a.pipe(navy, (0.535, 0.461, 0), (0.603, 0.523, 0), 0.358, 12, 0.135)
        a.pipe(black, (0.548, 0.524, 0), (1.244, 0.981, 0), 0.062)
        ellipsoid(lamp(a), amber, (1.219, 0.982, 0), (0.129, 0.13, 0.129))
        if not far:
            for j in sides:
                a.pipe(bronze, (0.636, 0.497, 0.851 * j), (1.252, 0.998, 0), 0.036)
            for j in sides:
                b.box(c, (j * 1.303, 0.241, 0), (0.662, 0.462, 1.393), 0.065)
                for k in range(-2, 3):
                    b.box(iron, (j * 1.303, 0.494, 0.223 * k), (0.465, 0.06, 0.098))
