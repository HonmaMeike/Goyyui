"""Original music for Last Train. Optional offline composer and synthesizer.

Run python3 scripts/score.py, or name one or more arrangements as arguments.
Needs NumPy, SciPy and FFmpeg with libmp3lame. The game and its normal build
use the checked-in recordings and do not need Python or a sound bank.
"""

from functools import lru_cache
from pathlib import Path
from subprocess import run
import sys

import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 32000
CIRCLE = np.pi * 2
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets'
ENGINE = ['title', 'cabin', 'line', 'night', 'hunt', 'duel', 'titan']


def eq(x, hz, mode='lowpass', order=2):
    return sosfilt(butter(order, hz, mode, fs=RATE, output='sos'), x, axis=0)


def unit(x):
    return x / max(0.0001, np.max(np.abs(x)))


def rise(t, ms):
    return 1 - np.exp(-t * (3600 / ms))


# Synthesized mallets, modeled struck strings, bow, breath, and brass share
# the same tuning. No external samples, MIDI files or instruments.
@lru_cache(maxsize=384)
def note(voice, key, frames):
    rng = np.random.default_rng(key * 1121 + 113 * len(voice) + 24)
    f = 440 * (2.0 ** ((key - 69) / 12))
    count = frames + int(
        RATE
        * (
            {
                'felt': 0.74,
                'glass': 1.5,
                'tine': 0.73,
                'reed': 0.22,
                'pad': 0.69,
                'bow': 0.35,
                'horn': 0.37,
                'pulse': 0.08,
                'pluck': 0.38,
                'guitar': 0.16,
                'bass': 0.19,
            }[voice]
        )
    )
    t = np.arange(count) / RATE
    tail = np.exp(-6 * np.maximum(0, t - frames / RATE) / ((count - frames) / RATE))
    s = np.sin
    x = t * f * CIRCLE
    phase = x + 0.04 * s(26 * t)
    if voice == 'felt':
        # Separate bridge and hammer. The upper partials die first.
        y = np.zeros_like(t)
        for k, a in enumerate((1, 0.56, 0.295, 0.098, 0.129, 0.064, 0.061, 0.022, 0.027), 1):
            pos = x * k * (1 + k * k * 0.000076)
            y += a * (s(pos) + 0.61 * s(pos * 1.00186)) * np.exp(-t * (0.731 + k**1.37 * 0.224))
        y += 0.062 * rng.normal(size=len(t)) * np.exp(-77 * t)
        y = y * rise(t, 10)
    elif voice in ('glass', 'tine'):
        bell = voice == 'glass'
        index = 3.004 if not bell else 3.51
        y = s(x + (1.27 if bell else 0.83) * np.exp(-t * 6.4) * s(x * index + 0.21))
        y += 0.32 * s(x * 1.997) * np.exp(-t * 2.918) + 0.18 * s(x * 1.003)
        if bell:
            y += 0.128 * s(x * 4.165) * np.exp(-2.47 * t)
        y *= rise(t, 9) * np.exp(-t * (2.24 if bell else 1.84))
    elif voice == 'pad':
        y = 0
        for cents in (-0.0072, -0.003, 0.001, 0.0042, 0.0066):
            w = x * (1 + cents) + rng.uniform(0, CIRCLE) + 0.281 * s(t * 4.83 + rng.random() * 6)
            y += (
                s(w)
                + 0.39 * s(w * 2 + 0.4)
                + 0.23 * s(w * 3 + 0.2)
                + 0.13 * s(w * 4 + 0.71)
                + 0.06 * s(w * 7)
            )
        y *= rise(t, 596) * (0.87 + 0.13 * s(t * 2.817))
    elif voice == 'reed':
        w = phase + 0.107 * rise(t, 460) * s(31 * t) + 0.67 * np.exp(-t * 65)
        y = s(w) + 0.41 * s(2 * w + 0.2) + 0.227 * s(3 * w + 0.8) + 0.072 * s(4 * w)
        breath = eq(rng.normal(size=len(t)), [1650, 4900], 'bandpass')
        y = (y + 0.033 * breath) * rise(t, 105) * (0.926 + 0.063 * s(30 * t))
    elif voice in ('bow', 'horn'):
        horn = voice == 'horn'
        y = np.zeros_like(t)
        size = min(12, int(9700 / f))
        for i, cents in enumerate((-0.0051, 0, 0.0045)):
            w = x * (1 + cents) + i * 1.7 + (0.063 if horn else 0.121) * s(t * (31 + i) + 2 * i)
            w += 0.94 * np.exp(-t * 37) if horn else 0.168 * s(t * 2.72 + i)
            for k in range(1, size + 1):
                y += s(w * k + i * k * 0.97) * ((1.34 if k in (2, 3) else 1) / k ** (1.43 if horn else 1.125))
        if horn:
            y = eq(np.tanh(0.89 * y), 1920)
        y *= rise(t, 145 if horn else 99) * (0.802 + 0.194 * s(t * 4.72))
    elif voice in ('guitar', 'pluck'):
        # Plucked delay line approximated by two off-tune, increasingly
        # damped strings and a pick noise. Saturate before cabinet filtering.
        over = voice == 'guitar'
        y = 0
        for k in range(1, min(17, int(10500 / f))):
            y += (
                (s(k * x) + 0.617 * s(k * x * 1.004))
                * np.exp(-t * k * 0.644)
                * (s(1.63 * k) * 0.47 + 0.66)
                / k
            )
        y += 0.042 * rng.normal(size=len(t)) * np.exp(-52 * t)
        if over:
            y = eq(np.tanh(y * 3.86), [104, 3840], 'bandpass')
        y *= rise(t, 6) * np.exp(-t * (1.9 if over else 3.29))
    elif voice == 'pulse':
        ramp = np.mod(phase / CIRCLE, 1)
        y = eq((ramp - 0.5) * 0.87 + s(phase) + 0.371 * s(phase * 2 + 0.4) + 0.23 * s(3 * phase), 2346)
        y *= rise(t, 7) * np.exp(-t * 3.2)
    elif voice == 'bass':
        w = x + 1.077 * rise(t, 48)
        y = s(w) + 0.36 * s(2 * w) * np.exp(-t * 0.89) + 0.19 * s(3 * w + 0.23) + 0.067 * s(5 * w + 0.4)
        y = np.tanh(y * 1.43) * rise(t, 12) * np.exp(-t * 0.739)
    return unit(tail * y).astype('f')


