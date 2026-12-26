"""Sixteen distinct weapon families with consistent traverse, recoil and
muzzle anchors on the mobile and inspection meshes."""

from math import cos, pi, sin, tau

from cars import cask, cream, drone, green, lavender, mint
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
    wing,
)

swatch = {
    "burst": ("dd8022", "ffbb5b"),
    "frost": ("46b7d8", ice),
    "rocket": ("ed462c", "ff7442"),
    "arc": ("7948e6", "e0adff"),
    "rail": ("19a78c", "69ffbe"),
    "flak": ("d7568a", "ffc6ed"),
    "ember": ("de3627", "ff5f25"),
    "laser": ("df982e", "fff68a"),
    "void": ("7832b3", "c779ff"),
    "orbit": ("ce852a", "ffdc69"),
    "swarm": ("10b79a", mint),
    "barrage": ("df4f25", "ff7d2e"),
    "plasma": ("118dcb", "55f5ff"),
    "saw": ("d58a2e", "ffe0a5"),
    "acid": ("86b725", "c6ff55"),
    "gauss": ("345ccc", "82b6ff"),
}


# First marker is the default sight. A launcher can also have many physical
# mouths. Their number, coordinates and transforms are invariant across LOD.
def ports(b, t, *rest):
    socket(b, t)
    for v in rest:
        socket(b, v, "Port")


def cradle(a, c, g):
    a.y(iron, 0, 0.123, 0, 0.748, 0.246, 18, 0.667)
    a.y(c, 0, 0.281, 0, 0.629, 0.13, 18)
    if not far:
        a.y(steel, 0, 0.138, 0, 0.714, 0.048, 18)
        a.y(black, 0, 0.378, 0, 0.524, 0.083, 16)
        for i in range(12):
            u = i * pi / 6
            a.y(rim, 0.566 * cos(u), 0.353, 0.566 * sin(u), 0.032, 0.04, 6)
    for s in sides:
        a.plate(
            c,
            [(-0.456, 0.315), (0.44, 0.315), (0.259, 0.814), (0.113, 0.942), (-0.236, 0.942)],
            0.531 * s,
            0.211,
        )
        if far:
            continue
        a.z(iron, 0, 0.752, s * 0.653, 0.258, 0.103, 16)
        a.z(steel, 0, 0.752, s * 0.727, 0.19, 0.086, 10)
        a.z(black, 0, 0.752, s * 0.775, 0.128, 0.046, 10)
        lamp(a).z(g, 0, 0.752, s * 0.809, 0.069, 0.032, 8)


def receiver(b, lights, c, g, tall=False):
    b.box(iron, (-0.094, 0.06, 0), (1.09, 0.784, 0.955), 0.119)
    b.box(c, (-0.099, 0.339, 0), (0.924, 0.331, 1.021), 0.072)
    if far:
        return
    b.box(black, (-0.156, 0.496, 0), (0.772, 0.078, 0.821), 0.03)
    for i in range(4):
        b.box(steel, (-0.431 + i * 0.175, 0.544, 0), (0.107, 0.04, 0.632), 0.016)
    b.box(graphite, (-0.65, 0.076, 0), (0.12, 0.608, 0.767), 0.058)
    lights.box(g, (-0.723, 0.133, 0), (0.043, 0.119, 0.512))
    for s in sides:
        b.box(brass, (-0.407, -0.027, s * 0.434), (0.116, 0.637, 0.19), 0.022, rz=-0.143)
        for i in range(3):
            lights.box(g, (-0.361 + i * 0.196, 0.341, s * 0.525), (0.103, 0.149, 0.037), rz=-0.227)


def collar(b, lights, x, y, z, r, g, col=iron, n=12):
    b.x(col, x, y, z, r, 0.235, n)
    if not far:
        b.x(rim, x + 0.116, y, z, r * 0.91, 0.093, n)
        b.x(black, x + 0.159, y, z, r * 0.763, 0.033, n)
    lights.x(g, x + 0.188, y, z, r * 0.509, 0.056, n)


