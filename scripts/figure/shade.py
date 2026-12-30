"""Bake short-range occlusion on the assembled joints, before compression.

Run by package.mjs inside Blender. The BVH and neutral-pose ray tests never
run on a player's device. No textures are generated in this step.
"""
import sys
import json
import struct
from pathlib import Path
from math import cos, sin, sqrt
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

path, count = sys.argv[sys.argv.index("--") + 1:]
samples = int(count)
source = Path(path)
data = bytearray(source.read_bytes())
cursor = 4 + struct.unpack_from("<I", data)[0]
manifest = json.loads(data[4:cursor])
world, positions, normals, polygons, offsets = [], [], [], [], []
# Bake only static neighbours together, or a raised elbow would keep the
# outline of a watch cuff and a bent knee would have a dark cap.
passages = {}
triangles = {}
surface = []

for node, parent, transform, n, m in manifest["nodes"]:
    frame = Matrix([transform[i:i+4] for i in range(0, 16, 4)]).transposed()
    if parent >= 0:
        frame = world[parent] @ frame
    world.append(frame)
    orient = frame.to_3x3().inverted().transposed()
    region = node if node.startswith(("elbow","fore","thigh","knee","sleeve","boot","cuff","arm","hand","grip","bell","drop","cape","braid","satchel","blade","wing","trainTail","talon","mallet","petHead","rabbit","ball","projection","prism","planet","lift","signal","wheel","flyer","rotor")) else "bodice"
    passages.setdefault(region, []).extend(range(len(positions),len(positions)+n))
    section=triangles.setdefault(region,[])
    base = len(positions)
    surface.extend(data[cursor+12*n:cursor+13*n])
    for i in range(n):
        p = Vector(struct.unpack_from("<hhh", data, cursor + i * 6))
        positions.append(frame @ (p / 8192))
        normal = Vector(struct.unpack_from("bbb", data, cursor + n * 6 + i * 3))
        normals.append((orient @ normal).normalized())
        offsets.append(cursor + n * 13 + i)
    cursor += n * 14
    for i in range(0, m, 3):
        a, b, c = struct.unpack_from("<HHH", data, cursor + i * 2)
        polygons.append((a + base, b + base, c + base))
        section.append(polygons[-1])
    cursor += m * 2

assert cursor == len(data)
trees = [None]*len(positions)
for key, region in passages.items():
    if not region: continue
    lookup={k:i for i,k in enumerate(region)}
    tree = BVHTree.FromPolygons([positions[i] for i in region], [(lookup[a],lookup[b],lookup[c]) for a,b,c in triangles[key]], all_triangles=True)
    for i in region:
        trees[i]=tree
directions = [
    Vector((cos(i * 2.39996323) * sqrt(1 - z*z), sin(i * 2.39996323) * sqrt(1 - z*z), z))
    for i in range(samples) for z in [2 * (i + .5) / samples - 1]
]
weights = []
for p, n, tree in zip(positions, normals,trees):
    origin = p + n * .0018
    total = 0.
    weight = 0.
    for ray in directions:
        contribution = n.dot(ray)
        if contribution <= .045:
            continue
        total += contribution
        dist = tree.ray_cast(origin, ray, .29)[3]
        if dist is not None:
            weight += contribution * (1 - dist/.29)**2
    weights.append(max(.12, 1 - .96 * weight / max(.1, total)))

# Preserve real crevices and remove the last few noisy sample boundaries.
adjacent = [set() for _ in positions]
for a,b,c in polygons:
    adjacent[a].update((b,c))
    adjacent[b].update((c,a))
    adjacent[c].update((a,b))
for i, addr in enumerate(offsets):
    near = [weights[k] for k in adjacent[i] if abs(weights[k] - weights[i]) < .28]
    value = .5 * (weights[i] + sum(near) / len(near)) if near else weights[i]
    data[addr] = round(value * 255)
source.write_bytes(data)
