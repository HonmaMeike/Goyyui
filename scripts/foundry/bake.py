"""Bake vertex occlusion and export the game meshes. Executed in build.py's Blender context."""

import gzip
import json
import struct
from math import cos, pi, sin, sqrt, tau

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from metal import attach, bones, far, swatches, xyz


def bake(samples):
    for a in bones:
        a.solid()
    bpy.context.view_layer.update()

    # Sample occlusion directly on the assembled meshes. Store it in the vertex
    # finish, including bevels, so mobile browsers need neither textures nor SSAO.
    verts, polys = [], []
    for part in bones:
        if part.lamp:
            continue
        offset = len(verts)
        verts.extend(part.obj.matrix_world @ v.co for v in part.mesh.vertices)
        polys.extend(tuple(offset + i for i in p.vertices) for p in part.mesh.polygons)
    tree = BVHTree.FromPolygons(verts, polys)
    count = 7 if far else samples
    rays = [
        Vector((cos(i * 2.39996) * sqrt(1 - z * z), sin(i * 2.39996) * sqrt(1 - z * z), z))
        for i in range(count)
        for z in [(i + 0.5) * 2 / count - 1]
    ]

    def lin(x):
        v = x / 255.0
        return v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    palette = {}
    tri = 0
    for part in bones:
        mesh = part.mesh
        if not len(mesh.vertices):
            continue
        mesh.calc_loop_triangles()
        tri += len(mesh.loop_triangles)
        col = mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
        mesh.color_attributes.active_color = col
        mat = part.obj.matrix_world
        rot = mat.to_3x3()
        for k, face in enumerate(mesh.polygons):
            name = part.t[k]
            if name not in palette:
                palette[name] = tuple(lin(c) for c in bytes.fromhex(name))
            rgb = palette[name]
            normal = rot @ face.normal
            center = mat @ face.center
            for i in face.loop_indices:
                strength = 1
                if not part.lamp:
                    pos = mat @ mesh.vertices[mesh.loops[i].vertex_index].co
                    origin = pos.lerp(center, 0.108) + normal * 0.014
                    shadow = weight = 0.0
                    for ray in rays:
                        d = ray.dot(normal)
                        if d < 0.13:
                            continue
                        dist = tree.ray_cast(origin, ray, 0.854)[3]
                        if dist is not None:
                            shadow += d * (1 - dist / 0.854)
                        weight += d
                    strength = (1 - 0.73 * shadow / weight) * (0.925 + 0.075 * normal.z)
                col.data[i].color = (*(x * strength for x in rgb), 1)
        mesh.update()


def axis_game(p):
    return (p[0], p[2], -p[1])


def motion(part):
    if part.anim:
        return part.anim
    name = part.obj.name
    if name.startswith(("Truck", "Driver")):
        return ["roll", 0.381 if name.startswith("Truck") else 0.528]
    if name in ("LinkL", "LinkR", "RodL", "RodR"):
        return ["rod" if name.startswith("Rod") else "link", -1 if name[-1] == "L" else 1]
    if name == "Rotor":
        return ["turn", "x", 0.46]
    if name in ("RailTop", "RailBase"):
        return ["open", 0, 0, 0.078 if name == "RailTop" else -0.078]