@lru_cache(maxsize=36)
def percussion(name, k):
    rng = np.random.default_rng(120 + k)
    t = np.arange(RATE * (3 if name in ('ride', 'air', 'swell') else 1)) / RATE
    nz = rng.normal(size=len(t))
    s = np.sin
    if name == 'kick':
        y = s(t * CIRCLE * 48.3 + 26.63 * (1 - np.exp(-t * 42))) * np.exp(-t * 9.34)
        y += 0.34 * eq(nz, 3700) * np.exp(-t * 191)
        y = np.tanh(1.413 * y)
    if name in ('tom', 'iron'):
        freq = (68 if name == 'tom' else 115) * (1 + 0.11 * k)
        x = CIRCLE * t * freq + 8.6 * (1 - np.exp(-t * 23))
        y = (s(x) + 0.7 * s(1.52 * x) * np.exp(-t * 5.3) + 0.46 * s(x * 1.879)) * np.exp(-t * 7.1)
        y += 1.17 * eq(nz, [120, 2031], 'bandpass') * np.exp(-t * 13.19)
        if name == 'iron':
            y += 0.65 * s(x * 7.732) * np.exp(-t * 6.79) + 0.38 * s(13.65 * x) * np.exp(-t * 9.51)
    if name == 'anvil':
        # Low kettle body plus a short inharmonic metal tail.
        x = CIRCLE * (43 + 6 * k) * t + 12.64 * (1 - np.exp(-27.9 * t))
        y = (s(x) + 0.7 * s(1.89 * x) + 0.39 * s(2.516 * x)) * np.exp(-t * 3.6)
        y += 0.311 * (s(6.211 * x) + s(8.76 * x) + 0.412 * s(23.24 * x)) * np.exp(-6.396 * t)
        y = np.tanh(1.66 * y + eq(nz, 1350) * np.exp(-9.75 * t))
    if name == 'snare':
        y = 0.84 * s(CIRCLE * t * 182 + 4.46 * (1 - np.exp(-t * 76))) * np.exp(-t * 20)
        y += eq(nz, [1170, 10000], 'bandpass') * np.exp(-t * 14.37)
        y += 0.54 * eq(nz, [383, 2021], 'bandpass') * np.exp(-t * 17.4)
        y = np.tanh(y)
    if name == 'rim':
        y = eq(nz, [665, 5460], 'bandpass') * np.exp(-t * 57) + 0.682 * s(t * 4521) * np.exp(-t * 46)
    if name in ('hat', 'ride', 'air', 'swell'):
        y = eq(nz, [6500 if name != 'air' else 2830, 14600], 'bandpass')
        gate = np.exp(-t * dict(hat=58, ride=1.93, air=4.671, swell=1.808)[name])
        y = y * gate
        if name == 'swell':
            y = np.flip(y).copy()
    if name == 'chime':
        y = (s(2794 * t) + 0.7 * s(4429 * t) + 0.25 * s(7622 * t)) * np.exp(-t * 5.62)
    return unit(y * rise(t, 1.15)).astype('f')


