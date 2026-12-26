"""Foundry Foley for 1.3. Moving formants, impact trains and servo releases.
All sources are synthesized locally. No samples or musical phrases.
"""

import numpy as np
import sound as f
from armoury import chirp
from sound import TAU, SR, Track, air, axis, band, drift, gate, wave


def finish(a, width=0.23):
    a.valley(width, 1.12)
    return a.finish()


def rotor(a, start, dur, vol, low, high, blades=4, pan=0):
    t = axis(dur)
    u = t / dur
    hz = low + (high - low) * (1 - (1 - u) ** 2.7)
    phase = TAU * np.cumsum(hz * (1 + 0.009 * drift(t))) / SR
    teeth = np.sin(phase * blades)
    cycle = (np.sin(phase) * 0.5 + 0.5) ** 2.4
    fray = air(t, 244, 3507)
    env = gate(t, dur, 0.04 * dur, 0.29 * dur)
    texture = (teeth + 0.41 * np.sin(1.76 * phase + teeth) + 0.49 * fray) * (0.25 + cycle)
    a.put(start, vol * env * np.tanh(texture), pan)


def call(i):
    """Six identification sounds. A moving harmonic source through resonant
    bands gives these hulks a throat with both mass and metal in the growl.
    """
    a = Track(2.31)
    pitch, rise, teeth, formant, jitter = [
        (56, 49, 7.1, 310, 0.013),
        (129, 217, 11.4, 1230, 0.036),
        (42, 38, 20, 225, 0.041),
        (123, 134, 26.7, 1875, 0.049),
        (44, 28, 3.74, 337, 0.008),
        (72, 58, 4.21, 695, 0.003),
    ][i]
    a.thud(0.02, 1.31, 0.74, 141 + 10 * i, 38)
    t = axis(1.93)
    # Each throat has a motor, breath turbulence and two asymmetrical horns.
    shape = gate(t, 1.93, 0.186, 0.77)
    pitch_curve = pitch + rise * np.exp(-(((t - 0.36 - 0.103 * (i % 3)) / 0.368) ** 2))
    pitch_curve *= (1 + jitter * drift(t, 47)) * (1 - t * 0.158)
    throat = 0.71 + 0.29 * wave(teeth * (0.5 + shape * 0.5))
    for side in (-1, 1):
        hz = pitch_curve * (1.0 + side * 0.019)
        larynx = wave(hz) + 0.56 * wave(2.37 * hz) + 0.114 * air(t, 45, 3800)
        source = np.tanh(3.2 * larynx)
        edge = band(source, formant * 0.75, formant * 1.25)
        a.put(0.06, 0.45 * shape * throat * (source + edge * 1.61), side * 0.45)
    if i == 0:
        for j in range(3):
            a.thud(0.008 + j * 0.312, 0.78, 0.91, 118, 49)
            a.plate(0.024 + j * 0.312, 196, 0.277, 0.693, (-1) ** j * 0.46)
    elif i == 1:
        a.hiss(0.041, 1.85, 0.213, 428, 6210, 0.419, 2.2, -0.37)
        chirp(a, 0.204, 1.433, 0.191, 1479, 232, 0.027, 11, 0.33)
    elif i == 2:
        rotor(a, 0.084, 1.96, 0.57, 9, 33, 6)
    elif i == 3:
        for j in range(19):
            a.valve(0.11 + (j / 13) ** 1.36, 0.19, 0.64 * (-1) ** j)
    elif i == 4:
        a.plate(0.029, 131, 0.46, 1.925)
        rotor(a, 0.19, 1.57, 0.285, 13, 7, 9)
    else:
        for s in (-1, 1):
            chirp(a, 0.115, 1.7, 0.37, 452 + s * 94, 387, 0.0019, 3, s * 0.7)
    return finish(a, 0.37)


def crack(a, start, v, r=1, side=0):
    a.hiss(start, 0.113, v * 0.51, 758, 11462, 0.0014, 6.18, side)
    a.thud(start + 0.003, 0.68, v, 237 * r, 49 * r, side)
    a.plate(start + 0.016, 231 * r, v * 0.23, 0.47, side)
    a.hiss(start + 0.05, 0.7, v * 0.34, 79, 752, 0.026, 4, side)


def shrapnel(a, n, onset, span, hz, level):
    for j in range(n):
        side = f.rng.uniform(-0.74, 0.74)
        at = onset + span * (j / n) ** 1.32
        pitch = f.rng.uniform(0.53, 1.68) * hz
        a.plate(at, pitch, level * f.rng.uniform(0.42, 1.03), 0.176, side)
        a.hiss(at, 0.13, level * 0.52, 221, 4700, 0.001, 4.6, side)


def flyby(a, seconds, base, slope, vol):
    t = axis(seconds)
    path = np.tanh((t - seconds * 0.39) * 8)
    doppler = base * (1 - slope * path) * (1 + 0.008 * drift(t))
    sound = 0.53 * wave(doppler) + 0.31 * wave(2.27 * doppler) + 0.492 * air(t, 130, 2900)
    a.put(0, vol * gate(t, seconds, seconds * 0.32, seconds * 0.6) * sound, path * 0.73)


