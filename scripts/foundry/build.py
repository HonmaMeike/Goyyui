"""blender -b --factory-startup --python-exit-code 1 --python scripts/foundry/build.py -- [--studio dir] [--only head-0 ...]"""

import argparse
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
# Blender launches this directly without placing its directory on sys.path.
sys.path.insert(0, str(root))
from bake import bake, pack, studio  # noqa: E402
from metal import reset  # noqa: E402

cars = "guard cargo forge frost volt sky silo carrier aegis medic reactor biolab radar hauler maglev sprayer arcCar zenith".split()
guns = "burst frost rocket arc rail flak ember laser void orbit swarm barrage plasma saw acid gauss".split()
hunters = "raider bastion hive ghost apocalypse ark".split()
relics = "chain core phoenix void clock hunt".split()
giants = "strider drake maw weaver citadel arbiter".split()
prey = "battery ammo repair command cargo hangar frost railgun shield drone bug".split()


def make(key):
    kind, name = key.split("-")
    if key == "head-0":
        from spark import spark

        return spark()
    if kind == "giant":
        from leviathan import forge

        forge(name)
    elif kind == "relic":
        from relics import assemble

        assemble(name)
    elif kind == "head":
        from cabs import engine

        engine(int(name))
    elif kind == "car":
        from cars import carriage

        carriage(name, cars.index(name))
    elif kind == "gun":
        from guns import turret

        turret(name)
    else:
        from rival import enemy

        enemy(name, name in hunters)


parser = argparse.ArgumentParser()
parser.add_argument("--only", nargs="+", default=[])
parser.add_argument("--studio", type=Path)
parser.add_argument("--relics", action="store_true")
parser.add_argument("--samples", default=22, type=int)
parser.add_argument("--out", type=Path, default=root.parents[1] / "assets" / "foundry")
parser.add_argument("--detail", choices=["near", "far", "both"], default="both")
opt = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
opt.out.mkdir(parents=True, exist_ok=True)
catalog = [
    prefix + "-" + str(i)
    for prefix, keys in [("head", range(8)), ("car", cars), ("gun", guns), ("enemy", hunters + prey), ("giant", giants)]
    for i in keys
]
if opt.relics:
    catalog = ["relic-" + i for i in relics]
for key in opt.only or catalog:
    if key not in catalog:
        raise ValueError(key)
    for detail in ["near", "far"]:
        if opt.detail not in ("both", detail):
            continue
        reset(detail == "far")
        make(key)
        bake(opt.samples)
        pack(opt.out / (key + "." + detail + ".gz"))
        if opt.studio and detail == "near":
            studio(opt.studio, key)
