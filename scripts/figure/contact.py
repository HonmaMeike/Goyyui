"""Compute contact shadows for a fitted portrait in Blender's local BVH.

AO on a shared hair sculpt doesn't know which accessories it will carry.
Apply the extra occlusion only to touching surfaces of the same rigid head.
The camera, key light, gaze and hands are deliberately absent from this bake.
"""
import struct
import sys
from pathlib import Path
from math import pi, cos, sin, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree

source = Path(sys.argv[sys.argv.index("--") + 1])
buf = memoryview(source.read_bytes())
count, triangles = struct.unpack_from("<II",buf)
p0 = 8
p1 = p0 + 12 * count
p2 = p1 + count * 3
p3 = p2 + 2 * count
positions = [Vector(p) for p in struct.iter_unpack("<fff",buf[p0:p1])]
normals = [Vector(n).normalized() for n in struct.iter_unpack("<bbb",buf[p1:p2])]
trips = list(struct.iter_unpack("<III",buf[p3:]))
assert len(trips) == triangles
bvh = BVHTree.FromPolygons(positions,trips,all_triangles=True)
quality = 74
rays = [
    Vector((cos(i * 2.39996323) * sqrt(1 - z*z), sin(i * 2.39996323) * sqrt(1 - z*z), z))
    for i in range(quality) for z in [2 * (i + .5) / quality - 1]
]
near = [set() for _ in range(count)]
for a,b,c in trips:
    near[a].update((b,c))
    near[b].update((c,a))
    near[c].update((a,b))

values=[]
for j,(p,n) in enumerate(zip(positions,normals)):
    if not near[j]:
        values.append(0.)
        continue
    total=0.
    weight=0.
    origin=p+n*.00196
    for ray in rays:
        part=n.dot(ray)
        if part<.045:
            continue
        total+=part
        d=bvh.ray_cast(origin,ray,.255)[3]
        if d is not None:
            weight+=part*(1-d/.255)**2
    ao=max(.12,1-.96*weight/max(.1,total))
    prev=buf[p2+j*2+1]/255.
    values.append(max(0,prev-ao))

out=bytearray(count)
for i,mask in enumerate(values):
    neighbours=[values[j] for j in near[i] if abs(values[j]-mask)<.28]
    value=.44*mask+.56*sum(neighbours)/len(neighbours) if neighbours else mask
    threshold=.011 if buf[p2+i*2]==9 else .055
    if value>threshold:
        out[i]=round(value*63)
source.write_bytes(out)
