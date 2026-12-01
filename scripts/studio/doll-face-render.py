"""
人形の顔のアップを撮る（表情のモーフ・目と舌の骨を動かして、正面と斜め）。比較シート用。

  blender -b --python scripts/studio/doll-face-render.py -- <doll.blend> <out-dir> <states.json> [front|both]

states.json = [{"name": "winkL", "keys": {"eyeWinkL": 1}, "eye": [横, 縦], "tongue": {"out", "length", "pitch", "yaw"}}, ...]
- eye は両目の向き（-1〜1。横 + = 人形の左、縦 + = 上）。tongue は three.js（studio-doll.client.ts の setFaceRig）と同じ動かし方
- 頂点色があれば頂点色で、無ければ材質の色で描く
"""

import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1 :]
bpy.ops.wm.open_mainfile(filepath=args[0])
OUT = Path(args[1])
OUT.mkdir(parents=True, exist_ok=True)
STATES = json.loads(Path(args[2]).read_text())
VIEWS = ["front", "side"] if (len(args) < 4 or args[3] == "both") else [args[3]]

body = bpy.data.objects["StudioDoll"]
arm = bpy.data.objects["StudioDollArmature"]
keys = body.data.shape_keys.key_blocks
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = os.environ.get("FACE_LIGHT","STUDIO")
sc.display.shading.color_type = "VERTEX" if len(body.data.color_attributes) else "MATERIAL"
sc.display.shading.show_cavity = False
sc.display.shading.show_specular_highlight = True
sc.render.resolution_x = 520
sc.render.resolution_y = 520
sc.render.film_transparent = False
sc.display.shading.background_type = "VIEWPORT"
sc.display.shading.background_color = (0.16, 0.16, 0.19)

bones = arm.data.bones
head_z = bones["head"].head_local.z
top_z = bones["headTop"].head_local.z if "headTop" in bones else head_z + 0.2
cz = head_z + (top_z - head_z) * 0.25
cx = 0.0
cam_data = bpy.data.cameras.new("FaceCam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = (top_z - head_z) * 0.7
if os.environ.get("FACE_CAM"):  # "x,z,幅" で寄る（確認用）
    cx, cz, cam_data.ortho_scale = map(float, os.environ["FACE_CAM"].split(","))
cam = bpy.data.objects.new("FaceCam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam


def set_view(view):
    ang = 0.0 if view == "front" else math.radians(35)
    d = 0.6
    cam.location = (cx + math.sin(ang) * d, -math.cos(ang) * d, cz)
    cam.rotation_euler = (math.radians(90), 0, ang)


def reset():
    for kb in keys[1:]:
        kb.value = 0.0
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()


def set_deform(name, D):
    """骨の変形（アーマチュアの座標の 4x4、休みの形 → 動いた形）"""
    pb = arm.pose.bones.get(name)
    if pb is None:
        return
    pb.matrix = D @ pb.bone.matrix_local
    bpy.context.view_layer.update()


def rot(axis, deg):
    return Matrix.Rotation(math.radians(deg), 4, axis)


def about(point, M):
    p = Vector(point)
    return Matrix.Translation(p) @ M @ Matrix.Translation(-p)


def pose_face(state):
    eye = state.get("eye")
    if eye:
        for name in ("leftEye", "rightEye"):
            if name in bones:
                c = bones[name].head_local
                # three.js: yaw（上の軸）→ pitch（横の軸）。Blender の上は Z
                set_deform(name, about(c, rot("Z", 25 * eye[0]) @ rot("X", -18 * eye[1])))
    tg = state.get("tongue")
    if tg and "tongue1" in bones:
        o, ln, p, y = tg.get("out", 0), tg.get("length", 0), tg.get("pitch", 0), tg.get("yaw", 0)
        h1, h2, h3 = (bones[n].head_local for n in ("tongue1", "tongue2", "tongue3"))
        tip = bones["tongue3"].tail_local
        length = (tip - h1).length
        fwd = Vector((0, -1, 0))
        # tongue1: 前へ出して少し下へ。tongue2: 伸ばす・曲げる・横。tongue3: 先を曲げる
        D1 = Matrix.Translation(fwd * length * 0.85 * o) @ about(h1, rot("X", 10 * o))
        D2_local = about(h2, rot("Z", 22 * y) @ rot("X", 30 * o - 32 * p) @ Matrix.Diagonal((1, 1 + 0.55 * ln, 1, 1)))
        D3_local = about(h3, rot("Z", 18 * y) @ rot("X", 22 * o - 26 * p))
        set_deform("tongue1", D1)
        set_deform("tongue2", D1 @ D2_local)
        set_deform("tongue3", D1 @ D2_local @ D3_local)


for st in STATES:
    reset()
    for k, v in st.get("keys", {}).items():
        if k in keys:
            keys[k].value = v
        else:
            print("MISSING key", k)
    pose_face(st)
    for view in VIEWS:
        set_view(view)
        sc.render.filepath = str(OUT / f"{st['name']}-{view}.png")
        bpy.ops.render.render(write_still=True)
print("DONE", len(STATES))
