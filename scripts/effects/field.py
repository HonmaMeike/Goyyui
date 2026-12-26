"""Switches, salvage links, armour response and air around the train."""

import sound as f
from armoury import chirp, shards, shell, spark
from sound import Track, ricochet


def interface(key):
    if key.startswith("lamp"):
        a = Track(0.392)
        hz = (396, 528, 732)[int(key[-1])]
        a.thud(0.004, 0.137, 0.237, 159, 83)
        a.plate(0.009, hz, 0.17, 0.37)
        chirp(a, 0.036, 0.307, 0.193, hz * 2.014, hz * 1.981, 0.0003)
    elif key in ("tap", "cog", "lock", "miss", "ding", "select"):
        a = Track(0.521 if key == "ding" else 0.326)
        if key == "tap":
            a.plate(0.002, 694, 0.11, 0.063, 0.127)
            a.thud(0.002, 0.103, 0.513, 456, 187)
            a.hiss(0.014, 0.082, 0.187, 523, 3744, 0.002, 5.9)
        elif key == "cog":
            for j in range(3):
                a.thud(j * 0.049, 0.108, 0.337, 239, 114, 0.111 * (-1) ** j)
                a.hiss(j * 0.049, 0.061, 0.211, 461, 4798, 0.0016, 5.96)
                a.plate(j * 0.049 + 0.016, 1091 - j * 54, 0.059, 0.061)
            a.plate(0.143, 377, 0.129, 0.168)
        elif key == "select":
            a.thud(0.003, 0.087, 0.249, 333, 88)
            chirp(a, 0.025, 0.174, 0.156, 447, 657, 0.0006)
            a.plate(0.026, 672, 0.061, 0.16)
        elif key == "miss":
            a.thud(0.001, 0.259, 0.52, 273, 76)
            chirp(a, 0.039, 0.214, 0.318, 372, 158, 0.006, 29)
        elif key == "ding":
            a.plate(0.004, 858, 0.162, 0.334)
            a.thud(0.004, 0.115, 0.074)
            chirp(a, 0.069, 0.372, 0.117, 1331, 1304, 0.001)
        elif key == "lock":
            a.hiss(0.002, 0.057, 0.137, 354, 5196, 0.002, 6.12)
            a.thud(0.032, 0.144, 0.348, 251, 72)
            a.plate(0.077, 981, 0.143, 0.224)
            chirp(a, 0.092, 0.132, 0.099, 1028, 1138, 0.006)
    elif key in ("arrive", "rare", "level", "win", "lose"):
        rare = key == "rare"
        a = Track(1.813 if rare else 1.294)
        a.valve(0, 0.301)
        if key == "lose":
            a.thud(0.008, 0.854, 0.789, 124, 41)
            a.plate(0.062, 149, 0.291, 1.172, -0.282)
            a.hiss(0.083, 0.811, 0.193, 732, 6397, 0.073, 3.43, 0.264)
            chirp(a, 0.097, 0.992, 0.362, 311, 86, 0.013, 6)
        else:
            # A crate latch, pressure release and an upward glass shimmer.
            width = {"arrive": 0.43, "rare": 0.869, "win": 0.78, "level": 0.36}[key]
            strikes = {"arrive": 3, "rare": 14, "win": 8, "level": 5}[key]
            a.thud(0.017, 0.49, 0.469, 202, 49)
            a.plate(0.081, 417, 0.105, 0.671)
            a.hiss(0.043, width, 0.071, 741, 11364, 0.191, 1.6, -0.149)
            for j in range(strikes):
                at = 0.137 + f.rng.random() * width * 0.814
                pitch = 1171 + at * 2024 + f.rng.uniform(-186, 154)
                a.plate(at, pitch, 0.032, 0.276, f.rng.uniform(-0.911, 0.911))
            chirp(a, 0.037, width, 0.134, 355, 1358, 0.003, 0, -0.117, True)
            a.plate(width + 0.051, 1069, 0.133, 0.547, 0.135)
            if rare or key == "win":
                a.thud(width, 0.384, 0.366, 186, 57)
                shards(a, width + 0.136, 0.201, 0.321, 13)
            a.valley(0.294, 0.632)
    elif key in ("signal", "inRange", "latched", "slip", "winch"):
        a = Track(0.839)
        if key == "signal":
            a.hiss(0, 0.371, 0.147, 1220, 4607, 0.004, 4.71)
            for t in [0, 0.149]:
                chirp(a, t, 0.122, 0.191, 1027, 1083, 0.0009)
            a.hiss(0.276, 0.361, 0.079, 670, 5741, 0.021, 4.3)
        if key == "inRange":
            a.plate(0.006, 1149, 0.133, 0.173)
            chirp(a, 0.014, 0.172, 0.147, 761, 1182, 0.001)
        if key in ("latched", "slip"):
            a.plate(0.006, 239, 0.37, 0.474, 0.137)
            a.thud(0.011, 0.213, 0.478, 274, 112)
            a.hiss(0.014, 0.311, 0.181, 529, 5218, 0.003, 4.1)
            if key == "slip":
                chirp(a, 0.027, 0.439, 0.337, 732, 106, 0.024, 11, -0.239)
                a.hiss(0.076, 0.551, 0.196, 369, 4017, 0.036, 3)
            else:
                a.valve(0.109, 0.331)
                a.plate(0.289, 863, 0.139, 0.439, 0.384)
        if key == "winch":
            for j in range(6):
                a.plate(j * 0.082, 262 + 13 * j, 0.113, 0.19, -0.222)
                a.hiss(j * 0.082 + 0.01, 0.088, 0.097, 952, 7065, 0.005, 5.3, 0.191)
            chirp(a, 0.018, 0.542, 0.311, 139, 329, 0.017, 43)
            a.thud(0.537, 0.233, 0.617, 322, 71)
    elif key in ("draw", "fit", "reforge", "scrap"):
        a = Track(0.979)
        a.valve(0.008, 0.528, -0.185)
        if key == "draw":
            for i in range(6):
                at = 0.067 + 0.068 * i
                q = 0.163 * i - 0.45
                a.hiss(at, 0.139, 0.192, 1684, 7607, 0.011, 3.6, q)
                a.plate(at + 0.014, 1307 + i * 83, 0.116, 0.139, q)
            a.plate(0.447, 472, 0.122, 0.366)
            chirp(a, 0.121, 0.441, 0.163, 239, 904, 0.007, 17, 0.061, True)
        elif key == "fit":
            a.hiss(0.039, 0.352, 0.224, 410, 4428, 0.076, 3)
            a.plate(0.116, 416, 0.228, 0.227, 0.177)
            a.thud(0.164, 0.419, 0.532, 187, 43)
            a.plate(0.289, 1228, 0.131, 0.152, 0.247)
        elif key == "reforge":
            for j in range(3):
                a.plate(0.156 * j, 256 + 39 * j, 0.369, 0.363, -0.271)
                spark(a, 0.156 * j + 0.029, 0.264, 0.128, 0.31)
            a.thud(0.438, 0.361, 0.651, 161, 76)
            chirp(a, 0.374, 0.37, 0.215, 143, 622, 0.013)
        else:
            a.hiss(0.067, 0.491, 0.213, 535, 5644, 0.08, 2.39)
            ricochet(a, 0.146, 0.168, 0.364)
            a.thud(0.169, 0.218, 0.336, 263, 93)
    else:
        raise ValueError(key)
    return a.finish()