def nest(b, lights, c, g, many):
    if many:
        tubes = [(0, 0.224)]
        for i in range(6):
            tubes.append((0.422 * sin(tau * i / 6 + 0.524), 0.224 + 0.422 * cos(tau * i / 6 + 0.524)))
        b.x(c, 0.069, 0.224, 0, 0.746, 1.371, 12)
        b.x(iron, 0.739, 0.224, 0, 0.763, 0.174, 12)
        if not far:
            for i in range(2):
                b.x(iron, -0.406 + i * 0.822, 0.224, 0, 0.773, 0.121, 12)
                b.x(steel, -0.381 + i * 0.822, 0.224, 0, 0.791, 0.043, 12)
        ports(b, (1.241, 0.224, 0), *[(1.231, y, z) for z, y in tubes])
    else:
        tubes = [(s * 0.451, 0.204 + h * 0.233) for s in [-1, 0, 1] for h in sides]
        b.box(iron, (0.058, 0.204, 0), (1.516, 1.054, 1.44), 0.103)
        b.box(c, (0.024, 0.647, 0), (1.427, 0.301, 1.49), 0.066)
        if not far:
            for j in sides:
                b.box(c, (0.041, 0.122, 0.717 * j), (1.272, 0.702, 0.116), 0.042)
                for i in range(3):
                    lights.box(ivory, (i * 0.215 - 0.208, 0.169, j * 0.791), (0.092, 0.449, 0.043), rz=-0.44)
                b.box(steel, (j * 0.513, 0.764, 0), (0.144, 0.097, 1.476), 0.029)
        ports(b, (1.17, 0.204, 0), *[(1.166, y, z) for z, y in tubes])
    for i, (z, y) in enumerate(tubes):
        if not far:
            b.x(rim, 0.884, y, z, 0.217, 0.229, 8)
            b.x(black, 1.014, y, z, 0.188, 0.076, 8)
            b.x(black, -0.696, y, z, 0.199, 0.131, 8)
            lights.x(amber, -0.776, y, z, 0.131, 0.059, 8)
        lights.x(g if i or not many else ivory, 1.069 if not far else 0.944, y, z, 0.153, 0.261, 9, 0.016)


def rotary(b, lights, c, g):
    receiver(b, lights, c, g)
    r = rotor(b, (0, 0, 0), "x", 0.769)
    ll = lamp(r)
    r.x(c, 0.593, 0, 0, 0.486, 0.461, 14, 0.42)
    r.x(graphite, 1.537, 0, 0, 0.439, 0.293, 14)
    if far:
        r.x(iron, 1.291, 0, 0, 0.362, 1.202, 9)
        ll.x(g, 1.921, 0, 0, 0.313, 0.049, 9)
    else:
        r.x(black, 0.831, 0, 0, 0.391, 0.076, 16)
        r.x(brass, 1.477, 0, 0, 0.466, 0.067, 16)
        r.x(steel, 1.676, 0, 0, 0.453, 0.054, 16)
        r.x(black, 1.69, 0, 0, 0.415, 0.059, 16)
        r.x(steel, 1.189, 0, 0, 0.112, 0.935, 10)
        r.x(brass, 1.785, 0, 0, 0.1, 0.207, 8)
        for i in range(6):
            a = i * tau / 6
            v, w = 0.276 * sin(a), 0.276 * cos(a)
            r.x(steel, 1.32, v, w, 0.1, 1.247, 9)
            r.x(black, 1.926, v, w, 0.125, 0.243, 9)
            ll.x(g, 2.057, v, w, 0.076, 0.036, 9)
            r.x(black, 2.079, v, w, 0.046, 0.024, 8)
            r.box(iron, (0.613, 1.735 * v, 1.735 * w), (0.356, 0.102, 0.097), rz=0, rx=-a)
    ports(b, (2.099, 0, 0))


