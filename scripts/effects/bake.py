"""Create gapless, individually loadable effects banks and optional WAVs.
python3 scripts/effects/bake.py --wav /tmp/LastTrain
"""

import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import sound as f
from armoury import signature, threat, turret
from field import combat, interface
from colossus import pack_storm
from scipy.io import wavfile

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument("--wav", type=Path)
parser.add_argument("--out", type=Path, default=root / "assets" / "effects")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
if args.wav:
    args.wav.mkdir(parents=True, exist_ok=True)
index = {}
raw = f.audition()


def pack(name, takes):
    # A tiny fixed calibration pulse in the leading guard measures decoder
    # delay. No part of that pulse is ever scheduled to the audio output.
    SR = f.SR
    lead = np.zeros((round(SR * 0.121), 2))
    lead[round(SR * 0.035)] = 0.614
    guard = np.zeros((round(SR * 0.087), 2))
    cursor = len(lead)
    stream = [lead]
    for key, x in takes.items():
        assert key not in index and x.shape[1] == 2, key
        assert np.all(np.isfinite(x)) and np.max(abs(x)) > 0.02, key
        data = f.match(x)
        level = float(20 * np.log10(f.level(data)))
        peak = float(np.max(abs(data)))
        assert -23.41 < level < -16 and peak <= 0.85, (key, level, peak)
        index[key] = [name, cursor, len(data)]
        cursor += len(data) + len(guard)
        stream.extend([data, guard])
        if args.wav:
            wavfile.write(args.wav / (key + ".wav"), SR, (data * 32767).astype("<i2"))
    dst = args.out / (name + ".mp3")
    # Match the samples either side of each looping cut to reduce ringing in
    # the transform windows. The guards themselves are not part of the loop.
    pcm = np.vstack(stream)
    if name == "motion":
        n = round(SR * 0.036)
        for key in ("rail", "air"):
            _, i, size = index[key]
            pcm[i - n : i] = pcm[i + size - n : i + size] * np.linspace(0, 1, n)[:, None]
            pcm[i + size : i + size + n] = pcm[i : i + n] * np.linspace(1, 0, n)[:, None]
    with tempfile.TemporaryDirectory() as d:
        source = Path(d) / "raw.wav"
        wavfile.write(source, SR, (pcm * 32767).astype("<i2"))
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-y",
                "-i",
                str(source),
                "-map_metadata",
                "-1",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "192k",
                "-ar",
                str(SR),
                "-fflags",
                "+bitexact",
                str(dst),
            ],
            check=True,
        )
    print(name, len(takes), round(cursor / SR, 2), "seconds", dst.stat().st_size, "bytes", flush=True)


controls = "lamp0 lamp1 lamp2 tap ding select cog miss lock signal inRange latched slip winch draw fit reforge scrap".split()
pack("console", {**{n: interface(n) for n in controls}, "tick": raw["tick"], "reload": raw["reload"]})
pack("motion", {k: raw[k] for k in ["horn", "rail", "air", "boost", "brake"]})
pack("prizes", {k: interface(k) for k in ["arrive", "rare", "level", "win", "lose"]})
pack(
    "armour",
    {
        **{n: raw[n] for n in ["destroy", "hurt", "impact0", "impact1", "impact2"]},
        **{n: combat(n) for n in ["boom", "absorb", "guard", "pulse", "repair"]},
    },
)
pack(
    "danger",
    {
        "warning0": raw["warning"],
        "warning1": combat("warning1"),
        "warning2": combat("warning2"),
        **{"counter" + str(i): threat(i) for i in range(3)},
        "thunder": combat("thunder"),
        "storm": combat("storm"),
    },
)
names = "burst frost rocket arc rail flak ember laser void orbit swarm barrage plasma saw acid gauss".split()
pack("turrets", {"gun-" + k: turret(k) for k in names})
types = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            "import{types}from './src/arena/catalog.js'; console.log(JSON.stringify(types.map(t=>t.wind)))",
        ],
        cwd=root,
    )
)
for pair in range(4):
    bank = {}
    for k in range(2 * pair, 2 * pair + 2):
        for phase in ("wind", "launch", "impact"):
            x = signature(k, phase, types[k]) if k else raw[phase if phase != "impact" else "impact0"]
            if k or phase != "impact":
                bank[phase + str(k) if phase != "impact" else "strike" + str(k)] = x
    pack("main" + str(pair), bank)
pack_storm(pack)
print(len(index), "effects")
(args.out / "cues.json").write_text(json.dumps({"rate": f.SR, "timings": index}, separators=(",", ":")) + "\n")