def attack(i, k):
    """One connected cue per strike cycle. Multi-hit volleys are scored at
    230 ms intervals, matching the simulation and the inspection table.
    """
    a = Track(1.58)
    if i == 0:
        if k == 0:  # Piston-driven cannon
            crack(a, 0.008, 1.13, 0.88)
            chirp(a, 0.023, 0.784, 0.39, 514, 57, 0.017, 13)
            a.valve(0.326, 0.217)
        elif k == 1:
            for j in range(2):
                a.thud(j * 0.172, 1.22, 1.03, 139, 37)
                a.plate(j * 0.172, 159, 0.306, 0.63, 0.33 * (-1) ** j)
            shrapnel(a, 17, 0.073, 0.677, 471, 0.132)
        else:
            a.hiss(0.074, 1.19, 0.442, 386, 3660, 0.049, 2.34)
            for j in range(7):
                crack(a, j * 0.082, 0.47, 1 + j * 0.117, (-1) ** j * 0.58)
    elif i == 1:
        if k == 0:  # Ionized jet
            a.hiss(0.023, 1.28, 0.556, 73, 1201, 0.094, 1.47)
            rotor(a, 0.014, 1.126, 0.427, 97, 47, 5)
            for j in range(4):
                a.thud(j * 0.23, 0.48, 0.51, 191, 61)
                a.hiss(j * 0.23, 0.29, 0.14, 1148, 7639)
        elif k == 1:
            flyby(a, 1.22, 164, 0.55, 0.741)
            crack(a, 0.416, 0.82)
        else:
            for j in range(6):
                chirp(a, j * 0.083, 0.5, 0.322, 892, 142 + j * 14, 0.004, 17, (-1) ** j * 0.66)
                a.hiss(j * 0.083, 0.49, 0.19, 803, 4631)
            crack(a, 0.493, 0.94)
    elif i == 2:
        if k == 0:
            rotor(a, 0, 0.982, 0.882, 28, 93, 9)
            shrapnel(a, 19, 0.082, 0.75, 572, 0.218)
            crack(a, 0.363, 1.18, 0.81)
        elif k == 1:
            a.hiss(0, 1.2, 0.741, 53, 272, 0.184, 2.32)
            chirp(a, 0, 0.417, 0.694, 53, 152, 0.013, 27, 0, True)
            crack(a, 0.41, 0.893)
            shrapnel(a, 13, 0.443, 0.52, 306, 0.14)
        else:
            for j in range(5):
                at = j * 0.148
                a.thud(at, 0.52, 0.69, 139 + j * 12, 45)
                a.hiss(at, 0.359, 0.288, 160, 4306)
                a.plate(at + 0.05, 550 + j * 70, 0.13, 0.3, (-1) ** j * 0.45)
    elif i == 3:
        if k == 0:
            for j in range(8):
                rotor(a, j * 0.078, 0.69, 0.247, 56 + j * 4, 97, 7, (-1) ** j * 0.61)
                a.valve(j * 0.078, 0.327, (-1) ** j * 0.4)
        elif k == 1:
            # Stretched synthetic filaments under sudden tension.
            a.hiss(0.002, 0.612, 0.223, 1234, 8791, 0.02, 4)
            for j in range(7):
                chirp(a, j * 0.037, 0.777, 0.235, 114 + j * 18, 423 + j * 43, 0.003, 0, 0.54 * (-1) ** j)
            a.thud(0.027, 0.63, 0.863, 253, 47)
        else:
            for j in range(9):
                side = 0.48 * (-1) ** j
                a.valve(0.087 * j, 0.229, side)
                chirp(a, 0.087 * j + 0.013, 0.184, 0.258, 1504, 343, 0.021, 0, side)
                a.thud(0.087 * j + 0.059, 0.189, 0.238, 328, 85, side)
    elif i == 4:
        if k == 0:
            for j in range(3):
                crack(a, j * 0.23, 0.93, 1.2 - 0.17 * j, 0.46 * (j - 1))
        elif k == 1:
            a.plate(0.027, 248, 0.324, 1.19)
            for side in [-0.47, 0.47]:
                chirp(a, 0.012, 1.29, 0.453, 86, 641, 0.0025, 29, side)
            a.hiss(0.02, 1.21, 0.28, 136, 763, 0.127, 2, -0.13)
        else:
            for j in range(5):
                at = j * 0.077
                a.valve(at, 0.16, 0.36 * (-1) ** j)
                chirp(a, at, 0.439, 0.193, 1783, 305, 0.002, 5, 0.23 * (-1) ** j)
                crack(a, 0.344 + at, 0.488, 0.89)
    else:
        if k == 0:
            for j in range(3):
                at = j * 0.23
                chirp(a, at, 0.551, 0.39, 1482, 45, 0.004, 39)
                a.hiss(at, 0.692, 0.26, 388, 3504)
                a.thud(at + 0.035, 0.88, 0.827, 281, 42)
        elif k == 1:
            chirp(a, 0, 1.14, 0.78, 846, 41, 0.002, 17)
            t = axis(1.2)
            a.put(
                0,
                0.636 * wave(43 + 154 * np.exp(-8 * t)) * gate(t, 1.2, 0.074, 0.53),
                np.cos(t * 12.4) * 0.55,
            )
            a.hiss(0.036, 1.28, 0.267, 68, 298, 0.44, 2)
        else:
            crack(a, 0.003, 1.08)
            for s in (-1, 1):
                chirp(a, 0.117, 1.21, 0.47, 132, 442 + s * 43, 0.001, 13, s * 0.62)
            a.hiss(0.078, 1.19, 0.26, 628, 4203, 0.058, 2.83)
    return finish(a)