class Song:
    def __init__(self, name, tempo, bars, beats=4, warm=0.215):
        self.name = name
        self.q = 60 / tempo
        self.beats = beats
        self.bars = bars
        self.reverb = warm
        self.rng = np.random.default_rng(311 + len(name))
        self.buf = np.zeros((round(bars * beats * self.q * RATE), 2), dtype='f')
        self.room = np.zeros_like(self.buf)
        self.echo = np.zeros_like(self.buf)

    def send(self, samples, beat, volume, pan, wet, echo):
        start = round(beat * RATE * self.q) % len(self.buf)
        take = min(len(samples), len(self.buf) - start)
        lr = np.sqrt([1 - pan, 1 + pan]) * 0.707 * volume
        block = (samples[:, None] * lr).astype('f')
        for target, gain in [(self.buf, 1), (self.room, wet), (self.echo, echo)]:
            if not gain:
                continue
            target[start : start + take] += block[:take] * gain
            if take < len(block):
                target[: len(block) - take] += block[take:] * gain

    def n(self, voice, key, beat, length, vol, pan=0, room=0.27, delay=0):
        if not key:
            return
        jitter = self.rng.uniform(-0.009, 0.011)
        s = note(voice, key, round(length * self.q * RATE))
        self.send(s, beat + jitter, vol * self.rng.uniform(0.939, 1.029), pan, room, delay)

    def hit(self, drum, beat, vol, k=0, pan=0):
        if drum in ('air', 'ride', 'hat', 'swell'):
            vol *= dict(air=0.246, ride=0.48, hat=0.565, swell=0.43)[drum]
        self.send(percussion(drum, k % 3), beat, vol, pan, 0.08 if drum == 'kick' else 0.35, 0)

    def theme(self, voice, bar, pattern, spacing, vol, pan=0, room=0.43, delay=0.21, transpose=0):
        for j, key in enumerate(pattern):
            if not key:
                continue
            step = spacing
            for following in pattern[j + 1 :]:
                if following:
                    break
                step += spacing
            self.n(
                voice, key + transpose, bar * self.beats + spacing * j, step * 0.918, vol, pan, room, delay
            )

    def render(self, phase=0):
        # Wrap the delay line and the diffuse tail into the start of the loop.
        for j in range(1, 5):
            left = np.roll(self.echo, round(RATE * self.q * 0.751 * j), axis=0)
            if j % 2:
                left = left[:, ::-1]
            self.buf += left * 0.438 ** (j - 1)
        for channel in range(2):
            t = np.arange(round(RATE * 2.66)) / RATE
            ir = self.rng.normal(size=len(t)) * np.exp(-t * (3.18 - self.reverb * 3))
            ir[: int(RATE * 0.018)] = 0
            ir = eq(ir, [172, 6100], 'bandpass')
            ir = ir / np.linalg.norm(ir)
            tail = fftconvolve(self.room[:, channel], ir.astype('f'))
            tail[: len(tail) - len(self.buf)] += tail[len(self.buf) :]
            self.buf[:, channel] += self.reverb * 2.2 * tail[: len(self.buf)]
        audio = eq(self.buf, 32, 'highpass')
        audio = np.roll(audio, -round(phase * RATE), axis=0)
        audio = audio * (0.185 / np.std(audio))
        audio = 0.925 * np.tanh(audio / 0.96)
        audio *= min(1, 0.862 / np.max(np.abs(audio)))
        print(
            self.name,
            round(len(audio) / RATE, 2),
            's',
            round(20 * np.log10(np.std(audio)), 2),
            'dB RMS',
            flush=True,
        )
        run(
            [
                'ffmpeg',
                '-nostdin',
                '-v',
                'error',
                '-y',
                '-f',
                'f32le',
                '-ar',
                str(RATE),
                '-ac',
                '2',
                '-i',
                'pipe:0',
                '-c:a',
                'libmp3lame',
                '-b:a',
                '112k',
                '-map_metadata',
                '-1',
                '-write_xing',
                '1',
                str(OUT / f'rail-music-{self.name}.mp3'),
            ],
            input=audio.astype('<f4').tobytes(),
            check=True,
        )
        note.cache_clear()


# Low note, then an open voicing for keyboard, strings or horn.
D = (38, 54, 57, 62, 64)
Bm = (35, 54, 59, 62, 66)
G = (31, 50, 55, 59, 62)
A = (33, 52, 57, 61, 64)
Em = (40, 52, 55, 59, 62)
Fsm = (42, 54, 57, 61, 64)
C = (36, 52, 55, 60, 64)
Am = (33, 52, 57, 60, 64)
Dm = (38, 53, 57, 62, 65)
Bb = (34, 53, 58, 62, 65)
F = (41, 53, 57, 60, 65)
As = (33, 52, 57, 62, 64)
Cs = (36, 50, 55, 60, 64)


def sustain(song, t, voicing, length, gain, voice='pad'):
    for i, k in enumerate(voicing):
        song.n(
            voice, k, t + 0.026 * i, length, gain * (1 - 0.07 * i), (-0.51, 0.57, -0.17, 0.31)[i % 4], 0.63
        )