def jets(b, lights, c, g, cold):
    receiver(b, lights, c, g)
    if cold:
        b.x(navy, 1.096, 0, 0, 0.376, 1.488, 10, 0.297)
        for i in range(3):
            lights.x(g, 0.751 + i * 0.357, 0, 0, 0.418 - i * 0.028, 0.131, 10)
        collar(b, lights, 1.801, 0, 0, 0.369, g, steel, 10)
        if not far:
            for s in sides:
                f = wing(b, (0.347, 0, s * 0.364), ay=-s * 0.188)
                f.plate(
                    cream,
                    [(0, -0.194), (0.892, -0.179), (1.531, 0.063), (0.888, 0.211), (0.018, 0.297)],
                    s * 0.032,
                    0.152,
                )
                lamp(f).box(cyan, (0.632, 0.062, 0.115 * s), (0.892, 0.084, 0.033))
            b.box(rim, (0.926, 0.421, 0), (1.122, 0.094, 0.217), 0.026)
        ports(b, (2.067, 0, 0))
    else:
        b.x(black, 0.836, 0, 0, 0.221, 0.928, 10)
        b.x(c, 1.372, 0, 0, 0.216, 0.785, 12, 0.451)
        b.x(iron, 1.742, 0, 0, 0.472, 0.144, 12)
        lights.x(g, 1.832, 0, 0, 0.369, 0.068, 12)
        if not far:
            lights.x(ivory, 1.874, 0, 0, 0.228, 0.039, 10)
            for k in range(8):
                u = k * tau / 8
                b.pipe(
                    bronze,
                    (1.073, 0.231 * cos(u), 0.231 * sin(u)),
                    (1.792, 0.459 * cos(u), 0.459 * sin(u)),
                    0.046,
                    6,
                )
            b.box(bronze, (1.567, -0.361, 0), (0.857, 0.133, 0.171), 0.033)
            lights.x(amber, 2.021, -0.327, 0, 0.049, 0.139, 8, 0.029)
        for s in sides:
            b.x(ruby, 0.143, 0.351, s * 0.492, 0.239, 1.154, 12)
            if not far:
                for x in (-0.249, 0.546):
                    b.x(black, x, 0.351, s * 0.492, 0.251, 0.138, 12)
                rail(
                    b,
                    brass,
                    [(0.674, 0.351, s * 0.491), (0.897, 0.351, s * 0.491), (1.094, 0, s * 0.283)],
                    0.061,
                    8,
                )
        ports(b, (1.91, 0, 0))


def storm(b, lights, c, g):
    b.box(c, (0, 0.009, 0), (1.016, 0.587, 0.972), 0.126)
    b.y(iron, 0, 0.38, 0, 0.574, 0.336, 12, 0.321)
    lights.y(g, 0, 0.992, 0, 0.243, 0.991, 12)
    for i in range(4):
        b.y(iron, 0, 0.589 + 0.192 * i, 0, 0.462 - 0.033 * i, 0.132, 12)
        if not far:
            b.y(steel, 0, 0.611 + 0.192 * i, 0, 0.474 - 0.033 * i, 0.046, 12)
    if far:
        lights.y(g, 0, 1.548, 0, 0.366, 0.406, 12)
    else:
        ellipsoid(lights, "f5d6ff", (0, 1.538, 0), (0.356, 0.333, 0.356))
        p = rotor(b, (0, 1.537, 0), "y", 1.164)
        hoop(p, c, (0, 0, 0), 0.46, 0.103, 0.113, 14, "y")
        for i in range(3):
            u = i * tau / 3
            p.box(honey, (0.467 * cos(u), 0, -0.467 * sin(u)), (0.147, 0.207, 0.123), 0.02, ry=u)
        for s in sides:
            b.pipe(brass, (0.083, 0.152, s * 0.437), (0.021, 0.781, s * 0.568), 0.073, 9)
            lights.y(g, 0.014, 0.809, s * 0.579, 0.106, 0.206, 10, 0.056)
    ports(b, (0, 1.721, 0))


def flak(b, lights, c, g):
    b.box(graphite, (0, 0.135, 0), (1.018, 0.836, 0.928), 0.082)
    b.box(c, (-0.172, 0.533, 0), (0.762, 0.194, 0.865), 0.043)
    for s in sides:
        z = 0.389 * s
        b.box(c, (0.634, 0.189, z), (1.162, 0.436, 0.466), 0.081)
        b.x(iron, 1.399, 0.178, z, 0.153, 1.376, 10)
        collar(b, lights, 2.032, 0.178, z, 0.203, g, steel, 10)
        if far:
            continue
        b.x(steel, 1.356, 0.178, z, 0.217, 0.348, 10)
        lights.x(g, 1.439, 0.178, z, 0.228, 0.069, 10)
        for i in range(3):
            b.box(black, (0.553 + 0.165 * i, 0.179, s * 0.619), (0.079, 0.289, 0.039), rz=0.31)
        b.box(cream, (0.416, 0.414, z), (0.984, 0.077, 0.21), 0.029)
        b.box(rim, (-0.291, 0.565, 0.424 * s), (0.308, 0.298, 0.207), 0.028, rz=-0.366)
    ports(b, (2.251, 0.178, 0), (2.251, 0.178, -0.389), (2.251, 0.178, 0.389))


