"""
人形 v2（Tripo・指と足指が分かれた形）を、軽くして向き・大きさをそろえる（1 段目）。
v1 の tripo-doll-prep.py と同じ。違い: 入力に関節の線が無いので全体はならさない（既定 0 回）、
足・足指も手・頭と同じく細かく残す、三角形は既定 4 万。

  blender -b --factory-startup --python scripts/studio/tripo-doll2-prep.py -- <tripo-rig.glb> <dir> [三角形数]

- Tripo の GLB は +X が正面・高さ約 1m で出るので、Blender の -Y を正面（glTF の +Z）、身長 1.6m、足元を原点にする
- 面を間引く（手・指は細かく残す）。重み（頂点グループ）は間引きで混ぜて残る
- <dir>/tripo-doll-prep.blend に保存する（2 段目 tripo-doll-build.py が読む）
"""

import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

args = sys.argv[sys.argv.index("--") + 1 :]
SRC = Path(args[0])
DIR = Path(args[1])
TARGET_TRIS = int(args[2]) if len(args) > 2 else 64000
HEIGHT = 1.6
SMOOTH_STEPS = int(args[3]) if len(args) > 3 else 0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(SRC))
bpy.context.view_layer.update()

arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
body = max(
    (o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.vertices)
)
for o in list(bpy.data.objects):
    if o not in (arm, body):
        bpy.data.objects.remove(o, do_unlink=True)

# ---- 向き・大きさ（点・ボーンの座標を直接書き換える） ----
mesh = body.data
n = len(mesh.vertices)
co = np.empty(n * 3, dtype=np.float64)
mesh.vertices.foreach_get("co", co)
mw = np.array(body.matrix_world)
P = co.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]
# +X 正面 → -Y 正面（Z まわりに -90°）
rot = np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1]], dtype=np.float64)
P = P @ rot.T
scale = HEIGHT / (P[:, 2].max() - P[:, 2].min())
P *= scale
# 横の中心は腰のボーン、足元を 0
aw = np.array(arm.matrix_world)
hips = arm.data.bones["J_Bip_C_Hips"].head_local
hx = (rot @ (aw[:3, :3] @ np.array(hips) + aw[:3, 3])) * scale
offset = np.array([-hx[0], -hx[1], -P[:, 2].min()])
P += offset


def tf(p):
    p = np.asarray(p, dtype=np.float64)
    return (rot @ (aw[:3, :3] @ p + aw[:3, 3])) * scale + offset


body.parent = None
body.matrix_world = Matrix.Identity(4)
mesh.vertices.foreach_set("co", P.astype(np.float32).ravel())
mesh.update()

bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
for eb in arm.data.edit_bones:
    h, t = tf(eb.head), tf(eb.tail)
    eb.head = h.tolist()
    eb.tail = t.tolist()
bpy.ops.object.mode_set(mode="OBJECT")
arm.matrix_world = Matrix.Identity(4)
for m in list(body.modifiers):
    body.modifiers.remove(m)

# ---- 間引き（手・指・顔は細かく残す） ----
keep = body.vertex_groups.new(name="_keep")
hand_groups = [
    g.index
    for g in body.vertex_groups
    if any(k in g.name for k in ("Hand", "Thumb", "Index", "Middle", "Ring", "Little", "Head", "Foot", "ToeBase"))
]
head_group = body.vertex_groups["J_Bip_C_Head"].index
weights = np.zeros(n)
hands = np.zeros(n)
for v in mesh.vertices:
    for ge in v.groups:
        if ge.group in hand_groups:
            weights[v.index] += ge.weight
            if ge.group != head_group:
                hands[v.index] += ge.weight
weights = np.clip(weights, 0, 1)
hands = np.clip(hands, 0, 1)
for i in np.nonzero(weights > 0.01)[0]:
    keep.add([int(i)], float(weights[i]), "REPLACE")

