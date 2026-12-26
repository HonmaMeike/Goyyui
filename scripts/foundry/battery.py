"""Eight different fixed batteries, including Spark's bespoke gun in spark.py.
Port order is a contract with salvos.js. Frost uses the middle port, Hive the central one."""

from math import cos, pi, sin, tau

from metal import (
    Part,
    amber,
    black,
    brass,
    bronze,
    ellipsoid,
    far,
    graphite,
    hoop,
    ice,
    iron,
    ivory,
    lamp,
    navy,
    rotor,
    sides,
    socket,
    steel,
    white,
    wing,
)


def cannon(parent, k, col, edge, tone, glass, dark):
    y = Part("Traverse", parent, (0.158, 3.485, 0))
    p = Part("Elevation", y, (0, 0.811, 0))
    b = Part("Slide", p)
    lights = lamp(b)
    y.y(iron, 0, 0.068, 0, 0.807, 0.174, 18)
    y.y(edge, 0, 0.159, 0, 0.746, 0.074, 16)
    y.y(dark, 0, 0.224, 0, 0.657, 0.135, 18)
    for s in sides:
        y.plate(
            col,
            [(-0.781, 0.139), (0.622, 0.139), (0.71, 0.585), (0.317, 1.078), (-0.458, 1.169), (-0.823, 0.661)],
            s * 0.671,
            0.299,
        )
        y.z(iron, 0, 0.811, s * 0.849, 0.436, 0.129, 18)
        y.z(edge, 0, 0.811, s * 0.947, 0.349, 0.121, 16)
        p.z(dark, 0, 0, s * 1.056, 0.282, 0.097, 14)
        p.z(steel, 0, 0, s * 1.119, 0.191, 0.091, 6)
        p.box(ivory, (0, 0, s * 1.167), (0.243, 0.042, 0.044))
        if not far:
            for i in range(5):
                q = tau * i / 5
                y.z(bronze, 0.386 * sin(q), 0.811 + 0.386 * cos(q), s * 0.92, 0.044, 0.063, 6)
    b.box(iron, (-0.124, 0, 0), (1.665, 0.962, 1.069), 0.12)
    b.box(col, (-0.693, 0.384, 0), (1.049, 0.476, 1.119), 0.095)
    b.box(black, (-0.751, 0.643, 0), (0.811, 0.074, 0.911), 0.025)
    for i in range(4):
        lights.box(tone, (-1.019 + i * 0.166, 0.692, 0), (0.072, 0.025, 0.633))
    b.x(dark, -1.062, 0, 0, 0.502, 0.301, 14)
    b.x(edge, -1.256, 0, 0, 0.426, 0.127, 14)
    b.x(black, -1.335, 0, 0, 0.352, 0.103, 12)
    lights.x(tone, -1.416, 0, 0, 0.239, 0.068, 12)
    if k == 1:
        # Eight-sided mortar, laterally opening hydraulic return blocks.
        b.x(black, 1.064, 0, 0, 0.566, 1.715, 12)
        for i in range(3):
            b.x(graphite, 0.616 + i * 0.336, 0, 0, 0.637, 0.211, 12)
            lights.x(tone, 0.737 + i * 0.336, 0, 0, 0.582, 0.079, 12)
        for x, r, d, c in [
            (1.748, 0.828, 0.66, col),
            (2.017, 0.88, 0.121, edge),
            (2.313, 0.762, 0.437, iron),
            (2.554, 0.693, 0.145, steel),
            (2.634, 0.538, 0.036, black),
            (2.662, 0.433, 0.024, tone),
        ]:
            (lights if c == tone else b).x(c, x, 0, 0, r, d, 8)
        b.x(iron, 2.684, 0, 0, 0.31, 0.043, 8)
        lights.x(glass, 2.713, 0, 0, 0.196, 0.042, 8)
        for s in sides:
            a = wing(b, (0.141, 0.035, s * 0.693), ay=-s * 0.333)
            v = lamp(a)
            a.box(iron, (0.832, 0.135, 0.12 * s), (1.428, 0.912, 0.373), 0.091)
            a.box(col, (0.995, 0.241, 0.284 * s), (1.142, 0.735, 0.285), 0.077, -0.133)
            for i in range(3):
                v.box(tone, (0.669 + i * 0.313, 0.191, 0.436 * s), (0.093, 0.441, 0.073), 0.009, 0.32)
            a.x(brass, 0.994, -0.263, 0.265 * s, 0.105, 1.285, 10)
        socket(b, (2.745, 0, 0))
    elif k == 2:
        # Capacitors spiral around a suspended core. The four forks spread.
        b.x(dark, 1.102, 0, 0, 0.368, 2.216, 16)
        for i in range(5):
            x = 0.466 + i * 0.31
            b.x(col, x, 0, 0, 0.502, 0.101, 16)
            lights.x(tone, x + 0.133, 0, 0, 0.44, 0.166, 16)
        ellipsoid(lights, ice, (2.169, 0, 0), (0.427, 0.326, 0.326))
        a = rotor(b, (2.146, 0, 0), "x", 1.351)
        hoop(a, edge, (0, 0, 0), 0.772, 0.081, 0.151, 16)
        for i in range(4):
            q = tau * i / 4 + pi / 4
            sy, sz = cos(q), sin(q)
            a.box(steel, (0, sy * 0.755, sz * 0.755), (0.281, 0.177, 0.314), 0.049, rx=q)
            m = wing(b, (0.161, sy * 0.635, sz * 0.635), ay=-0.237 * sz, az=0.237 * sy)
            v = lamp(m)
            m.box(graphite, (1.389, 0, 0), (2.538, 0.172, 0.258), 0.042, rx=q)
            m.box(col, (2.684, 0, 0), (0.926, 0.28, 0.384), 0.067, rx=q)
            m.box(bronze, (3.02, 0, 0), (0.144, 0.309, 0.402), 0.035, rx=q)
            v.x(ice, 3.152, 0, 0, 0.114, 0.231, 8, 0.034)
            v.box(tone, (1.949, 0.106 * sy, 0.106 * sz), (1.694, 0.073, 0.119), 0, rx=q)
        socket(b, (3.383, 0, 0))
    elif k == 3:
        # Three independent cryo chambers. The central barrel leads.
        b.box(dark, (0.546, 0, 0), (0.605, 0.747, 1.856), 0.091)
        for j in range(-1, 2):
            z = j * 0.624
            y = 0.209 if j == 0 else -0.063
            tip = 3.336 if not j else 2.716
            b.x(graphite, tip * 0.51, y, z, 0.288, tip * 0.82, 10)
            for i in range(3):
                b.x(col, 0.72 + i * 0.526, y, z, 0.332, 0.204, 10)
                lights.x(tone, 0.927 + i * 0.526, y, z, 0.297, 0.207, 10)
            b.x(edge, tip - 0.566, y, z, 0.343, 0.521, 8)
            b.x(dark, tip - 0.193, y, z, 0.261, 0.376, 8, 0.192)
            lights.x(ice, tip, y, z, 0.168, 0.108, 8)
            socket(b, (tip + 0.072, y, z))
        for s in sides:
            a = wing(b, (0.266, 0.16, 0.825 * s), ay=-0.216 * s, az=0.154)
            a.plate(col, [(-0.122, 0.104), (1.481, 0.117), (0.314, 0.618), (-0.134, 0.732)], s * 0.093, 0.191)
            lamp(a).box(tone, (0.508, 0.307, s * 0.207), (1.068, 0.083, 0.054), 0, -0.315)
    elif k == 4:
        # Petalled refractory bell, interrupted barrel bands and vent holes.
        b.x(black, 1.348, 0, 0, 0.55, 1.975, 16)
        for i in range(4):
            b.x(bronze, 0.546 + i * 0.343, 0, 0, 0.617, 0.179, 16)
            lights.x(tone, 0.697 + i * 0.343, 0, 0, 0.567, 0.131, 16)
        b.x(dark, 2.233, 0, 0, 0.887, 0.855, 16, 0.727)
        b.x(brass, 2.649, 0, 0, 0.75, 0.165, 16)
        b.x(iron, 2.798, 0, 0, 0.622, 0.18, 16)
        lights.x(amber, 2.878, 0, 0, 0.483, 0.089, 16)
        lights.x(white, 2.926, 0, 0, 0.342, 0.059, 12)
        for i in range(6):
            q = tau * i / 6
            u, v = cos(q), sin(q)
            a = wing(b, (0.514, 0.607 * u, 0.607 * v), ay=-v * 0.239, az=u * 0.239)
            a.box(col, (0.96, u * 0.237, v * 0.237), (1.915, 0.26, 0.506), 0.058, rx=q)
            a.box(graphite, (1.681, 0.327 * u, 0.327 * v), (0.41, 0.231, 0.488), 0.061, rx=q)
            g = lamp(a)
            for j in range(3):
                g.box(tone, (0.477 + j * 0.332, 0.379 * u, 0.379 * v), (0.155, 0.067, 0.327), 0, rx=q)
        socket(b, (2.987, 0, 0))

    elif k == 5:
        # One centre tube plus six around it. All seven sockets are retained.
        b.x(dark, 0.859, 0, 0, 0.996, 0.941, 6)
        b.x(edge, 1.068, 0, 0, 1.048, 0.139, 6)
        b.x(col, 1.389, 0, 0, 1.019, 0.425, 6)
        for i in range(7):
            q = tau * (i - 1) / 6
            u, v = (0.583 * cos(q), 0.583 * sin(q)) if i else (0, 0)
            b.x(iron, 1.692, u, v, 0.304, 0.315, 6)
            b.x(bronze, 1.829, u, v, 0.257, 0.178, 6)
            b.x(black, 1.927, u, v, 0.213, 0.065, 6)
            lights.x(glass, 1.994, u, v, 0.138, 0.21, 6, 0.02)
            socket(b, (2.096, u, v))
        for s in sides:
            a = wing(b, (0.154, 0.22, 0.802 * s), ay=-s * 0.421)
            a.box(dark, (0.654, 0.092, 0.232 * s), (1.266, 0.877, 0.294), 0.096)
            a.box(col, (0.655, 0.175, 0.39 * s), (1.248, 0.699, 0.181), 0.074)
            lamp_b = lamp(a)
            for j in range(3):
                lamp_b.z(tone, 0.382 + j * 0.271, 0.199, 0.489 * s, 0.132, 0.034, 6)
    elif k == 6:
        # Twin pulse lenses with counter-rotating medical vanes.
        b.x(dark, 0.638, 0, 0, 0.432, 1.034, 14)
        lights.x(tone, 1.674, 0, 0, 0.142, 1.757, 14)
        for x, r, rpm in [(0.962, 0.857, 1.388), (1.811, 0.987, -1.147), (2.573, 0.67, 1.781)]:
            a = rotor(b, (x, 0, 0), "x", rpm)
            g = lamp(a)
            hoop(a, edge, (0, 0, 0), r, 0.142, 0.199, 22)
            hoop(g, tone, (0, 0, 0), r - 0.141, 0.079, 0.083, 22)
            for j in range(4):
                q = pi / 2 * j
                u, v = cos(q), sin(q)
                a.box(col, (0, r * u, r * v), (0.39, 0.217, 0.408), 0.055, rx=q)
                g.box(white, (0.191, r * u, r * v), (0.029, 0.109, 0.21), 0, rx=q)
        ellipsoid(lights, ice, (2.54, 0, 0), (0.378, 0.244, 0.244))
        socket(b, (2.917, 0, 0))
    elif k == 7:
        # A brass astrolabe carries a beacon between two independently rotating dials.
        b.x(iron, 0.749, 0, 0, 0.463, 1.444, 14)
        b.x(edge, 1.324, 0, 0, 0.585, 0.347, 16)
        b.x(navy, 1.593, 0, 0, 0.512, 0.332, 14, 0.317)
        for x, r, n in [(1.881, 1.073, 8), (2.681, 0.813, 6)]:
            a = rotor(b, (x, 0, 0), "x", 0.585 if n == 8 else -1.123)
            g = lamp(a)
            hoop(a, brass, (0, 0, 0), r, 0.11, 0.113, 24)
            hoop(g, tone, (0.022, 0, 0), r - 0.126, 0.057, 0.076, 22)
            for i in range(n):
                q = tau * i / n
                u, v = cos(q), sin(q)
                a.box(col, (0, r * u, r * v), (0.24, 0.244, 0.179), 0.034, rx=q)
                g.box(glass, (0.134, r * u, r * v), (0.047, 0.166, 0.099), 0, rx=q)
        ellipsoid(lights, tone, (2.267, 0, 0), (0.59, 0.446, 0.446), 16, 8)
        for j in range(4):
            q = tau * j / 4 + pi / 4
            y, z = cos(q), sin(q)
            b.pipe(bronze, (0.921, 0.402 * y, 0.402 * z), (3.261, 0.662 * y, 0.662 * z), 0.092)
            lights.x(glass, 3.241, 0.662 * y, 0.662 * z, 0.087, 0.163, 8)
        socket(b, (2.875, 0, 0))
