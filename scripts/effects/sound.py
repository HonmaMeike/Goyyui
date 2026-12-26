"""Stereo physics and Foley for Last Train. Deterministic seed, 44.1 kHz.
Build with python3 scripts/effects/bake.py. Requires NumPy, SciPy and ffmpeg.
The first sixteen takes are the approved Spark engine audition.
"""

import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(2721)


def axis(sec):
    return np.arange(round(sec * SR)) / SR


def gate(t, total, attack, release):
    return np.clip(t / attack, 0, 1) * np.clip((total - t) / release, 0, 1)


def wave(f, phase=0):
    return np.sin(TAU * np.cumsum(f) / SR + phase)


def norm(x):
    return x / max(1e-9, np.mean(x**2) ** 0.5)


def band(x, lo, hi, order=2):
    if not lo:
        typ, cut = "lowpass", hi
    elif not hi:
        typ, cut = "highpass", lo
    else:
        typ, cut = "bandpass", [lo, hi]
    return signal.sosfilt(signal.butter(order, cut, btype=typ, output="sos", fs=SR), x, axis=0)


def air(t, lo, hi):
    return norm(band(rng.standard_normal(len(t)), lo, hi))


def drift(t, span=40):
    return norm(
        np.interp(
            t,
            np.arange(0, len(t) / SR + 2 / span, 1 / span),
            rng.standard_normal(len(np.arange(0, len(t) / SR + 2 / span, 1 / span))),
        )
    )


class Track:
    def __init__(self, sec):
        self.length = sec
        self.mix = np.zeros((round(sec * SR), 2))

    def put(self, at, signal, pan=0):
        s = int(round(at * SR))
        n = min(len(signal), len(self.mix) - s)
        if n <= 0:
            return
        p = (pan + 1) * np.pi / 4
        self.mix[s : s + n, 0] += signal[:n] * np.cos(p)[:n] if np.ndim(p) else signal[:n] * np.cos(p)
        self.mix[s : s + n, 1] += signal[:n] * np.sin(p)[:n] if np.ndim(p) else signal[:n] * np.sin(p)

    def hiss(self, at, sec, level, lo, hi, a=0.003, d=4, pan=0):
        t = axis(sec)
        self.put(at, level * air(t, lo, hi) * gate(t, sec, a, sec * 0.21) * np.exp(-d * t / sec), pan)

    def thud(self, at, sec, vol, f0=152, f1=42, pan=0):
        t = axis(sec)
        f = f1 + (f0 - f1) * np.exp(-t / (sec * 0.102))
        # The second harmonic is audible even on a small speaker.
        v = wave(f) + 0.31 * wave(1.981 * f, 0.16) + 0.19 * wave(2.983 * f, 0.75)
        self.put(at, vol * np.tanh(v * 1.39) * gate(t, sec, 0.0017, sec * 0.25) * np.exp(-4.17 * t / sec), pan)
        self.hiss(at, sec, vol * 0.26, f1, 3 * f1, 0.003, 4, pan)

    def plate(self, at, pitch, vol, ring=0.39, pan=0):
        # Inharmonic partials of a struck metal plate with a fast broadband excitation.
        for f, amt, rel in [
            (1, 1, 1),
            (1.526, 0.64, 0.84),
            (2.138, 0.51, 1.16),
            (3.613, 0.25, 0.52),
            (5.944, 0.18, 0.437),
            (8.301, 0.135, 0.28),
        ]:
            freq = pitch * f
            if freq > 13300:
                continue
            sec = ring * rel
            t = axis(sec)
            v = wave(freq * (1 + 0.018 * np.exp(-t / 0.015)), rng.uniform(0, TAU))
            self.put(at, vol * amt * v * gate(t, sec, 0.0006, sec * 0.21) * np.exp(-5 * t / sec), pan)
        self.hiss(at, min(ring, 0.071), vol * 0.87, 1600, 8040, 0.001, 6, pan)

    def valve(self, at, vol, side=0):
        self.hiss(at, 0.042, 0.63 * vol, 1200, 6530, 0.0007, 4.89, side)
        self.plate(at + 0.008, 852, 0.361 * vol, 0.111, side)
        self.thud(at + 0.021, 0.184, 0.63 * vol, 278, 69, side)
        self.hiss(at + 0.041, 0.133, 0.21 * vol, 2023, 9140, 0.012, 4, side)
        self.plate(at + 0.127, 422, 0.49 * vol, 0.17, side)
        self.hiss(at + 0.132, 0.084, 0.24 * vol, 483, 3369, 0.001, 5, side)

    def valley(self, mix=0.32, scale=1):
        reflected = band(self.mix, 110, 3500)
        for ms, amp, side in [
            (63, 1, 0),
            (87, 0.716, 1),
            (185, 0.514, 1),
            (227, 0.315, 0),
            (402, 0.236, 1),
            (533, 0.139, 0),
        ]:
            n = int(scale * ms * 0.001 * SR)
            self.mix[n:, side] += reflected[:-n, 1 - side] * mix * amp

    def loop(self, seconds):
        # Fold an overlap through the loop seam with an equal-power taper.
        n = round(seconds * SR)
        u = np.linspace(0, np.pi / 2, len(self.mix) - n)[:, None]
        self.mix[: len(u)] = self.mix[n:] * np.cos(u) + self.mix[: len(u)] * np.sin(u)
        self.mix = self.mix[:n]
        self.length = seconds

    def finish(self, seamless=False):
        x = band(self.mix, 31, 16150, 2)
        # Gentle shared peak softening, not independent L/R normalization.
        x = np.tanh(x / (np.quantile(abs(x), 0.99983) * 1.25 + 1e-9) * 1.38)
        if not seamless:
            x *= gate(axis(self.length), self.length, 0.0012, 0.044)[:, None]
        return x


