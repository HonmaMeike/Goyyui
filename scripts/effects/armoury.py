"""Original cannon and turret effects. No musical material."""

import numpy as np
import sound as f
from sound import SR, TAU, Track, air, axis, drift, gate, ricochet, wave


def chirp(a, at, dur, vol, start, end, grain=0.005, pulse=0, pan=0, invert=False):
    t = axis(dur)
    elapsed = t / dur
    env = gate(t, dur, min(dur * 0.25, 0.009), 0.32 * dur)
    env *= elapsed**0.57 if invert else np.exp(-2.1 * elapsed)
    if pulse:
        env *= 0.66 + 0.34 * np.cos(TAU * pulse * t)
    tone = start * (end / start) ** (elapsed ** (1.4 if invert else 0.537))
    p = TAU * np.cumsum(tone * (1 + grain * drift(t, 87))) / SR
    a.put(at, vol * env * (np.sin(p + 0.33 * np.sin(p * 1.437)) + 0.19 * np.sin(2.179 * p)), pan)


def shell(a, start, v, k=1, s=0):
    a.thud(start, 0.439 * k, 0.882 * v, 187 / k, 51 / k, s)
    a.hiss(start, 0.071, 0.87 * v, 593, 10680, 0.0007, 4.66, s)
    a.hiss(start + 0.006, 0.239 * k, 0.593 * v, 151, 3041, 0.003, 5.08, s)
    a.hiss(start + 0.021, 0.393 * k, 0.391 * v, 67, 412, 0.013, 4.677, -s)
    a.plate(start + 0.012, 275 / k, 0.324 * v, 0.284 * k, s)
    a.plate(start + 0.027, 716 / k, 0.112 * v, 0.156 * k, -s)


def nozzle(a, at, v, pan, fire=True, long=0.52):
    t = axis(long)
    flow = 1 + 0.103 * drift(t, 21) + 0.051 * drift(t, 119)
    noise = (
        (air(t, 53, 616) * 0.274 + air(t, 386, 3482) * 0.207 + air(t, 1937, 10421) * 0.128)
        if fire
        else (air(t, 371, 1563) * 0.169 + air(t, 2049, 9657) * 0.241 + air(t, 9014, 14379) * 0.097)
    )
    a.put(at, v * noise * flow * gate(t, long, 0.03, long * 0.553), pan)
    if fire:
        for k in range(11):
            a.hiss(
                at + f.rng.uniform(0.02, long * 0.78),
                f.rng.uniform(0.023, 0.063),
                v * f.rng.uniform(0.076, 0.211),
                931,
                8912,
                0.0005,
                7.4,
                pan + f.rng.uniform(-0.18, 0.18),
            )


def shards(a, at, v, dur=0.31, count=10):
    for i in range(count):
        q = f.rng.uniform(-0.94, 0.94)
        fr = f.rng.uniform(1432, 3861)
        t = at + f.rng.uniform(0, dur)
        a.plate(t, fr, v * f.rng.uniform(0.062, 0.263), f.rng.uniform(0.073, 0.289), q)
        a.hiss(t, 0.036, v * 0.14, 5309, 13761, 0.0006, 3.77, q)


def spark(a, at, v, dur=0.239, s=0):
    # Arc breakdown has a sharp initial crack and dense irregular re-strikes.
    t = axis(dur)
    buzz = wave(102 + 39 * np.sin(t * TAU * 31)) * 0.28 + air(t, 650, 12240) * 0.33
    env = gate(t, dur, 0.001, dur * 0.44) * (0.57 + 0.38 * np.sign(np.cos(t * TAU * 119)))
    a.put(at, v * buzz * env, s)
    for j in range(7):
        a.hiss(
            at + dur * (j / 7) ** 1.62,
            0.043,
            0.687 * v,
            729,
            12216,
            0.0008,
            6,
            min(0.92, max(-0.92, s + 0.221 * (-1) ** j)),
        )
    chirp(a, at, dur * 0.84, 0.437 * v, 2784, 129, 0.067, 63, s)


def missile(a, at, v, s=0, dur=0.582):
    a.valve(at, 0.459 * v, s)
    shell(a, at + 0.014, v * 0.527, 0.752, s)
    t = axis(dur)
    p = s + (-1 if s > 0.01 else 1) * 0.321 * np.sin(np.pi * t / dur)
    a.put(
        at + 0.032,
        v * (0.296 * air(t, 65, 1776) + 0.119 * air(t, 1600, 8021)) * gate(t, dur, dur * 0.161, dur * 0.817),
        p,
    )
    chirp(a, at + 0.046, dur * 0.914, 0.146 * v, 637, 211, 0.016, 0, s)