def needles(b, lights, c, g):
    receiver(b, lights, c, g)
    b.x(navy, 0.818, 0, 0, 0.269, 0.958, 12)
    lights.x(g, 1.239, 0, 0, 0.152, 1.179, 10)
    for s in sides:
        t = wing(b, (0.328, 0, 0.32 * s), ay=-s * 0.071)
        t.box(navy, (1.125, 0, 0), (2.385, 0.484, 0.259), 0.065)
        ll = lamp(t)
        ll.box(g, (1.178, 0.083, 0.132 * s), (2.148, 0.135, 0.079), 0.022)
        t.box(c, (0.975, -0.189, 0), (2.009, 0.209, 0.339), 0.046)
        if not far:
            t.box(rim, (1.081, 0.231, 0), (2.21, 0.087, 0.273), 0.024)
            for i in range(3):
                t.box(steel, (0.249 + 0.283 * i, -0.11, s * 0.196), (0.078, 0.193, 0.048), rz=-0.32)
            t.box(steel, (2.223, 0, 0), (0.362, 0.544, 0.307), 0.046)
            ll.box(ice, (2.42, 0.042, 0), (0.038, 0.287, 0.146))
    ports(b, (2.776, 0, 0))


def turret(name):
    c, g = swatch[name]
    paint(c, brass)
    a = Part("Traverse")
    cradle(a, c, g)
    p = Part("Elevation", a, (0, 0.761, 0))
    b = Part("Slide", p)
    lights = lamp(b)
    if name == "burst":
        rotary(b, lights, c, g)
    elif name in ("rocket", "barrage"):
        nest(b, lights, c, g, name == "barrage")
    elif name in ("frost", "ember"):
        jets(b, lights, c, g, name == "frost")
    elif name == "arc":
        storm(b, lights, c, g)
    elif name == "flak":
        flak(b, lights, c, g)
    elif name == "rail":
        needles(b, lights, c, g)
    elif name in ("laser", "void", "orbit", "plasma", "gauss"):
        emitter(name, b, lights, c, g)
    elif name == "swarm":
        flight(b, lights, c, g)
    elif name == "acid":
        spray(b, lights, c, g)
    elif name == "saw":
        blades(b, lights, c, g)
    else:
        raise ValueError(name)