def horn():
    a = Track(3.256)
    a.valve(0.012, 0.183, -0.15)
    a.hiss(0.076, 0.889, 0.058, 1148, 6708, 0.084, 1.62, 0.25)
    # As air pressure builds the three bells start at slightly different times.
    for onset, dur, gain in [(0.107, 0.377, 0.87), (0.691, 1.338, 1.0)]:
        for i, (hz, vol, side) in enumerate(
            [(221.3, 0.90, -0.29), (282.8, 0.72, 0.1), (347.6, 0.61, 0.26), (447.4, 0.12, 0.06)]
        ):
            attack = 0.048 + 0.006 * i
            t = axis(dur + 0.167)
            pressure = gate(t, dur + 0.167, attack, 0.234) ** 0.7
            vib = drift(t, 33)
            f = hz * (
                1.0
                - 0.056 * np.exp(-t / 0.034)
                - 0.048 * (1 - pressure)
                + 0.0023 * vib
                + 0.0019 * np.sin(t * 49 + i)
            )
            phase = TAU * np.cumsum(f) / SR
            v = np.zeros_like(t)
            for k, w in enumerate([1, 0.806, 0.478, 0.381, 0.317, 0.207, 0.122, 0.094, 0.052, 0.027, 0.02], 1):
                v += w * np.sin(k * phase + i * 0.581 + k * 0.37 + vib * 0.029 * k)
            v = np.tanh(v * 0.896)
            v += air(t, 819, 4400) * 0.095
            v *= pressure * (1 + 0.063 * drift(t, 21) + 0.13 * np.exp(-t / 0.186))
            a.put(onset + 0.009 * i, v * gain * vol * 0.274, side)
        a.hiss(onset + dur, 0.5, 0.077, 2187, 9436, 0.024, 4, -0.305)
    a.hiss(2.061, 1.12, 0.057, 360, 4800, 0.15, 3, 0.39)
    a.valley(0.475, 1.48)
    return a.finish()