def combat(key):
    a = Track({"thunder": 2.36, "storm": 1.64, "wreck": 1.831}.get(key, 1.211))
    if key == "boom":
        shell(a, 0, 1.112, 1.23)
        a.hiss(0.043, 0.858, 0.382, 46, 429, 0.061, 2.71)
        a.thud(0.101, 0.971, 0.989, 112, 41)
        ricochet(a, 0.157, 0.143, -0.437)
    elif key in ("absorb", "guard", "pulse"):
        a.thud(0, 0.491, 0.493, 207, 59)
        if key == "pulse":
            chirp(a, 0, 0.672, 0.348, 1434, 106, 0.061, 31)
            a.hiss(0.021, 0.686, 0.254, 97, 2698, 0.051, 3.72)
        else:
            for s in (-1, 1):
                a.plate(0.016, 0.01 * s + 361, 0.183, 0.668, s * 0.347)
                chirp(a, 0.032, 0.676, 0.216, 279 + s * 47, 717, 0.009, 17, s * 0.488)
                a.hiss(0.017, 0.441, 0.093, 1021, 10741, 0.078, 3, 0.581 * s)
            if key == "guard":
                shell(a, 0.012, 0.451, 0.791)
                a.plate(0.106, 211, 0.194, 0.414)
    elif key in ("thunder", "storm"):
        if key == "storm":
            for j in range(3):
                spark(a, j * 0.231, 0.826, 0.219, (j - 1) * 0.513)
        a.thud(0.093, 1.023, 1.027, 146, 36)
        for j in range(6):
            at = j * 0.177 + f.rng.uniform(0, 0.052)
            p = (-1) ** j * 0.539
            a.hiss(at, 1.19, 0.315 / (1 + 0.27 * j), 43, 419, 0.019, 3.341, p)
            a.hiss(at, 0.36, 0.196 / (1 + 0.43 * j), 392, 3279, 0.017, 4.142, -p)
        a.valley(0.448, 1.267)
    elif key == "repair":
        a.valve(0.003, 0.437)
        a.thud(0.028, 0.651, 0.489, 147, 51)
        spark(a, 0.116, 0.391, 0.191, 0.256)
        chirp(a, 0.188, 0.633, 0.241, 256, 856, 0.009, 22, -0.313)
        shards(a, 0.436, 0.247, 0.233, 6)
    elif key.startswith("warning"):
        k = int(key[-1])
        for n in range(3 if k == 1 else 2):
            at = (0.312 if k == 1 else 0.459) * n
            chirp(
                a,
                at,
                0.216 if k == 1 else 0.427,
                0.386,
                511 if k == 1 else 832,
                337 if k == 1 else 1352,
                0.003,
                7 * k,
            )
            a.thud(at, 0.226, 0.233, 224 if k == 1 else 284, 79)
            a.hiss(at, 0.083, 0.083, 1074, 6153)
    else:
        raise ValueError(key)
    a.valley(0.213, 0.815)
    return a.finish()