def pack(target):
    """One compressed block per asset/detail. Emissive faces join the same
    draw call as their housing. Keep physical sockets even for the far mesh."""
    targets = {}
    links = {}
    for part in bones:
        obj = part.obj
        if part.parent and (part.lamp or (far and motion(part))):
            key = links[part.parent.obj]
        else:
            targets[obj] = [part, [], {}]
            key = obj
        links[obj] = key
        targets[key][1].append(part)
    for o in bpy.context.scene.objects:
        if o.type == "EMPTY" and o.parent:
            targets[o] = [None, [], {}]
    order = list(targets)
    meta = {"v": 1, "paint": swatches, "nodes": []}
    blocks = []
    total = 0
    for obj, (owner, parts, seen) in targets.items():
        par = links.get(obj.parent)
        transform = obj.matrix_world if not par else par.matrix_world.inverted() @ obj.matrix_world
        pos = [round(v, 5) for v in axis_game(transform.translation)]
        coords, normals, color, idx = [bytearray() for _ in range(4)]
        for part in parts:
            mesh = part.mesh
            if not len(mesh.vertices):
                continue
            src = mesh.color_attributes["Paint"]
            into = obj.matrix_world.inverted() @ part.obj.matrix_world
            normal = into.to_3x3()
            for face in mesh.loop_triangles:
                paint_id = part.t[face.polygon_index]
                # 0 enamel, 1 emission, 2/3 faction paints, 4 faction lighting.
                mode = (2 + swatches.index(paint_id)) if paint_id in swatches else int(part.lamp)
                if part.lamp and mode < 4:
                    mode = 1
                lit = tuple(round(c * 127) for c in axis_game(normal @ face.normal))
                for li in face.loops:
                    v = mesh.vertices[mesh.loops[li].vertex_index]
                    p = tuple(round(u * 4096) for u in axis_game(into @ v.co))
                    rgb = tuple(round(x * 255) for x in src.data[li].color_srgb[:3])
                    key = (p, lit, rgb, mode)
                    k = seen.get(key)
                    if k is None:
                        k = len(seen)
                        assert k < 65536 and all(-32767 <= u <= 32767 for u in p), (obj.name, k, p)
                        seen[key] = k
                        coords.extend(struct.pack("<hhh", *p))
                        normals.extend(struct.pack("bbb", *lit))
                        color.extend(bytes((*rgb, mode)))
                    idx.extend(struct.pack("<H", k))
        blocks.extend([coords, normals, color, idx])
        total += len(idx) // 6
        meta["nodes"].append(
            [
                obj.name,
                order.index(par) if par else -1,
                *pos,
                len(seen),
                len(idx) // 2,
                motion(owner) if owner else None,
            ]
        )
    desc = json.dumps(meta, separators=(",", ":")).encode()
    data = struct.pack("<I", len(desc)) + desc + b"".join(blocks)
    coded = gzip.compress(data, compresslevel=9, mtime=0)
    target.write_bytes(coded)
    print("Baked", target.name, len(order), "nodes", total, "triangles", len(coded), "bytes", flush=True)


def frame_model(scene, cam):
    """Fit the swept silhouette, including aerials and launch doors, inside the gate."""
    import numpy as np

    parts = {}
    for part in bones:
        verts = part.mesh.vertices
        if not len(verts):
            continue
        v = np.empty(3 * len(verts), dtype=np.float32)
        verts.foreach_get("co", v)
        parts[part.obj] = np.column_stack((v.reshape(-1, 3), np.ones(len(verts)))).T
    lo = np.full(2, np.inf)
    hi = -lo
    w, h = scene.render.resolution_x, scene.render.resolution_y
    scene.frame_set(1)
    proj = cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=w, y=h) @ cam.matrix_world.inverted()
    for frame in range(1, 121, 5):
        scene.frame_set(frame)
        for ob, verts in parts.items():
            clip = np.asarray(proj @ ob.matrix_world) @ verts
            xy = clip[:2] / clip[3] * 0.5
            lo = np.minimum(lo, xy.min(axis=1))
            hi = np.maximum(hi, xy.max(axis=1))
    zoom = 0.806 / max(hi - lo)
    cam.data.lens *= zoom
    cx, cy = (lo + hi) * 0.5 * zoom
    cam.data.shift_x = cx
    cam.data.shift_y = cy * h / w
    scene.frame_set(1)


def giant_motion(scene, key):
    """Convert the game's Y-up local transforms to Blender Z-up keys."""
    from pathlib import Path
    import subprocess
    from mathutils import Quaternion

    poses = Path(__file__).with_name("motion.mjs")
    objects = {p.obj.name: p.obj for p in bones}
    rest = {name: (o.location.x, o.location.z, -o.location.y) for name, o in objects.items()}
    raw = subprocess.check_output(["node", str(poses), key], input=json.dumps(rest).encode())
    tracks = json.loads(raw)
    for name, frames in tracks.items():
        ob = objects[name]
        ob.rotation_mode = "QUATERNION"
        last = None
        for frame, (x, y, z, a, b, c, d, scale) in enumerate(frames, 1):
            q = Quaternion((d, a, -c, b))
            if last is not None and last.dot(q) < 0:
                q.negate()
            last = q
            ob.rotation_quaternion = q
            ob.location = xyz((x, y, z))
            ob.scale = (scale,) * 3
            for channel in ("rotation_quaternion", "location", "scale"):
                ob.keyframe_insert(channel, frame=frame)
    for name, frame in (("Wind up", 7), ("Recoil", 37), ("Second attack", 67), ("Second impact", 97)):
        scene.timeline_markers.new(name, frame=frame)