def travel():
    # A 4 s loop at 12 m/s. One rail joint every 6 m, one pair of bogies per half second.
    a = Track(4.66)
    t = axis(a.length)
    a.put(0, 0.061 * air(t, 39, 134) + 0.022 * air(t, 180, 306))
    for s in [-1, 1]:
        runout = 1 + 0.127 * drift(t, 9) + 0.18 * np.sin(t * TAU * 4 + s * 0.271)
        a.put(
            0,
            runout * (air(t, 92, 423) * 0.029 + 0.018 * air(t, 1031, 7026) + 0.012 * air(t, 2434, 3376)),
            s * 0.84,
        )
        f = 51.25 + 0.53 * np.sin(TAU * 0.75 * t) + 0.263 * drift(t, 10)
        a.put(0, 0.043 * wave(f) + 0.015 * wave(f * 2.14) + 0.006 * wave(f * 3.99), s * 0.46)
    for i in range(10):
        at = i * 0.5
        for j, (delta, vol, pan) in enumerate(
            [(0.0, 0.96, -0.36), (0.113, 0.69, 0.18), (0.244, 0.422, 0.26), (0.345, 0.314, -0.23)]
        ):
            v = vol * rng.uniform(0.82, 1.08)
            a.thud(at + delta, 0.156, v * 0.297, 179, 66, pan)
            a.hiss(at + delta, 0.138, v * 0.179, 330, 2487, 0.001, 5.3, pan)
            a.plate(at + delta + 0.008, 374 + rng.uniform(-4, 6), 0.098 * v, 0.20, pan)
            a.plate(at + delta + 0.015, 1108 + rng.uniform(-9, 7), 0.029 * v, 0.19, -pan)
        a.hiss(at + 0.005, 0.317, 0.05, 622, 5079, 0.053, 2.2, 0.52 * (-1) ** i)
    for at in (0.81, 2.72):
        sec = 0.619
        t = axis(sec)
        a.put(at, 0.023 * wave(1833 + drift(t, 11) * 19) * np.sin(t * np.pi / sec) ** 2, 0.718)
    a.loop(4)
    return a.finish(seamless=True)


def draft():
    a = Track(5.17)
    for s in (-0.93, 0.93):
        t = axis(a.length)
        breath = 1 + 0.17 * drift(t, 1.51) + 0.045 * drift(t, 5)
        a.put(0, (0.033 * air(t, 67, 385) + 0.016 * air(t, 332, 1177) + 0.005 * air(t, 1423, 5802)) * breath, s)
    a.loop(4.5)
    return a.finish(seamless=True)


def charge():
    a = Track(0.458)
    t = axis(0.344)
    opening = np.clip(t / 0.33, 0, 1)
    f = 126 * 9.4**opening
    p = TAU * np.cumsum(f + drift(t, 88) * 5) / SR
    arc = np.sin(p + 0.214 * np.sin(p * 1.61)) + 0.42 * np.sin(p * 2.034) + 0.2 * np.sin(3.17 * p)
    a.put(
        0,
        (arc * 0.171 + 0.12 * air(t, 466, 8442) + 0.15 * wave(97 - 59 * opening))
        * gate(t, 0.344, 0.076, 0.017)
        * (0.62 + 0.89 * opening),
    )
    for i, at in enumerate((0.005, 0.117, 0.199, 0.265)):
        s = (-1) ** i * 0.347
        a.hiss(at, 0.082, 0.191, 2043, 10441, 0.002, 4, s)
        a.plate(at, 538 + 143 * i, 0.094, 0.15, s)
        a.thud(at, 0.087, 0.231, 184, 78, s)
    a.hiss(0.262, 0.103, 0.18, 120, 888, 0.061, 1)
    return a.finish()