def emitter(name, b, lights, c, g):
    if name == "orbit":
        # Star tracker with two independently hinged panels.
        b.box(iron, (0, 0.108, 0), (0.98, 0.797, 0.93), 0.137)
        b.y(c, 0, 0.427, 0, 0.574, 0.314, 12, 0.289)

        def aim(d):
            return (0.8 * d, 0.443 + 0.6 * d, 0)

        b.pipe(cream, aim(0), aim(0.669), 0.221, 16, 0.693)
        b.pipe(iron, aim(0.661), aim(0.743), 0.704, 16)
        lights.pipe(g, aim(0.742), aim(0.776), 0.579, 16)
        b.pipe(black, aim(0.773), aim(0.803), 0.462, 16)
        lights.pipe(ivory, aim(0.806), aim(0.852), 0.261, 16)
        b.pipe(g if far else bronze, aim(0.852), aim(1.339), 0.089, 8)
        lights.pipe(g, aim(1.347), aim(1.505), 0.142, 8, 0.059)
        for s in sides:
            b.pipe(rim, (0.624, 0.912, s * 0.606), aim(1.403), 0.032, 8)
            b.pipe(rim, (0.624 - 0.369 * s, 0.912 + 0.492 * s, 0), aim(1.403), 0.032, 8)
        for s in sides:
            t = wing(b, (0, 0.361, 0.302 * s), ax=-0.421 * s)
            t.box(navy, (-0.089, 0, 0.277 * s), (0.981, 0.137, 0.424), 0.026)
            if far:
                continue
            for i in range(4):
                t.box(blue, (-0.442 + i * 0.235, 0.078, 0.278 * s), (0.2, 0.033, 0.389))
            t.box(brass, (-0.083, 0.001, 0.497 * s), (0.991, 0.168, 0.052), 0.016)
            t.x(steel, -0.11, 0.021, 0.103 * s, 0.127, 1.1, 10)
        ports(b, (1.211, 1.351, 0))
        return
    if name == "void":
        b.box(c, (-0.096, 0.068, 0), (1.263, 0.762, 1.026), 0.106)
        b.x(iron, 0.304, 0.154, 0, 0.574, 0.318, 14)
        ellipsoid(b, black, (1.184, 0.134, 0), (0.413, 0.413, 0.413), 16, 8)
        a = rotor(b, (1.184, 0.134, 0), "x", -1.277)
        hoop(lamp(a), g, (0, 0, 0), 0.497, 0.133, 0.12, 18)
        hoop(a, c, (0, 0, 0), 0.653, 0.052, 0.101, 16)
        if not far:
            # Prograde and retrograde rings around a dark centre.
            t = rotor(b, (1.184, 0.134, 0), "x", 1.516)
            hoop(lamp(t), lavender, (0, 0, 0), 0.547, 0.049, 0.09, 20, "y")
            hoop(lamp(a), ice, (0, 0, 0), 0.449, 0.044, 0.11, 20, "z")
            for j in range(4):
                ang = tau * j / 4
                a.box(steel, (0, 0.626 * cos(ang), 0.626 * sin(ang)), (0.204, 0.17, 0.131), 0.018, rx=ang)
        for s in sides:
            f = wing(b, (0.25, 0.131, 0.428 * s), ay=-0.086 * s)
            f.pipe(navy, (0, 0, 0), (0.461, 0, s * 0.31), 0.16, 8)
            f.x(steel, 0.804, 0, s * 0.309, 0.116, 0.917, 9, 0.072)
            lamp(f).x(g, 1.296, 0, s * 0.309, 0.081, 0.149, 8)
        ports(b, (1.644, 0.134, 0))
        return
    receiver(b, lights, c, g)
    if name == "laser":
        b.x(iron, 0.774, 0, 0, 0.424, 1.048, 12, 0.366)
        lights.x(g, 0.937, 0, 0, 0.451, 0.21, 12)
        b.x(bronze, 1.378, 0, 0, 0.478, 0.344, 12)
        lights.x(g, 1.683, 0, 0, 0.317, 0.466, 12, 0.176)
        if not far:
            hoop(b, brass, (1.624, 0, 0), 0.451, 0.133, 0.186)
            for k in range(8):
                ang = tau * k / 8
                b.box(cream, (0.614, 0.407 * cos(ang), 0.407 * sin(ang)), (0.402, 0.142, 0.174), 0.031, rx=ang)
            a = rotor(b, (1.766, 0, 0), "x", -0.737)
            for k in range(4):
                ang = tau * k / 4
                a.box(brass, (0, 0.359 * cos(ang), 0.359 * sin(ang)), (0.636, 0.121, 0.102), 0.022, rx=ang)
                lamp(a).x(ivory, 0.317, 0.359 * cos(ang), 0.359 * sin(ang), 0.073, 0.116, 8)
        lights.x(white, 1.972, 0, 0, 0.144, 0.226, 12, 0.067)
        ports(b, (2.108, 0, 0))
    elif name == "plasma":
        lights.x(g, 0.956, 0, 0, 0.386, 1.077, 12)
        b.x(iron, 1.584, 0, 0, 0.577, 0.512, 14, 0.502)
        lights.x(g, 1.891, 0, 0, 0.369, 0.144, 14)
        if not far:
            b.x(c, 1.454, 0, 0, 0.599, 0.194, 14)
            hoop(b, rim, (1.897, 0, 0), 0.493, 0.131, 0.174, 14)
            lights.x(ice, 1.964, 0, 0, 0.202, 0.098, 12)
            for k in range(3):
                u = k * tau / 3
                y, z = 0.433 * cos(u), 0.433 * sin(u)
                b.x(graphite, 0.929, y, z, 0.113, 1.053, 8)
                b.x(steel, 0.927, y, z, 0.131, 0.568, 8)
        for s in sides:
            t = wing(b, (0.332, 0, s * 0.421), ay=-0.152 * s)
            t.box(c, (0.554, 0, s * 0.086), (1.262, 0.516, 0.186), 0.063)
            lamp(t).box(g, (0.574, 0, s * 0.187), (0.799, 0.145, 0.06), 0.022)
        ports(b, (2.02, 0, 0))
    elif name == "gauss":
        b.x(navy, 1.407, 0, 0, 0.23, 2.128, 12)
        lights.x(g, 1.289, 0, 0, 0.331, 1.846, 10)
        for k in range(4 if far else 6):
            x = 0.592 + (0.442 if far else 0.29) * k
            b.x(c, x, 0, 0, 0.466 - 0.018 * k, 0.173, 10)
            if not far:
                b.x(steel, x + 0.051, 0, 0, 0.479 - 0.018 * k, 0.067, 10)
        collar(b, lights, 2.532, 0, 0, 0.394, g, iron, 10)
        for s in sides:
            b.box(iron, (1.442, s * 0.374, 0), (2.124, 0.178, 0.289), 0.036)
            if not far:
                lights.box(g, (1.429, s * 0.471, 0), (1.867, 0.051, 0.169))
                b.box(rim, (2.286, 0, 0.324 * s), (0.631, 0.293, 0.154), 0.044)
        ports(b, (2.789, 0, 0))


