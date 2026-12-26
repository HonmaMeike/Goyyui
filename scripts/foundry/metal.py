"""Blender authoring and mesh packing for Last Train. Game coordinates use Y up and +X forward."""

from math import cos, pi, sin, tau

import bmesh
import bpy
from mathutils import Matrix, Vector

# Enamel, gunmetal, silver trim and machined brass.
red, vermilion, ruby, deep = "d34226", "fc6130", "99232a", "591d29"
black, iron, graphite, steel, rim = "0c1521", "172534", "2a3d50", "587488", "98adbb"
brass, honey, bronze, leather = "ffae34", "ffcf68", "af5b29", "60372a"
white, ivory, amber, fire = "fffae3", "ffdb90", "ff982d", "fc3d0e"
cyan, ice, blue, navy = "27eaff", "b6ffff", "1689bb", "16395e"
sides = (-1, 1)
bones = []


def xyz(a):
    return Vector((a[0], -a[2], a[1]))


def base_mat(name, glow=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    p = tree.nodes.get("Principled BSDF")
    color = tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Paint"
    color.location = (-460, 140)
    tree.links.new(color.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Metallic"].default_value = 0.24 if not glow else 0.04
    p.inputs["Roughness"].default_value = 0.36
    if glow:
        tree.links.new(color.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1.5
    return mat


def attach(obj, parent=None, pos=(0, 0, 0)):
    scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent.obj
    obj.location = xyz(pos)
    return obj


class Part:
    def __init__(self, name, parent=None, pos=(0, 0, 0), lamp=False):
        self.v, self.f, self.t = [], [], []
        self.mesh = bpy.data.meshes.new(name + "_mesh")
        self.obj = attach(bpy.data.objects.new(name, self.mesh), parent, pos)
        self.lamp = lamp
        self.parent = parent
        self.anim = None
        self.mesh.materials.append(bright if lamp else enamel)
        bones.append(self)

    def add(self, c, verts, faces):
        n = len(self.v)
        self.v.extend(xyz(v) for v in verts)
        self.f.extend(tuple(n + i for i in face) for face in faces)
        self.t.extend([c] * len(faces))

    def loft(self, c, rings):
        # Connect successive equal-size cross-sections, then cap.
        n = len(rings[0])
        ends = [tuple(range(n - 1, -1, -1)), tuple(range(n * (len(rings) - 1), n * len(rings)))]
        for i in range(len(rings) - 1):
            for j in range(n):
                a = i * n + j
                b = i * n + (j + 1) % n
                ends.append((a, b, b + n, a + n))
        self.add(c, [v for ring in rings for v in ring], ends)

    def box(self, c, p, d, b=0, rz=0, ry=0, rx=0):
        if far:
            b = 0
            if not self.lamp and sorted(d)[1] < 0.115 and max(d) < 1.36:
                return
        x, y, z = (val / 2 for val in d)
        b = min(b, x * 0.85, y * 0.85, z * 0.85)
        rot = Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rx, 3, "X") @ Matrix.Rotation(rz, 3, "Z")

        def M(v):
            return Vector(p) + rot @ Vector(v)

        if not b:
            self.loft(
                c, [[M((x * i, y * j, z * k)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k in sides]
            )
            return
        # Single bevel, all twelve edges. This avoids a modifier per panel.
        verts = []
        corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        fs = []
        for k in sides:
            for i, j in corners:
                verts.extend(
                    [
                        M((i * (x - b), j * (y - b), k * z)),
                        M((i * (x - b), j * y, k * (z - b))),
                        M((i * x, j * (y - b), k * (z - b))),
                    ]
                )
        for off in [0, 12]:
            fs.append(tuple(off + 3 * i for i in range(4)))
            for i in range(4):
                a = off + 3 * i
                b1 = off + 3 * ((i + 1) % 4)
                m = 1 + i % 2
                fs.extend([(a, a + 1, a + 2), (a, b1, b1 + m, a + m)])
                if off == 0:
                    fs.extend([(a + m, b1 + m, b1 + 12 + m, a + 12 + m), (a + 1, a + 2, a + 14, a + 13)])
        self.add(c, verts, fs)

    def pipe(self, c, a, b, r, n=10, r2=None):
        if far:
            if r < 0.102 and not self.lamp:
                return
            n = max(5, round(n * 0.375))
        a, b = Vector(a), Vector(b)
        u = (b - a).normalized()
        t = Vector((0, 1, 0) if abs(u.y) < 0.95 else (0, 0, 1))
        v = u.cross(t).normalized()
        w = u.cross(v)
        self.loft(
            c,
            [
                [p + (v * cos(tau * i / n) + w * sin(tau * i / n)) * rad for i in range(n)]
                for p, rad in [(a, r), (b, r2 if r2 is not None else r)]
            ],
        )

    def x(self, c, x, y, z, r, d, n=14, r2=None):
        self.pipe(c, (x - d / 2, y, z), (x + d / 2, y, z), r, n, r2)

    def y(self, c, x, y, z, r, d, n=14, r2=None):
        self.pipe(c, (x, y - d / 2, z), (x, y + d / 2, z), r, n, r2)

    def z(self, c, x, y, z, r, d, n=14, r2=None):
        self.pipe(c, (x, y, z - d / 2), (x, y, z + d / 2), r, n, r2)

    def plate(self, c, outline, z, d):
        self.loft(c, [[(x, y, z + o * d / 2) for x, y in outline] for o in sides])

    def solid(self):
        self.mesh.from_pydata(self.v, [], self.f)
        self.mesh.update()
        bm = bmesh.new()
        bm.from_mesh(self.mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(self.mesh)
        bm.free()
        self.mesh.update()
        assert not self.mesh.validate(verbose=True), self.obj.name


class Detail:
    lite = False

    def __bool__(self):
        return self.lite


far = Detail()
swatches = []


def reset(reduced):
    global scene, enamel, bright
    far.lite = reduced
    bones.clear()
    swatches.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    enamel = base_mat("Baked enamel • Paint")
    bright = base_mat("Glass • emission", True)


def paint(*colors):
    swatches[:] = colors


def lamp(parent):
    return Part(parent.obj.name + ".Light", parent, lamp=True)


def socket(parent, p=(0, 0, 0), name="Muzzle"):
    obj = attach(bpy.data.objects.new(name, None), parent, p)
    obj.empty_display_size = 0.08
    return obj


def rotor(parent, p=(0, 0, 0), axis="x", rate=1):
    part = Part("Rotor", parent, p)
    part.anim = ["turn", axis, rate]
    return part


def wing(parent, p, ax=0, ay=0, az=0):
    part = Part("Vane", parent, p)
    part.anim = ["open", ax, ay, az]
    return part


# A toroidal bevel with a machined, flat inner wall.
def hoop(b, color, p, r, width, depth, n=16, axis="x"):
    if far:
        n = min(n, 8)

    def point(a, rad, offset):
        x, y, z = p
        u, v = rad * cos(a), rad * sin(a)
        if axis == "y":
            return (x + u, y + offset, z + v)
        if axis == "z":
            return (x + u, y + v, z + offset)
        return (x + offset, y + u, z + v)

    vv = []
    fs = []
    for i in range(n):
        vv.extend(
            point(i * tau / n, rr, w)
            for rr, w in [(r, -depth / 2), (r, depth / 2), (r - width, depth / 2), (r - width, -depth / 2)]
        )
        for j in range(4):
            a, o = i * 4, (i + 1) % n * 4
            fs.append((a + j, a + (j + 1) % 4, o + (j + 1) % 4, o + j))
    b.add(color, vv, fs)


# Chamfered connector, handle, cooling conduit or armour seam.
def rail(b, color, pts, r=0.035, n=7):
    for a, z in zip(pts, pts[1:]):
        b.pipe(color, a, z, r, n)


def ellipsoid(b, c, p, r, w=12, h=6):
    if far:
        w, h = 7, 4
    x, y, z = p
    a, d, e = r
    b.loft(
        c,
        [
            [
                (x + sin(v) * cos(q) * a, y + cos(v) * d, z + sin(v) * sin(q) * e)
                for j in range(w)
                for q in [tau * j / w]
            ]
            for i in range(h + 1)
            for v in [0.061 + i * (pi - 0.122) / h]
        ],
    )


def number(b, n, x, y, z, s, k=0.32):
    """Framed stencil on both sides. Independent of fonts or texture filtering."""
    if far:
        return
    b.box(bronze, (x, y, z), (k * 2.115, k * 1.51, 0.09), 0.025)
    b.box(navy, (x, y, z + s * 0.051), (k * 1.951, k * 1.327, 0.028), 0.012)
    digits = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"]
    for j, digit in enumerate(f"{n:02d}"):
        for i, (u, v) in enumerate(
            [(0, 0.45), (0.253, 0.234), (0.253, -0.234), (0, -0.45), (-0.253, -0.234), (-0.253, 0.234), (0, 0)]
        ):
            if "abcdefg"[i] not in digits[int(digit)]:
                continue
            w, h = (0.514, 0.124) if i in (0, 3, 6) else (0.129, 0.402)
            b.box(ivory, (x + s * (u + (j - 0.5) * 0.801) * k, y + v * k, z + s * 0.071), (w * k, h * k, 0.016))
    for j in sides:
        b.z(honey, x + j * k * 0.88, y, z + s * 0.076, k * 0.053, 0.029, 6)


def lamp_pair(b, lights, p, s, rad=0.19, warm=True):
    x, y, z = p
    b.x(black, x, y, z, rad * 1.39, 0.214, 14)
    b.x(brass if warm else rim, x + 0.117, y, z, rad * 1.18, 0.096, 14)
    lights.x(ivory if warm else ice, x + 0.179, y, z, rad, 0.069, 14)
    b.box(iron, (x, y + rad * 1.426, z), (0.413, 0.068, rad * 3.3), 0.018)