def discharge():
    a = Track(1.63)
    a.thud(0.003, 0.675, 1.219, 187, 46)
    a.thud(0.088, 0.563, 0.701, 98, 37, 0.16)
    a.hiss(0, 0.064, 1.157, 631, 11673, 0.0006, 5)
    a.hiss(0.006, 0.312, 0.71, 96, 2251, 0.002, 5.5)
    a.hiss(0.028, 0.726, 0.359, 52, 423, 0.015, 4.3)
    a.plate(0.012, 272, 0.41, 0.287)
    a.plate(0.023, 1787, 0.152, 0.376)
    t = axis(0.429)
    p = TAU * np.cumsum(93 + 2413 * np.exp(-t / 0.049)) / SR
    # Doppler sweep: the bolt passes the camera and vanishes into the valley.
    a.put(
        0.014,
        (np.sin(p) + 0.27 * np.sin(2.17 * p)) * 0.39 * gate(t, 0.422, 0.009, 0.201) * np.exp(-5 * t),
        np.tanh((t - 0.044) * 12) * 0.665,
    )
    a.hiss(0.051, 0.304, 0.225, 2013, 7831, 0.012, 3, 0.58)
    a.valve(0.239, 0.368, -0.44)
    a.hiss(0.278, 1.286, 0.134, 191, 2062, 0.062, 4.46, 0.35)
    a.hiss(0.346, 1.09, 0.113, 76, 355, 0.042, 3.15, -0.46)
    a.valley(0.383, 1.17)
    return a.finish()


def ricochet(a, at, lev, side):
    for j in range(3):
        tm = at + rng.uniform(0.008, 0.054) + (0.099 * j)
        a.plate(tm, rng.uniform(1146, 2427), lev * (0.62**j), rng.uniform(0.12, 0.51), side)
    a.hiss(at, 0.34, lev * 0.35, 2818, 9159, 0.017, 4, side)


def contact(kind, i):
    a = Track(2.29 if kind == "destroy" else 1.15)
    base = [337, 430, 274][i]
    a.plate(0.002, base, 0.658, 0.407, -0.087)
    a.plate(0.017, base * 1.92, 0.227, 0.613, 0.094)
    a.thud(0.012, 0.471, 0.752, 181, 52)
    a.hiss(0.001, 0.153, 0.566, 512, 6750, 0.001, 5)
    a.hiss(0.004, 0.37, 0.43, 106, 1140, 0.004, 5)
    if kind == "destroy":
        for j, (at, gain) in enumerate([(0.012, 1.26), (0.175, 0.877), (0.285, 0.564)]):
            p = (j - 1) * 0.448
            a.thud(at, 0.923, gain * 1.2, 153 - j * 20, 35, p)
            a.hiss(at, 1.017, 0.706 * gain, 43, 333, 0.008, 5, p)
            a.hiss(at, 1.399, 0.269 * gain, 462, 4753, 0.012, 5, p)
        a.hiss(0.186, 1.97, 0.162, 128, 901, 0.21, 2.744, 0.274)
        for j in range(16):
            ricochet(a, rng.uniform(0.314, 1.412), rng.uniform(0.015, 0.084), rng.uniform(-0.94, 0.94))
        a.valley(0.414, 1.22)
    elif kind == "hurt":
        a.thud(0.019, 0.8, 1.1, 91, 39)
        a.plate(0.038, 133, 0.391, 0.784, 0.427)
        a.hiss(0.061, 0.792, 0.209, 154, 3970, 0.007, 3, -0.41)
        a.valve(0.312, 0.255, 0.541)
    else:
        for j in range(3):
            ricochet(a, rng.uniform(0.075, 0.378), rng.uniform(0.041, 0.121), rng.uniform(-0.925, 0.925))
        t = axis(0.412)
        a.put(
            0.033,
            0.19 * wave(1009 + 4416 * np.exp(-t / 0.079)) * np.exp(-7 * t) * gate(t, 0.41, 0.004, 0.079),
            -0.56,
        )
        a.valley(0.301, 0.63)
    return a.finish()