# "The Last Light" -- a four-note call answered by the carriage melody.
def title():
    s = Song('title', 84, 24, warm=0.343)
    bars = [D, A, Bm, G, D, Fsm, Em, As] + [Bm, G, D, A, Em, G, Bm, A] + [D, A, Bm, G, Em, Fsm, G, As]
    stanza = [
        [66, 69, 71, 0, 0, 69, 64, 0],
        [61, 64, 66, 0, 64, 0, 0, 0],
        [59, 62, 66, 69, 71, 0, 69, 66],
        [67, 0, 64, 62, 59, 0, 0, 0],
        [66, 69, 71, 0, 76, 0, 74, 0],
        [73, 69, 66, 0, 64, 0, 61, 0],
        [59, 62, 64, 0, 67, 0, 66, 64],
        [62, 64, 69, 0, 0, 0, 0, 0],
    ]
    bridge = [
        [71, 0, 0, 74, 76, 74, 71, 69],
        [67, 0, 71, 0, 74, 0, 71, 69],
        [66, 0, 69, 0, 76, 0, 74, 0],
        [73, 0, 69, 0, 64, 0, 0, 0],
        [67, 71, 76, 0, 0, 74, 71, 67],
        [62, 67, 69, 71, 74, 0, 0, 0],
        [73, 0, 74, 0, 78, 0, 76, 74],
        [73, 69, 64, 0, 0, 0, 0, 0],
    ]
    for j, (r, a, b, c, d) in enumerate(bars):
        t = j * 4
        s.n('felt', r, t, 2.84, 0.48, -0.23, 0.45)
        s.n('felt', r + 12, t + 2.36, 1.4, 0.174, 0.08)
        for h, p in enumerate([a, b, c, b, d, c, b, c]):
            if j < 8 and h in (3, 5):
                continue
            s.n('felt', p, t + 0.495 * h, 0.925, 0.225 if h % 2 == 0 else 0.164, -0.36 + h * 0.076, 0.46, 0.1)
        if j >= 2:
            sustain(s, t, (a, b, c), 4, 0.061 if j < 8 else 0.11)
        if 8 <= j < 16:
            s.theme('reed', j, bridge[j - 8], 0.5, 0.217, 0.113, 0.556, 0.114)
            s.n('bass', r, t, 3.28, 0.227)
            s.hit('air', t + 2, 0.156, j, 0.16)
            s.hit('tom', t, 0.147, j)
            if j % 4 == 3:
                s.hit('swell', t + 4 - 3 / s.q, 0.166, j)
        else:
            s.theme('felt', j, stanza[j % 8], 0.5, 0.475, 0.163, 0.554, 0.226)
            if j % 4 == 0:
                s.theme('glass', j, [78, 81, 83, 0], 0.5, 0.116, 0.51, 0.72, 0.29)
            if j >= 16:
                s.n('bow', b + 12, t, 3.91, 0.127, -0.325, 0.52)
                s.n('bass', r, t, 3.4, 0.156)
                if j <= 21:
                    s.hit('tom', t, 0.153, j)
        if j == 23:
            s.n('felt', 61, t + 3, 0.91, 0.22, -0.13, 0.5)
    s.render()


# Compound time, a dry rim, soft bass, and a music box over a swaying tine.
def cabin():
    s = Song('cabin', 116, 24, 3, 0.267)
    bars = [G, D, Em, Bm, C, G, Am, D, G, Bm, C, D, Em, C, G, D, C, Bm, Am, Em, C, G, Am, D]
    top = [
        [71, 0, 74, 76, 74, 71],
        [69, 0, 66, 64, 0, 62],
        [64, 67, 71, 0, 69, 67],
        [66, 0, 62, 0, 0, 0],
        [64, 67, 72, 71, 0, 67],
        [69, 71, 74, 0, 67, 0],
        [64, 0, 69, 67, 64, 60],
        [62, 0, 0, 0, 0, 0],
        [71, 74, 79, 0, 78, 76],
        [74, 0, 71, 69, 66, 0],
        [67, 71, 72, 76, 74, 72],
        [69, 0, 66, 0, 69, 0],
        [71, 0, 76, 79, 78, 76],
        [72, 0, 67, 64, 67, 0],
        [71, 0, 69, 67, 0, 64],
        [66, 0, 0, 62, 0, 0],
        [64, 0, 67, 71, 72, 0],
        [74, 0, 71, 66, 0, 62],
        [60, 64, 69, 71, 69, 64],
        [67, 0, 64, 0, 0, 0],
        [72, 0, 71, 67, 0, 64],
        [62, 0, 67, 71, 74, 71],
        [69, 0, 72, 71, 0, 67],
        [66, 0, 64, 62, 0, 0],
    ]
    for j, (r, a, b, c, d) in enumerate(bars):
        t = j * 3
        for k, h in enumerate((r, a, b, r + 7, b, c)):
            s.n(
                'tine' if k % 3 else 'felt',
                h,
                t + k * 0.5,
                0.968,
                0.216 if k % 3 else 0.315,
                -0.291 + k * 0.08,
            )
        s.n('bass', r, t, 0.847, 0.246)
        if j % 4 != 3:
            s.n('bass', r + 7, t + 1.583, 0.86, 0.136)
        s.theme(
            'glass' if j < 8 or j >= 16 else 'reed',
            j,
            top[j],
            0.5,
            0.291 if j < 8 or j >= 16 else 0.202,
            0.134,
            0.435,
            0.175,
        )
        if 4 <= j < 22:
            s.hit('rim', t + 1.523, 0.13, j, -0.266)
            s.hit('air', t, 0.097, j, 0.39)
            s.hit('hat', t + 2.56, 0.062, j, 0.39)
            if j >= 8:
                s.n('pluck', c, t + 1.03, 1.86, 0.136, -0.325, 0.39, 0.15)
            if j % 4 == 2:
                s.hit('chime', t + 2.514, 0.034, 0, -0.39)
    s.render()


