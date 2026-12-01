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
shape_values = {k: v for k, v in morphs.items() if k != "hands"}

scene = bpy.context.scene
doll = bpy.data.objects["StudioDoll"]
arm = bpy.data.objects["StudioDollArmature"]
for key in doll.data.shape_keys.key_blocks[1:]:
    key.value = float(shape_values.get(key.name, 0))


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

if pose == "hands":
    # studio-hand-pose.ts の toFingerRotations と同じ計算（左: ピース、右: 指さし。腕は前へ）
    curl_angles = dict(Thumb=(15, 40, 50), Index=(72, 92, 58), Middle=(74, 92, 58), Ring=(76, 92, 58), Little=(78, 92, 58))
    spread_angles = dict(Thumb=18, Index=9, Middle=1, Ring=-7, Little=-15)
    presets = dict(
        peace=(dict(Thumb=0.9, Index=0, Middle=0, Ring=1, Little=1), 1.0),
        point=(dict(Thumb=0.85, Index=0, Middle=1, Ring=1, Little=1), 0.3),
        fist=(dict(Thumb=0.85, Index=1, Middle=1, Ring=1, Little=1), 0.15),
        relax=(dict(Thumb=0.25, Index=0.25, Middle=0.32, Ring=0.4, Little=0.48), 0.35),
        open=(dict(Thumb=0, Index=0, Middle=0, Ring=0, Little=0), 0.85),
    )
    left_p, right_p = morphs.get("hands", "peace,point").split(",")
    for side, preset in (("left", left_p), ("right", right_p)):
        s = 1 if side == "left" else -1
        curls, spread = presets[preset]
        for finger, c in curls.items():
            parts = ["Metacarpal", "Proximal", "Distal"] if finger == "Thumb" else ["Proximal", "Intermediate", "Distal"]
            for i, part in enumerate(parts):
                name = f"{side}{finger}{part}"
                bone = arm.pose.bones[name].bone
                child = [c2 for c2 in bone.children][0]
                d = (child.head_local - bone.head_local).normalized()
                d3 = Vector((d.x, d.z, -d.y))
                axis = d3.cross(Vector((0, -1, 0))).normalized()
                rot(name, axis, curl_angles[finger][i] * c)
                if i == 0:
                    sp = spread_angles["Thumb"] * (spread - 0.4) - 50 * c if finger == "Thumb" else spread_angles[finger] * (spread * 1.6 - 0.3)
                    rot(name, (0, 1, 0), -s * sp)
    # 腕は横のまま（手を上から見る）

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
    views = [("hand-top", None), ("hand-front", 0), ("hand-side", 90), ("hand-top-left", "L")]
paths = []
for label, az in views:
    if az == "L":
        cam.location = (0.78, 0, 3)
        cam.rotation_euler = Euler((0, 0, 0), "XYZ")
    elif az is None:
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
