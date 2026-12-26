"""In Blender, reopen exported workbench scenes and check the entire animation.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    --python tests/studio.py -- dist/workshop/Studio
"""

import sys
from pathlib import Path

import bpy
import numpy as np


def check_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    camera = scene.camera
    render = scene.render
    assert camera and render.fps == 30 and (scene.frame_start, scene.frame_end) == (1, 120), path
    assert sum(ob.type == "LIGHT" for ob in scene.objects) >= 3, path
    scene.frame_set(1)
    vertices = {}
    origin = {}
    for ob in scene.objects:
        # Some empty joints carry children and have no geometry of their own.
        if ob.type != "MESH" or not len(ob.data.vertices):
            continue
        mesh = ob.data
        coords = np.empty((len(mesh.vertices), 3), dtype=np.float32)
        mesh.vertices.foreach_get("co", coords.ravel())
        assert np.isfinite(coords).all() and mesh.color_attributes.active_color, (path, ob.name)
        vertices[ob] = np.column_stack((coords, np.ones(len(coords)))).T
        origin[ob] = np.asarray(ob.matrix_world).copy()
    assert vertices, path

    slide = scene.objects.get("Slide")
    if path.stem.startswith(("head-", "gun-")):
        assert slide, path
    recoil = []
    moving = False
    margin = 1.0
    for frame in range(scene.frame_start, scene.frame_end + 1):
        scene.frame_set(frame)
        if slide:
            recoil.append(slide.location.x)
        projection = (
            camera.calc_matrix_camera(
                bpy.context.evaluated_depsgraph_get(), x=render.resolution_x, y=render.resolution_y
            )
            @ camera.matrix_world.inverted()
        )
        for ob, points in vertices.items():
            if not moving and np.max(np.abs(np.asarray(ob.matrix_world) - origin[ob])) > 0.001:
                moving = True
            clip = np.asarray(projection @ ob.matrix_world) @ points
            assert clip[3].min() > 0, (path, ob.name, frame)
            # Normalized device coordinates cover [-1, 1] on both axes.
            gap = (1 - np.max(np.abs(clip[:2] / clip[3]))) * 0.5
            assert gap >= 0.04, (path, ob.name, frame, gap)
            margin = min(margin, gap)
    assert moving, path
    if slide:
        assert max(recoil) - min(recoil) > 0.25, path
        assert recoil[0] - recoil[36] > 0.25 and abs(recoil[0] - recoil[-1]) < 0.001, path
    return margin, bool(slide)


def main():
    studio = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    catalog = Path(__file__).resolve().parents[1] / "assets" / "foundry"
    keys = {path.name.removesuffix(".near.gz") for path in catalog.glob("*.near.gz")}
    assert keys and studio.is_dir(), studio
    # The six component cards are baked from models outside the playable
    # catalogue. A full workshop contains all six editable scenes.
    if "--relics" in sys.argv or any(studio.glob("relic-*.blend")):
        keys.update(f"relic-{name}" for name in ("chain", "core", "phoenix", "void", "clock", "hunt"))
    for key in keys:
        assert (studio / (key + ".blend")).is_file(), key
    results = [check_scene(studio / (key + ".blend")) for key in sorted(keys)]
    smallest = min(gap for gap, _ in results)
    print(
        f"PASS {len(results)} scenes over 120 frames, {sum(has_recoil for _, has_recoil in results)} "
        f"recoil animations, minimum camera margin {smallest:.1%}"
    )


if __name__ == "__main__":
    main()