def surge(k):
    """Short mechanical layer under the engine discharge. Phase zero starts
    as the two outboard rails open. Contact layers remain event-driven.
    """
    a = Track(1.47 if k != 5 else 2.11)
    if k == 8:  # Brief rush, with hot brakes catching the rail again.
        flyby(a, 0.594, 288, 0.56, 0.63)
        a.valve(0.358, 0.426, 0.39)
        chirp(a, 0.383, 0.49, 0.416, 1310, 1372, 0.001)
        a.thud(0.395, 0.624, 0.65, 226, 71)
        return finish(a)
    if k == 9:
        a.thud(0.012, 0.73, 0.69, 178, 56)
        for side in (-1, 1):
            a.valve(0.057, 0.317, side * 0.55)
            chirp(a, 0.12, 0.913, 0.34, 176, 841 + side * 36, 0.005, 28, side * 0.47)
        a.plate(0.383, 702, 0.223, 0.762)
        return finish(a)
    for s in (-1, 1):
        a.valve(0.024 + s * 0.013, 0.41, 0.56 * s)
        a.plate(0.126 + s * 0.014, 369, 0.137, 0.34, -s * 0.27)
    if k == 0:
        for s in (-1, 1):
            chirp(a, 0.09, 0.42, 0.418, 251, 951 + s * 29, 0.002, 13, 0.5 * s, True)
        flyby(a, 1.21, 249, 0.69, 0.4)
    elif k == 1:
        rotor(a, 0.036, 0.93, 0.471, 23, 43, 4)
        a.plate(0.378, 151, 0.417, 1.04)
        a.thud(0.437, 0.89, 0.612, 117, 61)
    elif k == 2:
        for j in range(12):
            at = j * 0.064
            a.hiss(at, 0.123, 0.233, 1709, 10563)
            chirp(a, at, 0.213, 0.216, 1591, 92, 0.061, 11, (-1) ** j * 0.48)
        a.thud(0.38, 0.84, 0.667, 254, 41)
    elif k == 3:
        a.hiss(0.006, 1.26, 0.267, 1121, 11600, 0.39, 1.96)
        shrapnel(a, 36, 0.003, 0.996, 1204, 0.081)
        chirp(a, 0.053, 1.14, 0.241, 918, 1194, 0.003)
    elif k == 4:
        a.hiss(0.043, 1.201, 0.592, 83, 1491, 0.37, 1.5)
        for j in range(8):
            a.thud(0.26 + j * 0.054, 0.683, 0.429, 151, 51, 0.26 * (-1) ** j)
    elif k == 5:
        for j in range(10):
            rotor(a, 0.113 + j * 0.143, 0.479, 0.387, 143, 49, 6, (-1) ** j * 0.59)
    elif k == 6:
        for s in (-1, 1):
            a.hiss(0.096, 1.238, 0.229, 349, 4991, 0.229, 2.42, s * 0.66)
            chirp(a, 0.143, 0.981, 0.219, 979, 1167 + s * 8, 0.0005, 0, s * 0.61)
            a.plate(0.39, 532 + s * 9, 0.133, 1.03, s * 0.32)
    else:
        for j in range(3):
            at = 0.251 + j * 0.39
            chirp(a, at, 0.376, 0.382, 288, 1481, 0.003, 14, 0.43 * (j - 1), True)
            a.hiss(at, 0.417, 0.22, 536, 2747, 0.076, 2.76)
    return finish(a, 0.28)


def pack_storm(pack):
    f.rng = np.random.default_rng(130080)
    for pair in range(3):
        bank = {}
        for i in range(2 * pair, 2 * pair + 2):
            bank["roar" + str(i)] = call(i)
            for k in range(3):
                bank["siege" + str(i) + str(k)] = attack(i, k)
        pack("colossus" + str(pair), bank)
    pack("surge", {**{"surge" + str(k): surge(k) for k in range(8)}, "dodge": surge(8), "revive": surge(9)})
