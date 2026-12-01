"""
Tripo で作ってリグを付けた人形（VRoid 名のボーン）を、軽くして向き・大きさをそろえる（1 段目）。

  blender -b --factory-startup --python scripts/studio/tripo-doll-prep.py -- <tripo-rig.glb> <dir> [三角形数]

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
TARGET_TRIS = int(args[2]) if len(args) > 2 else 26000
HEIGHT = 1.6
SMOOTH_STEPS = int(args[3]) if len(args) > 3 else 30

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
    if any(k in g.name for k in ("Hand", "Thumb", "Index", "Middle", "Ring", "Little", "Head"))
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
sm = body.modifiers.new("Smooth", "SMOOTH")
sm.factor = 0.6
sm.iterations = SMOOTH_STEPS
sm.vertex_group = "_soft"
bpy.context.view_layer.objects.active = body
bpy.ops.object.modifier_apply(modifier="Smooth")
body.vertex_groups.remove(body.vertex_groups["_soft"])


def decimate(target, group):
    tris_now = sum(len(p.vertices) - 2 for p in body.data.polygons)
    mod = body.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = min(1.0, target / tris_now)
    if group:
        # 手・指・頭（_keep の重みが大きい所）は間引かない
        mod.vertex_group = "_keep"
        mod.vertex_group_factor = 1.0
        mod.invert_vertex_group = True
    bpy.ops.object.modifier_apply(modifier="Decimate")


tris0 = sum(len(p.vertices) - 2 for p in mesh.polygons)
# 1 回目は全体を同じ割合で、2 回目は手・指・頭を残して体だけ
decimate(TARGET_TRIS * 2.4, False)
decimate(TARGET_TRIS, True)
body.vertex_groups.remove(body.vertex_groups["_keep"])
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
hv = sum(1 for v in body.data.vertices if any(body.vertex_groups[g.group].name.startswith("J_Bip_L_") and any(k in body.vertex_groups[g.group].name for k in ("Thumb","Index","Middle","Ring","Little")) and g.weight > 0.5 for g in v.groups))
print("PREP left-finger verts", hv)
print("PREP tris", tris0, "->", tris, "verts", len(body.data.vertices), "scale", round(scale, 4))
body.name = "TripoDoll"
arm.name = "TripoArmature"
bpy.ops.wm.save_as_mainfile(filepath=str(DIR / "tripo-doll-prep.blend"))
