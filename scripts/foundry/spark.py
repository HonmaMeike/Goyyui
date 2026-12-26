"""Spark prototype, adapted to the live rolling stock library."""

from math import cos, pi, sin, tau

import bpy
from metal import (
    Part,
    amber,
    attach,
    black,
    brass,
    bronze,
    cyan,
    deep,
    far,
    fire,
    graphite,
    honey,
    ice,
    iron,
    ivory,
    leather,
    navy,
    red,
    rim,
    ruby,
    sides,
    steel,
    vermilion,
    white,
)


def spark():
    body = Part("Ember")
    glass = Part("Lanterns", body, lamp=True)
    w = body.box
    g = glass.box
    # Main load-bearing frame and suspended deck.
    w(iron, (-0.14, 1.05, 0), (5.82, 0.43, 2.10), 0.068)
    w(black, (-0.16, 0.814, 0), (5.45, 0.26, 1.56), 0.065)
    w(graphite, (-0.01, 1.255, 0), (6.05, 0.226, 2.58), 0.06)
    w(ruby, (0, 1.41, 0), (5.93, 0.14, 2.50), 0.033)
    w(iron, (-3.10, 0.78, 0), (0.44, 0.24, 0.36), 0.04)
    w(steel, (-3.26, 0.78, 0), (0.15, 0.37, 0.52), 0.035)
    for s in sides:
        w(brass, (0.03, 1.305, s * 1.285), (5.93, 0.049, 0.034))
        w(iron, (-0.60, 0.975, s * 1.09), (4.16, 0.096, 0.084))
        w(black, (0.13, 1.12, s * 1.161), (5.35, 0.104, 0.156))
        for i in range(10):
            body.z(rim, -2.65 + i * 0.56, 1.224, s * 1.293, 0.033, 0.038, 6)
        for i in (-2.44, 2.27):
            w(steel, (i, 0.92, s * 1.04), (0.9, 0.38, 0.37), 0.065)
            w(black, (i, 0.9, s * 1.22), (0.67, 0.18, 0.073))
        # Rear steps and handrails.
        for j in range(2):
            w(steel, (-2.74, 0.74 + j * 0.276, s * 1.276), (0.46, 0.07, 0.22))
            body.pipe(bronze, (-2.96, 0.76, s * 1.29), (-2.96, 1.25, s * 1.29), 0.031, 7)
        body.z(iron, -2.73, 1.61, s * 1.21, 0.125, 0.214, 10)
        glass.z(fire, -2.73, 1.61, s * 1.332, 0.087, 0.041, 10)

    # Three drivers with steel tires, cast spokes and separately animated side rods.
    for i, x in enumerate((-1.25, -0.14, 0.97)):
        a = Part("Driver" + str(i), body, (x, 0.642, 0))
        a.z(black, 0, 0, 0, 0.11, 2.12, 8)
        for s in sides:
            if far:
                a.z(steel, 0, 0, 1.003 * s, 0.528, 0.218, 12)
                a.z(iron, 0, 0, 1.137 * s, 0.423, 0.086, 10)
                a.z(bronze, 0, 0, 1.211 * s, 0.169, 0.092, 8)
                continue
            a.z(iron, 0, 0, 0.89 * s, 0.553, 0.065, 20)
            a.z(steel, 0, 0, 1.001 * s, 0.528, 0.219, 24)
            a.z(black, 0, 0, 1.12 * s, 0.467, 0.05, 24)
            a.z(ruby, 0, 0, 1.151 * s, 0.419, 0.032, 20)
            a.z(iron, 0, 0, 1.175 * s, 0.374, 0.027, 20)
            for j in range(5):
                a.box(vermilion, (0, 0, s * 1.197), (0.784, 0.056, 0.034), 0, pi * j / 5)
            a.z(bronze, 0, 0, s * 1.218, 0.178, 0.065, 14)
            a.z(brass, 0, 0, s * 1.252, 0.120, 0.029, 12)
            a.z(black, 0, 0, s * 1.277, 0.080, 0.043, 8)
            a.z(rim, 0, 0.237 * s, 1.25 * s, 0.103, 0.102, 10)
    for i, x in enumerate((-2.31, 2.025)):
        a = Part("Truck" + str(i), body, (x, 0.494, 0))
        a.z(iron, 0, 0, 0, 0.106, 2.26, 8)
        for s in sides:
            a.z(steel, 0, 0, 0.965 * s, 0.381, 0.25, 16)
            if far:
                continue
            a.z(iron, 0, 0, 1.126 * s, 0.322, 0.13, 16)
            a.z(bronze, 0, 0, 1.201 * s, 0.22, 0.08, 12)
            a.z(black, 0, 0, 1.231 * s, 0.132, 0.1, 10)
            a.box(steel, (0, 0, 1.296 * s), (0.313, 0.075, 0.048))
    for s, key in zip(sides, "LR"):
        a = Part("Link" + key, body, (-0.14, 0.642 + 0.237 * s, 1.335 * s))
        a.box(rim, (0, 0, 0), (2.325, 0.131, 0.069), 0.02)
        a.box(graphite, (0, 0, 0.035 * s), (2.10, 0.037, 0.019))
        for x in () if far else (-1.11, 0, 1.11):
            a.z(bronze, x, 0, 0, 0.123, 0.107, 12)
            a.z(brass, x, 0, 0.066 * s, 0.083, 0.048, 8)
            a.z(iron, x, 0, 0.10 * s, 0.052, 0.037, 6)
        # A crosshead and a fixed length main rod hinged to the central driver.
        a = Part("Rod" + key, body, (-0.14, 0.642 + 0.237 * s, 1.449 * s))
        a.obj.rotation_euler.y = s * 0.13
        a.box(steel, (0.91, 0, 0), (1.82, 0.10, 0.065), 0.017)
        a.box(ivory, (0.91, 0.032, 0.035 * s), (1.68, 0.022, 0.021))
        for x in (0, 1.82):
            a.z(iron, x, 0, 0, 0.11, 0.084, 12)
            a.z(honey, x, 0, 0.061 * s, 0.062, 0.05, 8)
        w(iron, (2.07, 0.716, s * 1.334), (0.76, 0.47, 0.48), 0.095)
        body.x(graphite, 2.054, 0.725, s * 1.337, 0.241, 0.64, 12)
        for x in (1.801, 2.329):
            body.x(brass, x, 0.725, s * 1.337, 0.248, 0.06, 12)
        w(steel, (1.601, 0.646, s * 1.44), (0.643, 0.092, 0.12))
        body.x(black, 2.454, 0.725, s * 1.337, 0.167, 0.063, 12)

    # Reinforced cab, warm inset glass, brass gutters, louvers, handles and plates.
    w(ruby, (-2.046, 2.087, 0), (1.83, 1.234, 2.261), 0.109)
    w(red, (-2.054, 2.084, 0), (1.818, 1.162, 2.389), 0.066)
    w(iron, (-2.061, 2.967, 0), (1.763, 0.972, 2.204), 0.11)
    w(graphite, (-2.104, 3.474, 0), (2.011, 0.294, 2.636), 0.108)
    w(iron, (-2.146, 3.635, 0), (1.844, 0.13, 2.38), 0.054)
    w(brass, (-2.04, 3.365, 0), (2.006, 0.068, 2.599), 0.03)
    w(red, (-2.17, 3.726, 0), (1.132, 0.137, 1.915), 0.059)
    for j in range(5):
        w(iron, (-2.589 + j * 0.21, 3.798, 0), (0.117, 0.052, 1.513))
    for s in sides:
        w(vermilion, (-2.034, 2.47, s * 1.202), (1.834, 0.131, 0.093), 0.031)
        w(brass, (-2.045, 2.374, 1.218 * s), (1.841, 0.061, 0.054))
        w(bronze, (-2.028, 2.964, 1.11 * s), (1.697, 0.81, 0.11), 0.036)
        for j, x in enumerate([-2.432, -1.657]):
            w(iron, (x, 2.956, s * 1.186), (0.721, 0.729, 0.11), 0.043)
            g(amber, (x, 2.956, s * 1.249), (0.61, 0.627, 0.048), 0.019)
            g(ivory, (x, 2.843, s * 1.275), (0.603, 0.354, 0.017))
            w(leather, (x, 3.099, s * 1.292), (0.623, 0.043, 0.046))
            g(white, (x + 0.166, 2.892, s * 1.288), (0.045, 0.42, 0.014), 0, -0.31)
        # Front and rear windshields.
        for j in sides:
            w(iron, (-2.061 + j * 0.89, 2.943, s * 0.544), (0.068, 0.76, 0.947))
            g(amber, (-2.061 + j * 0.943, 2.937, s * 0.549), (0.04, 0.605, 0.795))
            g(ivory, (-2.061 + j * 0.972, 2.841, s * 0.549), (0.026, 0.373, 0.776))
            w(graphite, (-2.061 + j * 0.99, 3.051, s * 0.549), (0.029, 0.047, 0.81))
            w(red, (-2.062 + j * 0.851, 2.918, s * 1.102), (0.145, 0.901, 0.193), 0.048)
        for y in (1.51, 2.363, 3.236):
            body.z(honey, -2.844, y, s * 1.29, 0.037, 0.04, 6)
        body.pipe(brass, (-2.948, 1.522, s * 1.313), (-2.948, 2.92, s * 1.313), 0.031, 8)
        for y in (1.51, 2.9):
            body.z(bronze, -2.943, y, s * 1.232, 0.054, 0.215, 8)
        # Raised brass fleet number and borders.
        w(brass, (-2.085, 1.938, 1.21 * s), (1.27, 0.678, 0.088), 0.04)
        w(iron, (-2.085, 1.938, 1.261 * s), (1.143, 0.549, 0.062), 0.022)
        for dz in (-0.166, 0.166):
            w(ivory, (-2.085 - 0.141 * s, 1.938 + dz, 1.303 * s), (0.244, 0.065, 0.027))
        for dx in (-0.107, 0.107):
            w(ivory, (-2.085 + (-0.141 + dx) * s, 1.938, 1.303 * s), (0.064, 0.293, 0.027))
        w(ivory, (-2.085 + 0.201 * s, 1.938, 1.303 * s), (0.072, 0.392, 0.027))
        w(ivory, (-2.085 + 0.152 * s, 2.07, 1.303 * s), (0.127, 0.078, 0.031), 0, s * 0.496)
        for side in sides:
            body.z(honey, -2.084 + 0.465 * side, 1.938, 1.302 * s, 0.035, 0.03, 6)
        # Loudhailer and roof side running lights.
        body.x(bronze, -1.401, 3.661, s * 0.884, 0.102, 0.42, 10, 0.151)
        body.x(brass, -1.157, 3.661, s * 0.884, 0.152, 0.129, 12, 0.178)
        body.x(black, -1.084, 3.661, s * 0.884, 0.135, 0.025, 12)
        glass.x(amber, -1.061, 3.661, s * 0.884, 0.075, 0.023, 8)

    # Cab rear is visible from the running battle camera.
    w(deep, (-2.988, 1.949, 0), (0.088, 1.057, 1.842), 0.038)
    w(graphite, (-3.054, 1.956, 0), (0.116, 0.932, 1.779), 0.044)
    for s in sides:
        w(red, (-3.114, 1.969, 0.462 * s), (0.08, 0.838, 0.768), 0.034)
        for j in range(3):
            w(iron, (-3.168, 1.777 + j * 0.171, 0.473 * s), (0.053, 0.078, 0.575))
        body.x(black, -3.051, 1.861, s * 0.995, 0.153, 0.167, 10)
        glass.x(fire, -3.148, 1.861, s * 0.995, 0.106, 0.046, 10)
        w(steel, (-3.015, 1.012, 0.731 * s), (0.246, 0.414, 0.279), 0.046)
        body.x(iron, -3.213, 1.047, s * 0.728, 0.181, 0.215, 10)
        w(brass, (-3.014, 1.311, 0.916 * s), (0.165, 0.135, 0.654))
        body.pipe(brass, (-3.029, 1.49, s * 1.136), (-3.029, 2.615, s * 1.136), 0.035, 7)
    body.x(bronze, -3.209, 1.96, 0, 0.187, 0.093, 14)
    body.x(honey, -3.277, 1.96, 0, 0.122, 0.075, 12)
    body.x(iron, -3.322, 1.96, 0, 0.061, 0.048, 6)

    # Long two-piece steam jacket. The steep flutes and panel gaps help the model
    # stay readable when it is small on screen.
    body.x(iron, 0.622, 2.238, 0, 1.074, 3.778, 24)
    for mid, length in [(-0.761, 0.648), (0.105, 0.88), (1.114, 0.916), (2.043, 0.763)]:
        body.x(red, mid, 2.238, 0, 1.112, length, 24)
        body.x(vermilion, mid + length * 0.47, 2.238, 0, 1.116, 0.049, 24)
    for x in (-1.063, -0.392, 0.603, 1.638, 2.456):
        body.x(graphite, x, 2.238, 0, 1.153, 0.112, 24)
        body.x(brass, x, 2.238, 0, 1.163, 0.062, 24)
    for s in sides:
        body.plate(
            ruby,
            [
                (-1.156, 1.457),
                (2.526, 1.457),
                (2.316, 2.263),
                (1.954, 2.56),
                (1.551, 2.56),
                (1.183, 2.263),
                (-1.027, 2.263),
            ],
            s * 1.045,
            0.286,
        )
        w(iron, (0.366, 1.826, 1.202 * s), (2.857, 0.64, 0.173), 0.06)
        for i in range(3):
            x = -0.554 + i * 0.897
            w(red, (x, 1.847, 1.323 * s), (0.823, 0.586, 0.13), 0.042)
            for j in range(3):
                w(deep, (x + 0.217 * (j - 1), 1.838, 1.391 * s), (0.129, 0.381, 0.033), 0, -0.314)
                w(iron, (x + 0.217 * (j - 1), 1.86, 1.422 * s), (0.062, 0.341, 0.05), 0, -0.314)
        # Copper bypass and insulated feed lines hugged to the boiler.
        for off, c, r in [(0, bronze, 0.099), (0.197, iron, 0.068)]:
            y, z = 2.367 + off, 1.302 - 0.079 * (off > 0)
            body.x(c, 0.347, y, z * s, r, 2.856, 10)
            body.pipe(c, (1.765, y, z * s), (2.032, y + 0.232, z * s), r, 9)
            body.pipe(c, (2.008, y + 0.231, z * s), (2.1, y + 0.232, 0.835 * s), r, 9)
            for x in (-0.948, -0.337, 0.592, 1.54):
                body.x(honey if off == 0 else steel, x, y, z * s, r * 1.232, 0.104, 10)
        body.x(brass, 0.66, 2.997, s * 0.974, 0.042, 3.016, 8)
        for x in (-0.82, -0.168, 0.649, 1.412, 2.131):
            body.pipe(bronze, (x, 2.59, s * 0.877), (x, 2.992, s * 0.974), 0.033, 8)
        # Vertical exhaust stacks clear the horizontal recoil travel.
        for x in (1.885,):
            body.y(black, x, 2.969, s * 0.846, 0.224, 0.967, 12)
            body.y(bronze, x, 3.278, s * 0.846, 0.238, 0.317, 12, 0.27)
            body.y(iron, x, 3.501, s * 0.846, 0.282, 0.193, 12, 0.33)
            body.y(brass, x, 3.612, s * 0.846, 0.336, 0.077, 12)
            body.y(black, x, 3.654, s * 0.846, 0.256, 0.021, 12)
        # Independent armored cylinder casing and hazard marks.
        w(graphite, (2.217, 1.795, s * 1.179), (0.772, 0.68, 0.419), 0.097)
        w(ruby, (2.217, 1.814, s * 1.373), (0.696, 0.592, 0.164), 0.048)
        w(vermilion, (2.216, 1.821, s * 1.475), (0.545, 0.433, 0.052), 0.024)
        for j in range(2):
            w(honey, (2.112 + j * 0.22, 1.812, s * 1.506), (0.094, 0.364, 0.023), 0, -0.339)
        for x in (-1.033, -0.506, 0.04, 0.557, 1.006, 1.582):
            body.z(honey, x, 1.447, 1.258 * s, 0.032, 0.06, 6)

    # Round front furnace door, grille, bezel, star-shaped reflector and safety lamps.
    for x, rad, d, c in [
        (2.56, 1.159, 0.194, deep),
        (2.663, 1.128, 0.092, red),
        (2.708, 1.036, 0.099, iron),
        (2.76, 0.951, 0.048, graphite),
        (2.795, 0.832, 0.058, bronze),
        (2.842, 0.752, 0.082, black),
        (2.925, 0.647, 0.114, brass),
        (2.997, 0.552, 0.083, honey),
        (3.036, 0.497, 0.064, black),
    ]:
        body.x(c, x, 2.238, 0, rad, d, 32)
    for i in range(16):
        q = tau * i / 16
        body.x(brass, 2.806, 2.238 + 0.905 * cos(q), 0.905 * sin(q), 0.054, 0.076, 7)
    for x, rad, d, c in [
        (3.091, 0.446, 0.074, amber),
        (3.134, 0.397, 0.052, ivory),
        (3.165, 0.28, 0.029, white),
    ]:
        glass.x(c, x, 2.238, 0, rad, d, 24)
    for i in range(3):
        w(bronze, (3.194, 2.238 + i * 0.174 - 0.174, 0), (0.024, 0.024, 0.908 - i % 2 * (-0.068)))
    for s in sides:
        w(iron, (2.624, 2.362, s * 0.966), (0.186, 0.501, 0.252), 0.071)
        body.x(bronze, 2.791, 2.279, s * 0.987, 0.14, 0.221, 10)
        glass.x(fire, 2.925, 2.279, s * 0.987, 0.117, 0.072, 10)
        w(steel, (2.941, 1.446, s * 1.024), (0.452, 0.579, 0.538), 0.076)
        body.x(black, 3.184, 1.554, s * 1.025, 0.232, 0.105, 16)
        body.x(honey, 3.259, 1.554, s * 1.025, 0.201, 0.098, 16)
        glass.x(ivory, 3.329, 1.554, s * 1.025, 0.154, 0.07, 16)

    # Two swept halves of a striped plow. Map bands into the sloping surface so
    # they stay flush instead of crossing the fins at a three-quarter angle.
    w(red, (2.996, 1.253, 0), (0.294, 0.254, 2.86), 0.059)
    w(black, (3.116, 1.142, 0), (0.187, 0.266, 2.704), 0.05)
    w(brass, (3.207, 1.283, 0), (0.035, 0.073, 2.639))
    for s in sides:

        def shield(c, outline, offset, depth):
            def point(y, u, delta):
                return (3.854 - 0.518 * y - 0.247 * u + delta, y, s * u)

            body.loft(c, [[point(y, u, offset + d) for y, u in outline] for d in (0, depth)])

        shield(iron, [(0.202, 0.024), (1.19, 0.024), (1.19, 1.264), (0.202, 1.492)], -0.19, 0.19)
        shield(graphite, [(0.249, 0.065), (1.135, 0.065), (1.135, 1.16), (0.249, 1.389)], 0.004, 0.022)
        for i in range(3):
            u = 0.304 + i * 0.402
            shield(brass, [(0.288, u), (0.288, u + 0.199), (1.093, u - 0.028), (1.093, u - 0.227)], 0.03, 0.027)
            shield(honey, [(0.288, u), (0.288, u + 0.026), (1.093, u - 0.201), (1.093, u - 0.227)], 0.06, 0.011)
        shield(steel, [(0.185, 0), (0.294, 0), (0.294, 1.495), (0.185, 1.506)], 0.045, 0.08)
        shield(bronze, [(0.22, 1.39), (1.204, 1.168), (1.204, 1.272), (0.22, 1.51)], 0.055, 0.072)
        body.x(rim, 3.318, 1.269, s * 0.285, 0.06, 0.162, 8)
        for y in (0.37, 0.738, 1.047):
            u = 1.45 - 0.22 * y
            body.x(honey, 4.005 - 0.518 * y - 0.247 * u, y, s * u, 0.037, 0.06, 7)
    w(graphite, (3.548, 0.72, 0), (0.188, 1.119, 0.14), 0.038, 0.474)
    w(brass, (3.383, 1.309, 0), (0.129, 0.297, 0.404), 0.04)
    body.x(black, 3.475, 1.293, 0, 0.09, 0.073, 10)

    # Traverse, elevation and recoil are independent, preserving the live
    # Star Pierce spec (four inductors, split rails, a central muzzle socket).
    body.y(iron, 0.158, 3.287, 0, 0.912, 0.279, 20)
    body.y(brass, 0.158, 3.429, 0, 0.823, 0.071, 24)
    yaw = Part("Traverse", body, (0.158, 3.485, 0))
    yaw.y(graphite, 0, 0.049, 0, 0.788, 0.173, 20)
    yaw.y(black, 0, 0.16, 0, 0.687, 0.138, 20)
    pivot = Part("Elevation", yaw, (0, 0.749, 0))
    slide = Part("Slide", pivot)
    coils = Part("Inductors", slide, lamp=True)
    for s in sides:
        yaw.plate(
            iron,
            [(-0.677, 0.093), (0.647, 0.093), (0.456, 0.908), (0.185, 1.164), (-0.39, 1.089), (-0.621, 0.736)],
            s * 0.626,
            0.289,
        )
        yaw.z(bronze, 0, 0.749, 0.827 * s, 0.404, 0.147, 20)
        yaw.z(honey, 0, 0.749, 0.916 * s, 0.322, 0.127, 20)
        yaw.z(black, 0, 0.749, 1.001 * s, 0.259, 0.094, 20)
        pivot.z(steel, 0, 0, 1.072 * s, 0.209, 0.105, 12)
        pivot.z(ice, 0, 0, 1.143 * s, 0.129, 0.05, 8)
        for j in (-1, 1):
            pivot.box(iron, (0, 0.097 * j, 1.156 * s), (0.255, 0.038, 0.035))
    slide.box(iron, (-0.302, 0, 0), (1.396, 0.86, 0.97), 0.121)
    slide.box(red, (-0.691, 0.403, 0), (0.968, 0.389, 1.123), 0.077)
    slide.box(graphite, (-0.747, 0.596, 0), (0.767, 0.115, 0.921), 0.041)
    for i in range(4):
        coils.box(cyan, (-0.982 + 0.161 * i, 0.657, 0), (0.081, 0.022, 0.729))
    slide.x(black, -1.047, 0, 0, 0.414, 0.205, 16)
    slide.x(steel, -1.184, 0, 0, 0.345, 0.119, 16)
    coils.x(cyan, -1.27, 0, 0, 0.255, 0.068, 16)
    slide.x(navy, 1.212, 0, 0, 0.233, 2.102, 16)
    for i in range(4):
        x = 0.492 + i * 0.416
        slide.x(graphite, x, 0, 0, 0.407, 0.255, 16)
        slide.x(brass, x + 0.063, 0, 0, 0.436, 0.077, 16)
        coils.x(cyan, x + 0.172, 0, 0, 0.374, 0.125, 16)
    for s in sides:
        # Upper and lower rails separate to vent during the wind-up.
        a = Part("Rail" + ("Top" if s > 0 else "Base"), slide, (0.212, 0.396 * s, 0))
        lights = Part("Flux" + ("Top" if s > 0 else "Base"), a, lamp=True)
        a.box(iron, (1.444, 0, 0), (2.951, 0.204, 0.637), 0.054)
        a.box(steel, (1.342, 0.117 * s, 0), (2.614, 0.114, 0.411), 0.041)
        a.box(red, (2.421, 0.042 * s, 0), (0.705, 0.342, 0.751), 0.064)
        a.box(brass, (2.829, 0.032 * s, 0), (0.135, 0.362, 0.76), 0.049)
        a.box(graphite, (2.995, 0, 0), (0.256, 0.267, 0.612), 0.033)
        for j in sides:
            lights.box(cyan, (1.082, 0.017 * s, 0.32 * j), (1.879, 0.069, 0.032))
            lights.box(ice, (2.94, 0.01 * s, 0.31 * j), (0.188, 0.078, 0.024))
            lights.box(cyan, (2.388, 0.019 * s, 0.38 * j), (0.467, 0.079, 0.024))
        for i in range(4):
            a.box(graphite, (0.259 + i * 0.43, 0.13 * s, 0), (0.118, 0.155, 0.559), 0.022)
        lights.box(ice, (2.558, -0.107 * s, 0), (1.10, 0.024, 0.396))
    slide.x(black, 2.093, 0, 0, 0.296, 0.195, 16)
    coils.x(ice, 2.246, 0, 0, 0.198, 0.186, 16)
    rotor = Part("Rotor", slide, (2.198, 0, 0))
    for i in range(8):
        q = tau * i / 8
        rotor.box(
            brass if i % 2 else steel, (0, 0.663 * cos(q), 0.663 * sin(q)), (0.135, 0.062, 0.464), 0.019, rx=q
        )
        if i % 2 == 0:
            rotor.box(bronze, (0, 0.722 * cos(q), 0.722 * sin(q)), (0.189, 0.082, 0.198), 0.025, rx=q)
            rotor.box(ice, (0.102, 0.722 * cos(q), 0.722 * sin(q)), (0.038, 0.061, 0.119))
    muzzle = attach(bpy.data.objects.new("Muzzle", None), slide, (3.337, 0, 0))
    muzzle.empty_display_size = 0.111