def eddy(a, at, v, dur, span):
    t = axis(dur)
    for s in [-1, 1]:
        q = s * 0.829 * np.cos(TAU * t * span / dur)
        a.put(
            at,
            (0.157 * air(t, 71, 724) + 0.047 * air(t, 1277, 5607))
            * v
            * np.sin(np.pi * t / dur) ** 1.357
            * (1 + 0.114 * drift(t, 14)),
            q,
        )
        chirp(a, at + 0.013, dur * 0.878, 0.323 * v, 291 + 3 * s, 42, 0.008, 9, 0.48 * s)


def turret(name):
    lengths = dict(
        burst=0.458,
        rocket=0.817,
        arc=0.552,
        frost=0.643,
        rail=0.748,
        flak=0.446,
        ember=0.746,
        laser=0.537,
        void=0.866,
        orbit=0.974,
        swarm=0.807,
        barrage=0.891,
        plasma=0.81,
        saw=0.854,
        acid=0.791,
        gauss=0.938,
    )
    a = Track(lengths[name])
    if name == "burst":
        for i, at in enumerate([0, 0.057, 0.106]):
            s = (-1) ** i * 0.211
            shell(a, at, 0.756 - 0.092 * i, 0.563 + i * 0.015, s)
            a.plate(at + 0.061, 1081 + i * 92, 0.121, 0.073, 0.456)
        a.valley(0.147, 0.314)
    elif name == "flak":
        for at, s in [(0, -0.457), (0.112, 0.484)]:
            shell(a, at, 0.857, 0.733, s)
            a.plate(at + 0.038, 660, 0.182, 0.15, s)
            chirp(a, at + 0.016, 0.186, 0.212, 1639, 361, 0.032, 0, -s)
    elif name in ("rocket", "barrage"):
        n = 1 if name == "rocket" else 4
        for i in range(n):
            missile(
                a,
                i * 0.074,
                0.96 - i * 0.114,
                0.186 if n == 1 else (i - 1.5) * 0.381,
                0.547 if n == 1 else 0.452,
            )
        a.valley(0.258, 0.628)
    elif name == "arc":
        a.thud(0, 0.247, 0.624, 227, 66)
        for i in range(3):
            spark(a, 0.104 * i, 1 - i * 0.147, 0.119 + i * 0.02, (i - 1) * 0.593)
        a.valley(0.172, 0.514)
    elif name == "frost":
        a.valve(0, 0.583)
        nozzle(a, 0.014, 0.679, -0.146, False, 0.351)
        chirp(a, 0.003, 0.316, 0.366, 2024, 473, 0.026)
        shards(a, 0.055, 0.485, 0.258, 9)
    elif name == "rail":
        chirp(a, 0, 0.089, 0.497, 217, 2091, 0.011, 0, 0, True)
        shell(a, 0.065, 1.016, 0.854)
        chirp(a, 0.071, 0.427, 0.476, 4215, 122, 0.014, 0, -0.277)
        ricochet(a, 0.139, 0.102, 0.483)
        a.valley(0.28, 0.591)
    elif name == "ember":
        a.valve(0, 0.571)
        a.thud(0.037, 0.396, 0.57, 161, 47)
        nozzle(a, 0.047, 0.826, 0.212, True, 0.523)
        a.hiss(0.194, 0.472, 0.276, 41, 267, 0.068, 2.14, -0.491)
    elif name == "laser":
        for s in range(2):
            chirp(a, 0.024 * s, 0.417, 0.386, 1389 + 52 * s, 383 + 17 * s, 0.002, 66, s - 0.5)
        a.hiss(0.006, 0.167, 0.172, 2109, 12000, 0.002, 4)
        a.thud(0.004, 0.257, 0.357, 229, 84)
        a.valley(0.24, 0.216)
    elif name == "void":
        eddy(a, 0, 1.35, 0.748, 1.714)
        a.thud(0, 0.67, 0.755, 119, 36)
        a.hiss(0.064, 0.476, 0.116, 659, 13244, 0.279, 1.15)
        chirp(a, 0.105, 0.637, 0.306, 56, 473, 0.007, 6, 0.102, True)
        a.thud(0.563, 0.231, 0.359, 176, 57)
    elif name == "orbit":
        a.valve(0, 0.627)
        for i in range(3):
            chirp(a, i * 0.099, 0.127, 0.214, 1726, 2133, 0.001, 0, (i - 1) * 0.299)
        a.hiss(0.13, 0.453, 0.211, 513, 8962, 0.207, 2.53)
        shell(a, 0.301, 1.09, 1.36)
        a.valley(0.32, 0.627)
    elif name == "swarm":
        a.valve(0.007, 0.552)
        for j in range(3):
            s = (j - 1) * 0.617
            at = 0.036 + j * 0.099
            t = axis(0.486)
            blade = 1 + 0.371 * np.sin(TAU * t * (56 + j * 4))
            a.put(
                at,
                blade
                * (air(t, 200, 3271) * 0.134 + 0.177 * wave(162 + t * 452 + j * 18))
                * gate(t, 0.486, 0.061, 0.34),
                s * np.minimum(1, t * 3),
            )
            a.hiss(at, 0.226, 0.233, 600, 7441, 0.017, 4.71, s)
    elif name == "plasma":
        a.thud(0.051, 0.593, 0.932, 273, 41)
        spark(a, 0, 0.522, 0.174, -0.302)
        chirp(a, 0.031, 0.582, 0.667, 668, 62, 0.022, 18, 0.141)
        for j in range(6):
            a.hiss(0.06 + j * 0.063, 0.201, 0.209, 411, 2612, 0.009, 3.32, (-1) ** j * 0.57)
        a.valley(0.251, 0.477)
    elif name == "saw":
        shell(a, 0, 0.473, 0.762)
        a.plate(0.052, 1277, 0.131, 0.527, 0.294)
        t = axis(0.624)
        rpm = 61 + 148 * np.exp(-t * 3.4)
        run = TAU * np.cumsum(rpm) / SR
        teeth = 0.33 * wave(3.06 * rpm) + air(t, 767, 5401) * 0.247
        a.put(
            0.013,
            (0.614 + 0.386 * np.sin(run)) * teeth * gate(t, 0.624, 0.031, 0.316),
            -0.672 * np.sin(t * TAU * 1.316),
        )
        ricochet(a, 0.288, 0.108, -0.618)
    elif name == "acid":
        a.valve(0, 0.412)
        nozzle(a, 0.043, 0.429, 0.214, False, 0.427)
        for i in range(17):
            st = f.rng.uniform(0.04, 0.447)
            chirp(
                a,
                st,
                f.rng.uniform(0.036, 0.128),
                0.146,
                f.rng.uniform(193, 552),
                f.rng.uniform(593, 1183),
                0.013,
                0,
                f.rng.uniform(-0.594, 0.594),
            )
        a.hiss(0.303, 0.45, 0.117, 1916, 6828, 0.117, 2.71)
    elif name == "gauss":
        for i in range(5):
            a.thud(0.015 * i, 0.112, 0.832 - i * 0.062, 213, 73, (-1) ** i * 0.226)
        shell(a, 0.092, 1.174, 1.426)
        chirp(a, 0.074, 0.199, 0.558, 3341, 91, 0.036)
        a.plate(0.121, 233, 0.203, 0.512, 0.54)
        a.valley(0.367, 0.714)
    else:
        raise ValueError(name)
    return a.finish()