def night():
    s = Song('night', 90, 16, 5, 0.393)
    bars = [Dm, Bb, Cs, Am, Dm, F, Cs, Bb, G, Am, Bb, Cs, Dm, Cs, Bb, Am]
    lead = [
        [69, 0, 0, 67, 65, 62, 0, 0, 0, 0],
        [65, 0, 67, 69, 0, 65, 62, 60, 0, 0],
        [64, 67, 69, 0, 0, 72, 0, 0, 67, 0],
        [64, 0, 0, 60, 0, 0, 0, 0, 0, 0],
        [62, 65, 69, 72, 0, 74, 0, 0, 0, 0],
        [69, 72, 77, 0, 76, 72, 0, 69, 0, 0],
        [67, 0, 64, 0, 60, 62, 67, 69, 0, 0],
        [65, 0, 62, 0, 0, 0, 0, 0, 0, 0],
    ]
    for j, (r, a, b, c, d) in enumerate(bars):
        t = j * 5
        sustain(s, t, (r + 12, a, b, c), 4.91, 0.147)
        s.n('tine', r, t, 4.7, 0.326, 0.12, 0.553)
        for i, h in enumerate((r + 12, b, c, d, b)):
            s.n(
                'pluck',
                h,
                t + [0, 1.5, 2, 3, 4.5][i],
                1.79,
                0.241 if i % 2 == 0 else 0.174,
                -0.51 + i * 0.194,
                0.482,
                0.437,
            )
        if j > 3:
            s.theme(
                'reed' if j < 12 else 'tine',
                j,
                lead[(j - 4) % 8],
                0.5,
                0.184 if j < 12 else 0.296,
                0.1,
                0.62,
                0.32,
            )
        s.hit('air', t + 1.47, 0.134, j, 0.36)
        if 5 <= j < 14:
            s.hit('tom', t, 0.283, j)
            s.hit('tom', t + 3, 0.239, j + 2)
            s.hit('rim', t + 4.51, 0.176, j, -0.24)
        if j % 4 == 3:
            s.hit('swell', t + 5 - 3 / s.q, 0.286, j)
    s.render()


def rhythm(s, j, style, gain):
    t = j * 4
    syncs = {
        'line': ([0, 5, 8, 10], [4, 12]),
        'hunt': ([0, 3, 6, 8, 14], [4, 12]),
        'duel': ([0, 4, 8, 12], [4, 12]),
        'titan': ([0, 3, 7, 10], [8]),
    }
    kicks, snares = syncs[style]
    for step in kicks:
        s.hit('kick', t + step * 0.25, 0.865 * gain * (1 if step % 4 == 0 else 0.77))
    for step in snares:
        at = t + step * 0.25 + 0.011
        s.hit('snare', at, (0.263 if style == 'titan' else 0.431) * gain, j)
        if style != 'line':
            s.hit('iron' if style == 'titan' else 'rim', at, 0.281 * gain, j, 0.317)
    for i in range(8):
        if style == 'titan' and i % 2 == 0:
            continue
        v = 0.136 if i % 2 else 0.078
        s.hit('hat', t + i * 0.5 + 0.013 * (i % 2), v * gain, j + i, 0.36 if i % 2 else -0.168)
    if j % 8 == 0:
        s.hit('ride', t, 0.482 * gain, j, -0.332)
    if j % 8 == 7:
        s.hit('swell', t + 4 - 3 / s.q, 0.57 * gain, j, 0.42)
    if j % 4 == 3:
        for i in range(4):
            s.hit('tom', t + 3 + 0.25 * i, gain * (0.322 + i * 0.06), 3 - i, 0.54 - 0.28 * i)
        if style == 'duel':
            for i in range(4):
                s.hit('snare', t + 3.4 + i * 0.147, gain * (0.12 + 0.067 * i), i)