def flight(b, lights, c, g):
    b.box(c, (0, 0.029, 0), (1.312, 0.75, 1.011), 0.118)
    for i in range(2):
        b.box(iron, (0.214, 0.005 + i * 0.473, 0), (1.612, 0.153, 1.388), 0.049)
        for j in sides:
            z = j * 0.469
            if not far:
                lights.box(g, (0.663, 0.134 + i * 0.474, z), (0.898, 0.084, 0.086))
                b.box(steel, (0.181, 0.156 + i * 0.471, z * 1.302), (1.467, 0.221, 0.132), 0.028, rz=0.066)
            else:
                lights.box(g, (0.434, 0.112 + i * 0.471, z * 1.396), (1.19, 0.106, 0.109))
        drone(b, lights, 0.99, 0.283 + i * 0.48, 0, 0.879, cream if i else c, g)
        if not far:
            for k in sides:
                b.box(c, (0.152, 0.053 + i * 0.48, k * 0.642), (1.196, 0.392, 0.158), 0.061, rz=0.119)
                for j in range(3):
                    lights.box(
                        g, (-0.086 + 0.206 * j, 0.041 + i * 0.48, k * 0.733), (0.094, 0.214, 0.061), rz=-0.468
                    )
                b.x(navy, 1.098, 0.283 + i * 0.48, k * 0.476, 0.121, 0.402, 8)
                lights.x(g, 1.304, 0.283 + i * 0.48, k * 0.476, 0.092, 0.071, 8)
    ports(b, (1.486, 0.539, 0), (1.486, 0.299, 0), (1.486, 0.777, 0))


def spray(b, lights, c, g):
    receiver(b, lights, c, g)
    b.x(green, 1.039, 0, 0, 0.334, 1.347, 12, 0.169)
    for s in sides:
        b.pipe(iron, (1.28, 0, 0), (1.646, 0.031, s * 0.248), 0.114, 8)
        collar(b, lights, 1.747, 0, s * 0.243, 0.21, g, steel, 10)
        if far:
            lights.y(g, -0.211, 0.422, s * 0.397, 0.243, 0.794, 10)
        else:
            cask(b, lights, -0.223, 0.461, s * 0.399, 0.241, 0.966, green, g, True)
            rail(
                b,
                bronze,
                [
                    (0, 0.624, 0.405 * s),
                    (0.433, 0.514, 0.417 * s),
                    (0.914, 0.171, 0.389 * s),
                    (0.986, 0.064, 0.299 * s),
                ],
                0.047,
            )
    if not far:
        for j in range(3):
            b.x(iron, 0.562 + 0.239 * j, 0, 0, 0.394 - 0.041 * j, 0.127, 12)
    ports(b, (1.993, 0, 0), (1.993, 0, -0.243), (1.993, 0, 0.243))


def blades(b, lights, c, g):
    receiver(b, lights, c, g)
    b.box(iron, (0.899, 0.276, 0), (1.551, 0.161, 0.446), 0.036)
    b.box(c, (0.918, -0.219, 0), (1.526, 0.201, 0.487), 0.042)
    t = rotor(b, (1.32, 0.019, 0), "y", -3.458)
    t.y(steel, 0, 0, 0, 0.672, 0.088, 22)
    n = 8 if far else 14
    # Tooth profile includes a forward rake, giving the spinning blade direction.
    t.loft(
        rim,
        [
            [
                (cos(a) * r, y, sin(a) * r)
                for j in range(n)
                for f, r in [(0, 0.62), (0.19, 0.783), (0.44, 0.803)]
                for a in [(j + f) * tau / n]
            ]
            for y in (-0.043, 0.043)
        ],
    )
    if not far:
        hoop(lamp(t), g, (0, 0.056, 0), 0.633, 0.063, 0.047, 22, "y")
        t.y(graphite, 0, 0, 0, 0.455, 0.162, 16)
        t.y(c, 0, 0, 0, 0.327, 0.196, 16)
        for i in range(6):
            t.y(black, 0.383 * cos(tau * i / 6), 0, 0.383 * sin(tau * i / 6), 0.048, 0.183, 8)
        b.y(black, 1.321, 0.304, 0, 0.217, 0.267, 12)
        lights.y(g, 1.321, 0.456, 0, 0.122, 0.068, 10)
    else:
        lights.y(g, 0, 0, 0, 0.539, 0.173, 9)
    ports(b, (2.141, 0.04, 0))