def signature(k, stage, wind):
    # Use the physical wind-up of the model. After release, the impact cue
    # follows the projectile event so a pause can't leave a stray explosion.
    at = stage == "wind"
    hit = stage == "impact"
    a = Track(wind + 0.061 if at else 1.391 if hit else 1.542)
    if at:
        a.valve(0.001, 0.449)
        if k == 1:
            for i in range(4):
                a.plate(i * 0.085, 191 + 30 * i, 0.284, 0.131, (-1) ** i * 0.349)
                a.thud(0.01 + i * 0.085, 0.126, 0.617, 131 + i * 17, 47)
            a.hiss(0.081, 0.295, 0.177, 173, 2107, 0.156, 1.17)
        elif k == 2:
            for i in range(3):
                spark(a, 0.126 * i, 0.53 + i * 0.119, 0.099, 0.417 * (i - 1))
            chirp(a, 0, wind, 0.509, 102, 1751, 0.019, 35, 0, True)
        elif k == 3:
            nozzle(a, 0, 0.576, 0.136, False, wind)
            shards(a, 0.04, 0.407, 0.186, 11)
            chirp(a, 0.02, wind - 0.011, 0.204, 744, 2406, 0.007, 15, -0.17, True)
        elif k == 4:
            a.hiss(0, 0.448, 0.689, 48, 567, 0.301, 1)
            a.hiss(0.034, 0.419, 0.324, 413, 4311, 0.252, 1.32, 0.17)
            chirp(a, 0.002, 0.471, 0.45, 53, 225, 0.076, 27, -0.146, True)
            for i in range(4):
                a.plate(i * 0.107, 216, 0.109, 0.23, 0.33 * (-1) ** i)
        elif k == 5:
            for j in range(7):
                a.hiss(j * 0.034, 0.057, 0.322, 1153, 6254, 0.001, 3.31, (j - 3) * 0.216)
                a.plate(j * 0.034, 459 + 44 * j, 0.239, 0.086, (j - 3) * 0.216)
        elif k == 6:
            for s in sides:
                chirp(a, 0, 0.381, 0.307, 351 - s * 42, 996, 0.001, 0, 0.6 * s, True)
                a.hiss(0, 0.371, 0.091, 2674, 9542, 0.147, 1.08, 0.78 * s)
            a.thud(0.008, 0.381, 0.519, 199, 78)
        elif k == 7:
            for j in range(3):
                chirp(a, j * 0.109, 0.113, 0.162, 1514, 1217, 0.003, 41, (j - 1) * 0.553)
            a.hiss(0.088, 0.234, 0.257, 137, 3143, 0.128, 1.33)
        return a.finish()
    if hit:
        shell(a, 0, 0.568, 1.34)
        a.plate(0.009, 321 + 0.82 * k, 0.233, 0.39, 0.211)
    else:
        a.valve(0.012, 0.424, 0.163)
        a.valve(0.439, 0.282, -0.46)
    if k == 1:
        shell(a, 0, 1.321, 1.817)
        if hit:
            for j in range(3):
                t = 0.192 * j + 0.041
                a.thud(t, 0.718, 1.279 - 0.231 * j, 103, 33, (j - 1) * 0.267)
                a.hiss(t, 0.544, 0.543, 49, 431, 0.03, 5, (-1) ** j * 0.253)
            shards(a, 0.279, 0.487, 0.374, 15)
        else:
            a.hiss(0.036, 0.667, 0.357, 61, 722, 0.067, 4.33, -0.31)
            chirp(a, 0.018, 0.615, 0.377, 392, 58, 0.013, 9, 0.399)
            a.plate(0.218, 168, 0.31, 0.412)
    elif k == 2:
        if hit:
            for j in range(4):
                t = j * 0.133
                spark(a, t, 1 - j * 0.18, 0.211 if j else 0.27, 0.654 * (-1) ** j)
                a.thud(t, 0.452, 0.769 - j * 0.124, 266, 43)
            a.hiss(0.072, 1.116, 0.399, 33, 247, 0.08, 3.46)
        else:
            a.thud(0.004, 0.71, 1.3, 184, 39)
            spark(a, 0.006, 1.194, 0.297)
            a.plate(0.063, 586, 0.312, 0.769, 0.237)
            spark(a, 0.252, 0.353, 0.126, -0.582)
            a.hiss(0.211, 1.132, 0.218, 59, 348, 0.1, 2.57)
    elif k == 3:
        for n in range(3):
            t = n * (0.126 if hit else 0.069)
            s = (n - 1) * 0.639
            if hit:
                a.thud(t, 0.472, 0.814, 191 + 17 * n, 55, s)
                shards(a, t, 0.913, 0.42, 15)
                a.plate(t, 597 + n * 124, 0.217, 0.421, s)
            else:
                shell(a, t, 0.706, 0.879, s)
                chirp(a, t + 0.017, 0.491, 0.233, 2414 - 197 * n, 337, 0.005, 0, s)
                nozzle(a, t + 0.066, 0.373, s, False, 0.466)
        if hit:
            a.hiss(0.149, 1.011, 0.233, 2137, 13374, 0.074, 2.33)
    elif k == 4:
        shell(a, 0, 1.198, 1.641)
        if hit:
            a.thud(0.191, 0.92, 1.116, 117, 36, -0.211)
            a.hiss(0.12, 1.142, 0.631, 42, 256, 0.064, 2.99)
            for j in range(3):
                nozzle(a, j * 0.19 + 0.049, 0.636, (1 - j) * 0.573, True, 0.751)
            for j in range(5):
                ricochet(a, f.rng.uniform(0.462, 0.828), 0.051, f.rng.uniform(-0.78, 0.78))
        else:
            nozzle(a, 0.071, 0.92, 0.252, True, 0.834)
            a.hiss(0.027, 1.137, 0.317, 56, 321, 0.137, 3.48)
            a.plate(0.302, 225, 0.362, 0.632, -0.572)
    elif k == 5:
        for j in range(7):
            s = (-1) ** j * (0.117 + 0.104 * j)
            at = j * 0.063
            if hit:
                shell(a, at, 0.819 - 0.046 * j, 0.741 + j * 0.067, s)
                a.hiss(at + 0.037, 0.491, 0.315, 61, 573, 0.031, 3.91, s)
            else:
                missile(a, at, 0.828 - 0.054 * j, s, 0.481)
        a.thud(0.003, 0.537, 0.74, 116, 44)
    elif k == 6:
        for n in range(2):
            s = (-1) ** n
            at = 0.109 * n
            a.thud(at, 0.688, 1, 173, 53, s * 0.31)
            for j in range(2):
                chirp(
                    a,
                    at + j * 0.031,
                    0.586,
                    0.333,
                    321 + j * 19 if hit else 1267 + j * 28,
                    891 if hit else 199,
                    0.002,
                    11,
                    0.527 * s,
                    hit,
                )
            a.hiss(at, 0.639, 0.214, 422, 7816, 0.017, 3.046, 0.58 * s)
        if hit:
            shards(a, 0.332, 0.219, 0.721, 17)
            a.hiss(0.407, 0.719, 0.108, 986, 4612, 0.239, 1.35)
    elif k == 7:
        if hit:
            shell(a, 0, 1.02, 1.339)
            a.thud(0.037, 0.988, 1.137, 123, 36)
            chirp(a, 0.023, 0.502, 0.411, 2412, 58, 0.021)
            a.hiss(0.072, 1.122, 0.479, 57, 419, 0.109, 3.192)
            shards(a, 0.312, 0.524, 0.442, 13)
        else:
            shell(a, 0, 0.819, 0.738)
            chirp(a, 0.053, 0.417, 0.414, 332, 2891, 0.003, 6, 0.32, True)
            a.hiss(0.162, 0.644, 0.187, 1647, 8771, 0.037, 2, -0.431)
            chirp(a, 0.461, 0.603, 0.182, 1954, 202, 0.019, 0, -0.112)
            a.hiss(0.533, 0.503, 0.172, 105, 1406, 0.317, 1.21)
    a.valley(0.338, 0.907)
    return a.finish()


