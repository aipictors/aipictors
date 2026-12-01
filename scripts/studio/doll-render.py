"""
デッサン人形の見た目の確認の画像（Blender）。

  blender -b <dir>/studio-doll.blend --python scripts/studio/doll-render.py -- <out.png> [pose] [morph=値 ...]

pose: tpose（そのまま）/ test（腕を下ろす・ひじとひざを曲げる・ピースと握りこぶし）
画面は 正面・斜め・横 の 3 つを横に並べる。
"""

import math
import sys

import bpy
from mathutils import Euler, Quaternion, Vector

args = sys.argv[sys.argv.index("--") + 1 :]
out = args[0]
pose = args[1] if len(args) > 1 else "tpose"
morphs = dict(a.split("=") for a in args[2:] if "=" in a)

scene = bpy.context.scene
doll = bpy.data.objects["StudioDoll"]
arm = bpy.data.objects["StudioDollArmature"]
for key in doll.data.shape_keys.key_blocks[1:]:
    key.value = float(morphs.get(key.name, 0))


def rot(name, axis, degrees):
    """three.js の世界の軸で回す（Blender の骨のローカルに直す）"""
    pb = arm.pose.bones[name]
    # three (x, y, z) → Blender (x, -z, y)
    ax = Vector((axis[0], -axis[2], axis[1]))
    rest = pb.bone.matrix_local.to_quaternion()
    local_axis = rest.inverted() @ ax
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = Quaternion(local_axis, math.radians(degrees)) @ pb.rotation_quaternion


if pose == "test":
    rot("leftUpperArm", (0, 0, 1), -70)
    rot("rightUpperArm", (0, 0, 1), 40)
    rot("rightUpperArm", (1, 0, 0), -60)
    rot("rightLowerArm", (0, 1, 0), 80)
    rot("leftLowerArm", (0, 1, 0), -30)
    rot("leftUpperLeg", (1, 0, 0), -50)
    rot("leftLowerLeg", (1, 0, 0), 70)
    rot("head", (0, 1, 0), 20)
    # 右手はピース（親指・薬指・小指を曲げる）、左手は握る
    for side, curls in (("right", dict(Thumb=60, Index=0, Middle=0, Ring=85, Little=85)), ("left", dict(Thumb=50, Index=85, Middle=85, Ring=85, Little=85))):
        s = 1 if side == "left" else -1
        for finger, angle in curls.items():
            parts = ["Metacarpal", "Proximal", "Distal"] if finger == "Thumb" else ["Proximal", "Intermediate", "Distal"]
            for part in parts:
                name = f"{side}{finger}{part}"
                head = arm.pose.bones[name].bone.head_local
                tail = arm.pose.bones[name].bone.tail_local
                d = (tail - head).normalized()
                d3 = Vector((d.x, d.z, -d.y))
                palm = Vector((0, -1, 0))
                axis = d3.cross(palm).normalized()
                rot(name, axis, angle * (0.6 if part == "Metacarpal" else 1))
    rot("rightIndexProximal", (0, 1, 0), 8)
    rot("rightMiddleProximal", (0, 1, 0), -8)

# ---- 光・カメラ ----
scene.render.engine = "BLENDER_WORKBENCH"
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "MATERIAL"
scene.display.shading.show_cavity = False
scene.display.shading.cavity_type = "WORLD"
scene.render.resolution_x = 600
scene.render.resolution_y = 900
scene.render.film_transparent = False
scene.world = scene.world or bpy.data.worlds.new("w")

cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 1.9
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

import os
import tempfile

views = [("front", 0), ("three", 35), ("side", 90)]
if "hands" in args:
    cam_data.ortho_scale = 0.3
    views = [("hand-top", None), ("hand-front", 0), ("hand-side", 90)]
paths = []
for label, az in views:
    if az is None:
        # 手を上から（右手）
        cam.location = (-0.78, 0, 3)
        cam.rotation_euler = Euler((0, 0, 0), "XYZ")
    elif "hands" in args:
        a = math.radians(az)
        cam.location = (-0.78 + 3 * math.sin(a) * 0, -3, 1.25) if az == 0 else (-3, 0, 1.25)
        cam.rotation_euler = Euler((math.radians(90), 0, 0 if az == 0 else math.radians(-90)), "XYZ")
    else:
        a = math.radians(az)
        # 人物は -Y を向く。カメラは前から
        cam.location = (4 * math.sin(a), -4 * math.cos(a), 0.85)
        cam.rotation_euler = Euler((math.radians(90), 0, a), "XYZ")
    path = os.path.join(tempfile.gettempdir(), f"doll-{label}.png")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    paths.append(path)

# 横に並べる
imgs = [bpy.data.images.load(p) for p in paths]
w, h = imgs[0].size
import numpy as np

canvas = np.zeros((h, w * len(imgs), 4), dtype=np.float32)
for i, img in enumerate(imgs):
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    canvas[:, i * w : (i + 1) * w] = px
result = bpy.data.images.new("out", w * len(imgs), h)
result.pixels = canvas.ravel()
result.filepath_raw = out
result.file_format = "PNG"
result.save()
print("SAVED", out)