def wheel(s, t, intensity):
    # One heavy and one light tick per sleeper.
    for i in range(4):
        s.hit('rim', t + i + 0.004, 0.118 * intensity, i, -0.513)
        s.hit('rim', t + i + 0.22, 0.078 * intensity, i + 2, 0.382)


def line():
    s = Song('line', 112, 32, warm=0.185)
    chords = [Bm, G, D, A, Bm, G, Em, A, D, A, Bm, G, D, Fsm, G, A]
    verse = [
        [66, 0, 66, 69, 71, 0, 69, 66],
        [67, 0, 0, 66, 62, 0, 59, 0],
        [57, 62, 66, 0, 69, 66, 64, 62],
        [64, 0, 64, 0, 0, 0, 0, 57],
        [59, 0, 62, 66, 69, 71, 69, 0],
        [67, 0, 62, 0, 59, 0, 62, 0],
        [64, 67, 71, 0, 74, 0, 71, 67],
        [69, 0, 0, 0, 0, 0, 64, 0],
    ]
    lights = [
        [66, 69, 71, 0, 76, 0, 74, 0],
        [73, 0, 69, 0, 64, 0, 0, 0],
        [66, 0, 71, 78, 0, 76, 74, 71],
        [67, 69, 71, 0, 74, 0, 67, 0],
        [69, 0, 74, 0, 78, 76, 74, 0],
        [73, 0, 0, 69, 66, 0, 61, 0],
        [62, 67, 71, 74, 0, 71, 67, 0],
        [69, 0, 64, 0, 0, 0, 0, 0],
    ]
    for j in range(s.bars):
        t = 4 * j
        r, a, b, c, d = chords[j % 16]
        bright = j % 16 >= 8
        if not 16 <= j < 20:
            rhythm(s, j, 'line', 0.83 if bright else 0.664)
        wheel(s, t, 0.63 if bright else 0.989)
        for k, p in enumerate([r, r + 12, r + 7, r + 12]):
            s.n('bass', p, t + k + 0.008, 0.871, 0.384 if k % 2 == 0 else 0.255)
        for k, p in enumerate([a, c, d, b, c, b, d, c]):
            s.n('pluck', p, t + 0.5 * k, 0.73, 0.276 if k % 3 == 0 else 0.174, -0.418, 0.33, 0.155)
        if j >= 4 and not 16 <= j < 19:
            sustain(s, t, (a, b, c), 3.76, 0.095 if bright else 0.061)
        if bright:
            s.theme('reed', j, lights[j % 8], 0.5, 0.194, 0.087, 0.61, 0.203)
            s.theme('tine', j, lights[j % 8], 0.5, 0.233, 0.269, 0.28, 0.148)
            for n in (0, 1.523, 2.994):
                s.n('bow', a, t + n, 0.45, 0.123, 0.52, 0.47)
                s.n('bow', c, t + n, 0.45, 0.083, 0.12, 0.47)
            if j >= 24:
                s.n('guitar', r + 12, t, 2.82, 0.129, -0.617, 0.33)
        else:
            s.theme('tine', j, verse[j % 8], 0.5, 0.355, 0.21, 0.42, 0.22)
            if j % 4 == 2:
                s.theme('glass', j, [66, 69, 71, 0], 0.5, 0.136, 0.55, 0.652, 0.246, 12)
    s.render()


def drive(s, t, r, gain, side, thick=False):
    for off, len_ in ((0, 0.655), (1.452, 0.496), (2.465, 0.784), (3.51, 0.414)):
        for shift, pan in ((0, -side), (7, side)):
            s.n('guitar', r + shift + 12, t + off, len_, gain * (0.77 if shift else 1), pan, 0.208)
        if thick:
            s.n('guitar', r + 24, t + off + 0.027, len_ * 0.95, gain * 0.58, 0.31, 0.39)