def vent(stop):
    a = Track(1.841 if stop else 1.443)
    a.valve(0.008, 0.438, -0.319)
    if stop:
        t = axis(1.218)
        v = 1 + 0.176 * drift(t, 33)
        f = 1217 + 119 * np.cos(2.5 * t) + 12 * drift(t, 19)
        sound = (wave(f) + wave(f * 1.021) * 0.32 + wave(f * 0.472) * 0.75) * 0.108 + 0.064 * air(t, 1701, 6692)
        a.put(0.044, sound * gate(t, 1.218, 0.141, 0.429) * v, 0.51)
        a.thud(0.717, 0.518, 0.35, 178, 51)
        a.plate(0.785, 295, 0.132, 0.574, -0.404)
        a.hiss(0.69, 1.065, 0.184, 676, 7812, 0.051, 3, -0.419)
    else:
        t = axis(1.402)
        a.put(
            0,
            (0.127 * air(t, 76, 460) + 0.04 * air(t, 814, 2781)) * np.sin(t * np.pi / 1.402) ** 1.79,
            -np.cos(t * np.pi / 1.402) * 0.916,
        )
        a.put(0.108, 0.156 * wave(46 + 174 * np.exp(-t / 0.181)) * gate(t, 1.15, 0.061, 0.807))
        a.thud(0.104, 0.69, 0.527, 123, 39)
        for s in [-1, 1]:
            a.hiss(0.168 + s * 0.061, 0.933, 0.143, 1772, 10174, 0.058, 3.29, 0.74 * s)
        a.hiss(0.106, 0.564, 0.26, 243, 1373, 0.021, 3.57)
    a.valley(0.217)
    return a.finish()


def console(which):
    a = Track({"warning": 0.97, "lock": 0.36, "reload": 0.72, "tick": 0.226}[which])
    if which == "reload":
        a.valve(0.006, 0.619, 0.34)
        a.plate(0.212, 397, 0.182, 0.418, -0.33)
        a.hiss(0.179, 0.312, 0.104, 521, 4915, 0.011, 4, -0.28)
        a.thud(0.244, 0.288, 0.519, 250, 77)
        a.plate(0.26, 1913, 0.075, 0.42)
    elif which == "warning":
        for at in [0, 0.299, 0.598]:
            t = axis(0.215)
            f = 610 + 209 * np.exp(-t / 0.046)
            a.put(at, 0.216 * (wave(f) + 0.268 * wave(f * 1.993)) * gate(t, 0.215, 0.011, 0.136))
            a.hiss(at, 0.103, 0.045, 2812, 4179, 0.01, 3.32)
    else:
        a.valve(0.001, 0.246, 0.14)
        a.plate(0.037, 1136, 0.112, 0.122, -0.101)
        if which == "lock":
            a.plate(0.092, 1748, 0.077, 0.20)
            a.thud(0.084, 0.141, 0.24, 374, 188)
    return a.finish()


def level(x):
    y = band(x, 67, None) + 0.473 * band(x, 1580, None, 1)
    n = min(len(x), round(0.20 * SR))
    power = np.concatenate([[0], np.cumsum(np.mean(y * y, axis=1))])
    return np.sqrt(np.max(power[n:] - power[:-n]) / n)


def match(x):
    gain = min(0.84 / np.max(abs(x)), 0.131 / level(x))
    return x * gain


def audition():
    global rng
    rng = np.random.default_rng(2721)
    cues = {
        "horn": horn(),
        "rail": travel(),
        "air": draft(),
        "boost": vent(False),
        "brake": vent(True),
        "wind": charge(),
        "launch": discharge(),
        "destroy": contact("destroy", 2),
        "hurt": contact("hurt", 1),
    }
    for index in range(3):
        cues["impact" + str(index)] = contact("impact", index)
    for k in ["tick", "warning", "lock", "reload"]:
        cues[k] = console(k)
    return cues