# 点の重なり（法線で分かれた点）をつなぐ
bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=1e-5)
bpy.ops.object.mode_set(mode="OBJECT")


# 関節の線（参考画像の線が溝になっている）・顔の細かいでこぼこを、細かいうちにならす（手・指は除く）
soft = body.vertex_groups.new(name="_soft")
for i in np.nonzero(hands < 0.99)[0]:
    soft.add([int(i)], float(1 - hands[i]), "REPLACE")
if SMOOTH_STEPS > 0:
    sm = body.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.6
    sm.iterations = SMOOTH_STEPS
    sm.vertex_group = "_soft"
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier="Smooth")
body.vertex_groups.remove(body.vertex_groups["_soft"])


# 部位ごとに三角形の数を割り当てて間引く（手・足・頭を残すだけだと胴が粗くなりすぎる）
REGION_SHARE = {"body": 0.52, "head": 0.18, "hand": 0.09, "foot": 0.06}  # hand・foot は片方ずつ


def region_of_groups():
    names = {g.index: g.name for g in body.vertex_groups}
    out = np.zeros(len(mesh.vertices), dtype=np.int8)  # 0 body 1 head 2 hand 3 foot
    best = np.zeros(len(mesh.vertices))
    for v in mesh.vertices:
        acc = [0.0, 0.0, 0.0, 0.0]
        for ge in v.groups:
            nm = names.get(ge.group, "")
            if nm.startswith("_"):
                continue
            if "Head" in nm or "FaceEye" in nm:
                acc[1] += ge.weight
            elif any(k in nm for k in ("Hand", "Thumb", "Index", "Middle", "Ring", "Little")):
                acc[2] += ge.weight
            elif "Foot" in nm or "ToeBase" in nm:
                acc[3] += ge.weight
            else:
                acc[0] += ge.weight
        out[v.index] = int(np.argmax(acc))
    return out


tris0 = sum(len(p.vertices) - 2 for p in mesh.polygons)
reg = region_of_groups()
mesh.calc_loop_triangles()
targets = {0: REGION_SHARE["body"], 1: REGION_SHARE["head"], 2: REGION_SHARE["hand"] * 2, 3: REGION_SHARE["foot"] * 2}
face_reg = np.array([np.bincount(reg[list(p.vertices)], minlength=4).argmax() for p in mesh.polygons])
for r, share in targets.items():
    count = int(sum(len(p.vertices) - 2 for p, fr in zip(mesh.polygons, face_reg) if fr == r))
    ratio = min(1.0, TARGET_TRIS * share / max(count, 1))
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    face_reg = np.array([np.bincount(reg[list(p.vertices)], minlength=4).argmax() for p in mesh.polygons]) if len(face_reg) != len(mesh.polygons) else face_reg
    for p, fr in zip(mesh.polygons, face_reg):
        p.select = bool(fr == r)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.decimate(ratio=ratio)
    bpy.ops.object.mode_set(mode="OBJECT")
    reg = region_of_groups()
    face_reg = np.array([np.bincount(reg[list(p.vertices)], minlength=4).argmax() for p in mesh.polygons])
    print("PREP region", r, count, "->", int(sum(len(p.vertices) - 2 for p, fr in zip(mesh.polygons, face_reg) if fr == r)))
body.vertex_groups.remove(body.vertex_groups["_keep"])
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
hv = sum(1 for v in body.data.vertices if any(body.vertex_groups[g.group].name.startswith("J_Bip_L_") and any(k in body.vertex_groups[g.group].name for k in ("Thumb","Index","Middle","Ring","Little")) and g.weight > 0.5 for g in v.groups))
print("PREP left-finger verts", hv)
print("PREP tris", tris0, "->", tris, "verts", len(body.data.vertices), "scale", round(scale, 4))
body.name = "TripoDoll"
arm.name = "TripoArmature"
bpy.ops.wm.save_as_mainfile(filepath=str(DIR / "tripo-doll2-prep.blend"))