sides = (-1, 1)


def threat(k):
    # Tracking rockets, ground hammer, then a continuous furnace beam.
    a = Track([1.648, 1.456, 1.387][k])
    if k == 0:
        for j in range(6):
            delta = j * 0.121
            missile(a, delta, 0.686, -0.73 + 0.281 * j, 0.537)
            a.thud(delta + 0.266, 0.486, 0.613, 178, 49, -0.51 + 0.2 * j)
        a.hiss(0.491, 0.87, 0.192, 49, 391, 0.217, 2.152)
    elif k == 1:
        a.plate(0, 163, 0.461, 0.836)
        a.thud(0.011, 0.526, 0.991, 109, 48)
        a.hiss(0.102, 0.601, 0.631, 68, 1426, 0.389, 1.54, 0.124)
        chirp(a, 0.209, 0.477, 0.633, 843, 48, 0.012)
        shell(a, 0.611, 1.323, 1.467)
        a.thud(0.671, 0.682, 1.272, 169, 38)
    else:
        spark(a, 0, 0.582, 0.269)
        chirp(a, 0.002, 0.726, 0.407, 158, 841, 0.009, 43, 0, True)
        nozzle(a, 0.13, 0.725, 0.125, True, 0.923)
        for s in sides:
            a.hiss(0.304, 0.913, 0.24, 163, 9304, 0.38, 1.392, 0.411 * s)
        shell(a, 0.687, 0.839, 1.237)
    a.valley(0.263, 0.672)
    return a.finish()