def studio(dst, key):
    """Optional GLB and editable master with lit workbench preview and native motion."""
    dst.mkdir(parents=True, exist_ok=True)
    bpy.context.view_layer.objects.active = bones[0].obj
    bpy.ops.export_scene.gltf(
        filepath=str(dst / (key + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_texcoords=False,
        export_materials="NONE",
        export_active_vertex_color_when_no_material=True,
        export_copyright="HonmaMeike Studio",
        export_extras=False,
        check_existing=False,
    )
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_end = 120
    world = bpy.data.worlds.new("Evening")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs["Color"].default_value = (0.102, 0.157, 0.241, 1.0)
    world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 0.84
    scene.world = world
    head = key.startswith("head-")
    gun = key.startswith("gun-")
    cam = attach(bpy.data.objects.new("Cab portrait", bpy.data.cameras.new("Lens")), pos=(11.63, 5.87, 12.94))
    aim = (0.34, 0.88, 0) if gun else (0.29, 2.24 if head else 1.61, 0)
    cam.location = (cam.location - xyz(aim)) * (0.479 if gun else 1 if head else 0.825) + xyz(aim)
    if key.startswith("relic-"):
        aim = (0, 0, 0)
        cam.location = xyz((-3.12, 2.05, 6.63))
    if key.startswith("giant-"):
        aim = (0, 0, 0)
        cam.location = xyz((8.3, 6.7, 20))
        giant_motion(scene, key)
    cam.rotation_euler = (xyz(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 55
    scene.camera = cam
    for name, p, rgb, power in [
        ("Key", (6, 8, 6), (1.0, 0.8, 0.52), 1860),
        ("Sky", (-4, 5, 5), (0.53, 0.69, 1.0), 1290),
        ("Sun", (-4, 7, -6), (1.0, 0.526, 0.251), 2610),
    ]:
        o = attach(bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA")), pos=p)
        o.data.energy = power
        o.data.color = rgb
        o.data.size = 6
        o.rotation_euler = (xyz(aim) - o.location).to_track_quat("-Z", "Y").to_euler()
    for part in bones:
        act = motion(part)
        if not act:
            continue
        ob = part.obj
        for i in range(121):
            a = i * tau * 3 / 120
            pressure = max(0, sin((i % 60 - 10) * pi / 32)) if 10 < i % 60 < 42 else 0
            if act[0] == "roll":
                ob.rotation_euler.y = a * 0.528 / act[1]
            elif act[0] in ("link", "rod"):
                import math

                pin = act[1] * 0.237
                ob.location.x = -0.14 + pin * sin(a)
                ob.location.z = 0.642 + pin * cos(a)
                ob.keyframe_insert("location", frame=i + 1)
                if act[0] == "rod":
                    ob.rotation_euler.y = math.asin(pin * cos(a) / 1.82)
            elif act[0] == "rock":
                ax = {"x": 0, "y": 2, "z": 1}[act[1]]
                ob.rotation_euler[ax] = (1 if ax != 1 else -1) * act[2] * sin(act[3] * i / 30)
            elif act[0] == "turn":
                ax = {"x": 0, "y": 2, "z": 1}[act[1]]
                ob.rotation_euler[ax] = (1 if ax != 1 else -1) * act[2] * i / 30
            elif act[0] == "open":
                ob.rotation_euler = xyz([v * pressure for v in act[1:]])
            else:
                continue
            ob.keyframe_insert("rotation_euler", frame=i + 1)
    for o in scene.objects:
        if o.name == "Slide":
            for frame in [1, 61]:
                for i, x in ((0, 0), (33, 0), (36, -0.31), (47, 0)):
                    o.location.x = x
                    o.keyframe_insert("location", index=0, frame=frame + i)
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.shading.color_type = "VERTEX"
            area.spaces.active.shading.show_cavity = True
            area.spaces.active.region_3d.view_perspective = "CAMERA"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 960
    scene.render.resolution_percentage = 100
    frame_model(scene, cam)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dst / (key + ".blend")), compress=True)