def hunt():
    s = Song('hunt', 151, 32, warm=0.218)
    bars = [Dm, Dm, Bb, Cs, Dm, F, Bb, A, G, Bb, F, Cs, G, Dm, Bb, A]
    brass = [
        [62, 0, 0, 65, 69, 0, 67, 65],
        [62, 0, 57, 0, 60, 62, 0, 0],
        [58, 62, 65, 0, 69, 0, 0, 67],
        [64, 0, 0, 60, 62, 0, 64, 0],
        [65, 0, 69, 0, 72, 74, 72, 69],
        [65, 69, 72, 0, 69, 0, 65, 0],
        [65, 0, 62, 65, 70, 0, 69, 67],
        [64, 0, 61, 0, 57, 0, 0, 0],
    ]
    reply = [
        [67, 0, 71, 74, 0, 71, 67, 0],
        [65, 62, 65, 0, 70, 69, 65, 0],
        [69, 0, 72, 77, 0, 76, 72, 69],
        [67, 0, 64, 0, 60, 64, 67, 0],
        [71, 0, 74, 0, 79, 78, 74, 0],
        [77, 76, 74, 0, 69, 0, 65, 0],
        [62, 65, 70, 74, 77, 0, 74, 70],
        [73, 0, 69, 0, 64, 0, 61, 0],
    ]
    for j in range(s.bars):
        t = j * 4
        r, a, b, c, d = bars[j % 16]
        chorus = j % 16 >= 8
        for k, p in enumerate((r, r + 12, r + 7, r + 12, r, r, r + 12, r + 7)):
            s.n('bass', p, t + k * 0.5, 0.394, 0.314 if k % 2 else 0.42)
        for k, p in enumerate((a, c, b, a, d, c, b, c)):
            s.n('bow', p, t + k * 0.494, 0.308, 0.147 if k % 3 else 0.223, -0.48, 0.316)
        if j < 16 or j >= 20:
            rhythm(s, j, 'hunt', 0.912)
            drive(s, t, r, 0.214, 0.578, chorus)
        else:
            wheel(s, t, 1.574)
            s.hit('tom', t, 0.529, j)
            s.hit('tom', t + 2.48, 0.474, j + 1)
        if chorus:
            sustain(s, t, (b, c, d), 3.76, 0.129)
            s.theme('bow', j, reply[j % 8], 0.5, 0.253, 0.19, 0.538, 0.159)
            s.theme('horn', j, reply[j % 8], 0.5, 0.172, -0.179, 0.372, 0.135, -12)
        else:
            s.theme('horn', j, brass[j % 8], 0.5, 0.336, 0.167, 0.419, 0.127)
            if j >= 4:
                s.theme('pluck', j, brass[j % 8], 0.5, 0.199, 0.48, 0.42, 0.215, 12)
        if j % 4 == 0:
            s.hit('iron', t, 0.272, 2, -0.38)
    s.render()


def duel():
    s = Song('duel', 136, 32, warm=0.194)
    bars = [Em, C, G, D, Em, C, Am, Bm, Em, D, C, Am, Em, G, C, Bm]
    riff = [
        [64, 0, 67, 0, 71, 74, 71, 0],
        [72, 0, 71, 69, 67, 0, 64, 0],
        [62, 67, 69, 71, 0, 74, 0, 71],
        [69, 0, 66, 0, 62, 0, 0, 0],
        [64, 67, 71, 0, 76, 74, 71, 0],
        [72, 0, 76, 0, 79, 0, 76, 0],
        [72, 71, 69, 0, 64, 0, 60, 0],
        [62, 0, 66, 0, 71, 0, 0, 0],
    ]
    rise = [
        [76, 0, 71, 0, 67, 71, 74, 76],
        [78, 0, 0, 74, 69, 0, 66, 0],
        [67, 71, 72, 0, 76, 0, 74, 72],
        [71, 69, 0, 64, 60, 0, 0, 0],
        [76, 79, 78, 0, 76, 74, 71, 0],
        [67, 71, 74, 79, 0, 76, 74, 0],
        [72, 0, 67, 0, 64, 0, 67, 69],
        [71, 0, 74, 0, 78, 76, 74, 71],
    ]
    for j in range(s.bars):
        t = j * 4
        r, a, b, c, d = bars[j % 16]
        if r > 38:
            r -= 12
        chorus = j % 16 >= 8
        drop = 16 <= j < 20
        rhythm(s, j, 'duel', 0.423 if drop else 1.02)
        if j % 2 == 1 and not drop:
            for off in (1.75, 3.75):
                s.hit('hat', t + off, 0.136, j, -0.54)
        wheel(s, t, 0.981)
        for k in range(8):
            p = [r, r + 12, r, r + 7, r, r + 12, r + 7, r][k]
            s.n('bass', p, t + 0.5 * k, 0.435, 0.438 if k % 2 == 0 else 0.334)
            if not drop:
                s.n('pulse', p + 12, t + 0.5 * k + 0.046, 0.361, 0.252, -0.237, 0.182)
            s.n(
                'pulse',
                ([a, b, c, d, c, b, d, b] if chorus else [b, a, c, b, a, c, d, c])[k] + 12,
                t + k * 0.5 + 0.25,
                0.18,
                0.106 if drop else 0.149,
                -0.55 if k % 2 else 0.46,
                0.34,
                0.206,
            )
        seq = (rise if chorus else riff)[j % 8]
        if chorus:
            sustain(s, t, (a, b, c), 3.919, 0.167)
            drive(s, t, r, 0.123, 0.67)
            s.theme('bow', j, seq, 0.5, 0.247, -0.164, 0.36, 0.205)
        if not drop:
            s.theme('guitar', j, seq, 0.5, 0.201, 0.268, 0.266, 0.235)
            s.theme('pulse', j, seq, 0.5, 0.16, 0.015, 0.285, 0.17)
        else:
            s.theme('glass', j, seq, 0.5, 0.26, 0.422, 0.493, 0.484)
            sustain(s, t, (b, c, d), 3.921, 0.163)
    s.render()


def titan():
    # Four 4/4 bars = 221 fixed simulation steps at 30 Hz. A pickup of
    # 425 ms puts the first open core on beat one at 5.1 s, not on first tap.
    s = Song('titan', 16 * 60 / (221 / 30), 32, warm=0.299)
    bars = [Dm, Bb, A, Dm, Dm, Cs, Bb, G, G, Bb, A, Dm, Dm, Cs, Am, Bb]
    call = [
        [50, 0, 53, 0, 57, 0, 60, 57],
        [58, 0, 0, 53, 50, 0, 48, 0],
        [49, 52, 57, 0, 0, 52, 49, 0],
        [50, 0, 0, 0, 0, 0, 57, 0],
        [62, 0, 65, 0, 69, 0, 72, 69],
        [67, 0, 64, 0, 60, 0, 62, 0],
        [58, 0, 62, 65, 70, 0, 69, 0],
        [67, 0, 0, 0, 0, 0, 62, 0],
        [59, 0, 62, 0, 67, 0, 69, 0],
        [65, 0, 69, 70, 74, 0, 70, 0],
        [73, 0, 69, 0, 64, 61, 57, 0],
        [62, 0, 0, 0, 0, 0, 0, 0],
        [62, 0, 65, 69, 72, 0, 69, 0],
        [67, 0, 72, 0, 76, 0, 74, 72],
        [69, 0, 64, 60, 57, 0, 0, 0],
        [58, 0, 0, 0, 65, 0, 0, 0],
    ]
    for j in range(s.bars):
        t = j * 4
        r, a, b, c, d = bars[j % 16]
        last = j >= 16
        i = j % 4
        if r > 39:
            r -= 12
        for k, key in enumerate([r, r + 12, r + 7, r, r + 12, r + 7, r, r + 12]):
            s.n('bass', key, t + 0.5 * k, 0.461, 0.539 if k in (0, 3, 6) else 0.348)
        if i != 2:
            rhythm(s, j, 'titan', 1.13)
        for k, offset in enumerate(
            ([0, 1.5, 2.97], [0.5, 2, 2.76], [0.5, 1, 1.5, 2, 2.5, 3, 3.24, 3.5, 3.74], [0, 3])[i]
        ):
            strength = 0.572 if i != 2 else 0.187 + 0.38 * offset / 4
            s.hit('tom', t + offset, strength * 1.264, 2 - k % 3, -0.243 if k % 2 else 0.352)
            if k % 2 == 0:
                s.hit('iron', t + offset, 0.357 if i != 2 else 0.114, k + 1, 0.37 if k % 3 else -0.26)
        if i in (0, 1, 3):
            s.hit('anvil', t, 0.832 if i == 3 else 0.542, j % 2)
            s.hit('anvil', t + 0.022, 0.354, 2, 0.371)
        if i == 3:
            s.hit('kick', t, 1.131)
            s.hit('ride', t, 0.468, 1)
            sustain(s, t, (a, b, c), 3.69, 0.236, 'horn')
            for h, k in enumerate((c + 12, d + 12, c + 12, b + 12, d + 12, c + 12, b + 12, a + 12)):
                s.n('glass', k, t + 0.486 * h, 1, 0.197, 0.41 - 0.11 * h, 0.59, 0.377)
        if i == 2:
            s.hit('swell', t + 4 - 3 / s.q, 0.792, 1, 0.15)
        for k, key in enumerate([a, b, a, c, b, c, d, b]):
            s.n('bow', key, t + 0.5 * k, 0.354, 0.241 if k % 3 == 0 else 0.173, -0.55, 0.398)
            if last:
                s.n('bow', key + 12, t + 0.5 * k + 0.023, 0.235, 0.142, 0.448, 0.371)
                if k % 2:
                    s.n('pulse', key - 12, t + 0.5 * k, 0.254, 0.212, 0.28, 0.264)
        if i in (0, 1):
            sustain(s, t, (r + 12, a, b), 3.92, 0.116)
            drive(s, t, r, 0.186 if last else 0.13, 0.47, last)
        if j >= 8 and i != 2:
            sustain(s, t, (b, c, d), 3.815, 0.124)
        s.theme('horn', j, call[j % 16], 0.5, 0.452 if i != 2 else 0.288, 0.111, 0.375, 0.084)
        if last:
            s.theme('bow', j, call[j % 16], 0.5, 0.195, 0.398, 0.317, 0.153, 12)
    s.render(phase=s.q * 12 - 5.1)


if __name__ == '__main__':
    names = sys.argv[1:] or ENGINE
    for track in names:
        if track not in ENGINE:
            raise SystemExit('Unknown track: ' + track)
        globals()[track]()
