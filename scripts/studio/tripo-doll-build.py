"""
Tripo の人形を、スタジオのデッサン人形の GLB にする（2 段目。1 段目は tripo-doll-prep.py）。

  blender -b --factory-startup --python scripts/studio/tripo-doll-build.py -- <dir> <doll-bones.json>

- <dir>/tripo-doll-prep.blend を読み、A ポーズを T ポーズに直す（腕・手を ±X へ。重みで点を動かす）
- ボーンを VRM 1.0 の名前にし（指先・頭の上・つま先の先を足す）、T ポーズで回転 0 の骨に作り直す
- 胸の先をならす
- 体型のモーフ（bust / female / male / muscle / fat / youth）は doll-build.py と同じ式を、
  前の人形の骨の位置（doll-bones.json）に写した点で計算して付ける
- <dir>/studio-doll-tripo.glb と studio-doll-tripo.blend（doll-render.py で確認できる）を書き出す
"""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1 :]
DIR = Path(args[0])
STD = json.loads(Path(args[1]).read_text())["bones"]
TAUBIN = int(args[2]) if len(args) > 2 else 20

bpy.ops.wm.open_mainfile(filepath=str(DIR / "tripo-doll-prep.blend"))
body = bpy.data.objects["TripoDoll"]
tarm = bpy.data.objects["TripoArmature"]
mesh = body.data

# 小さな島（耳飾りなど、体とつながっていない粒）を消す
import bmesh  # noqa: E402

bm = bmesh.new()
bm.from_mesh(mesh)
bm.verts.ensure_lookup_table()
seen = set()
islands = []
for v in bm.verts:
    if v.index in seen:
        continue
    stack = [v]
    island = []
    seen.add(v.index)
    while stack:
        cur = stack.pop()
        island.append(cur)
        for e in cur.link_edges:
            o = e.other_vert(cur)
            if o.index not in seen:
                seen.add(o.index)
                stack.append(o)
    islands.append(island)
small = [i for i in islands if len(i) < 0.02 * len(bm.verts)]
bmesh.ops.delete(bm, geom=[v for i in small for v in i], context="VERTS")
bm.to_mesh(mesh)
bm.free()
print("BUILD islands", len(islands), "removed", len(small), sum(len(i) for i in small))


def to_three(p):
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], axis=-1)


def to_blender(p):
    p = np.asarray(p, dtype=np.float64)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], axis=-1)


# ---- ボーンの名前（VRoid → VRM 1.0） ----
FINGERS = ["Thumb", "Index", "Middle", "Ring", "Little"]


def vrm_name(name):
    core = {
        "J_Bip_C_Hips": "hips",
        "J_Bip_C_Spine": "spine",
        "J_Bip_C_Chest": "chest",
        "J_Bip_C_UpperChest": "upperChest",
        "J_Bip_C_Neck": "neck",
        "J_Bip_C_Head": "head",
        "J_Adj_L_FaceEye": "head",
        "J_Adj_R_FaceEye": "head",
        "Root": "hips",
    }
    if name in core:
        return core[name]
    side = {"L": "left", "R": "right"}[name.split("_")[2]]
    part = name.split("_")[3]
    for f in FINGERS:
        if part.startswith(f):
            k = int(part[len(f) :])
            parts = ["Metacarpal", "Proximal", "Distal"] if f == "Thumb" else ["Proximal", "Intermediate", "Distal"]
            return f"{side}{f}{parts[k - 1]}"
    return side + {"ToeBase": "Toes"}.get(part, part)


src_names = [b.name for b in tarm.data.bones]
heads_b = {}
for b in tarm.data.bones:
    v = vrm_name(b.name)
    if b.name in ("Root", "J_Adj_L_FaceEye", "J_Adj_R_FaceEye"):
        continue
    heads_b[v] = np.array(b.head_local, dtype=np.float64)
parents = {}
for b in tarm.data.bones:
    if b.name in ("Root", "J_Adj_L_FaceEye", "J_Adj_R_FaceEye"):
        continue
    v = vrm_name(b.name)
    parents[v] = None if b.parent is None or b.parent.name == "Root" else vrm_name(b.parent.name)
NAMES = list(heads_b)

# ---- 点・重み（Blender の座標） ----
n_v = len(mesh.vertices)
co = np.empty(n_v * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", co)
P = co.reshape(-1, 3).astype(np.float64)
group_to = {g.index: NAMES.index(vrm_name(g.name)) for g in body.vertex_groups if g.name in src_names}
W = np.zeros((n_v, len(NAMES)))
for v in mesh.vertices:
    for ge in v.groups:
        j = group_to.get(ge.group)
        if j is not None:
            W[v.index, j] += ge.weight
lost = W.sum(1) <= 0
W[lost, NAMES.index("hips")] = 1
W /= W.sum(1, keepdims=True)
print("BUILD verts", n_v, "unweighted", int(lost.sum()))

edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
mesh.edges.foreach_get("vertices", edges)
edges = edges.reshape(-1, 2)


def smooth_field(values, iterations, keep=0.5, mask=None):
    deg = np.bincount(edges.ravel(), minlength=n_v).astype(np.float64)[:, None]
    for _ in range(iterations):
        acc = np.zeros_like(values)
        np.add.at(acc, edges[:, 0], values[edges[:, 1]])
        np.add.at(acc, edges[:, 1], values[edges[:, 0]])
        nxt = keep * values + (1 - keep) * acc / np.maximum(deg, 1)
        values = nxt if mask is None else values + (nxt - values) * mask[:, None]
    return values


def children_of(name):
    return [c for c, p in parents.items() if p == name]


def descendants(name):
    out = [name]
    for c in children_of(name):
        out += descendants(c)
    return out


# ---- A ポーズ → T ポーズ（腕・手を ±X へ。重みで混ぜて点を動かす） ----
def rotation_between(a, b):
    a = a / np.linalg.norm(a)
    b = b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = float(a @ b)
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))


# 骨ごとの変換（4x4、世界の座標）
M = {name: np.eye(4) for name in NAMES}
heads = {k: v.copy() for k, v in heads_b.items()}


def rotate_chain(name, target_child, direction):
    a = heads[name]
    d = heads[target_child] - a
    R = rotation_between(d, direction)
    T = np.eye(4)
    T[:3, :3] = R
    T[:3, 3] = a - R @ a
    for k in descendants(name):
        M[k] = T @ M[k]
        heads[k] = (T @ np.append(heads[k], 1))[:3]


for side, s in (("left", 1.0), ("right", -1.0)):
    x = np.array([s, 0.0, 0.0])
    rotate_chain(f"{side}UpperArm", f"{side}LowerArm", x)
    rotate_chain(f"{side}LowerArm", f"{side}Hand", x)
    rotate_chain(f"{side}Hand", f"{side}MiddleProximal", x)

Ms = np.stack([M[k] for k in NAMES])  # [b,4,4]
blend = np.einsum("vb,bij->vij", W, Ms)
P = np.einsum("vij,vj->vi", blend[:, :3, :3], P) + blend[:, :3, 3]

# ---- 間引きの跡・関節の線の残りをならす（縮まない Taubin。手・指は弱く） ----
hand_cols = [NAMES.index(k) for k in NAMES if any(h in k for h in ["Hand"] + FINGERS)]
body_mask = 1 - np.clip(W[:, hand_cols].sum(1), 0, 1) * 0.85
for _ in range(TAUBIN):
    P = smooth_field(P, 1, keep=0.5, mask=body_mask)
    P = P + (smooth_field(P, 1, keep=0.5, mask=body_mask) - P) * (-1.06)

# ---- 胸の先をならす ----
for s in (1, -1):
    ch = heads["upperChest"]
    sel = (P[:, 0] * s > 0.03) & (P[:, 0] * s < 0.16) & (P[:, 2] > ch[2] - 0.2) & (P[:, 2] < ch[2] + 0.02)
    idx = np.nonzero(sel)[0]
    apex = P[idx[np.argmin(P[idx, 1])]]
    r = np.linalg.norm(P - apex, axis=1)
    mask = np.exp(-((r / 0.016) ** 2))
    P = smooth_field(P, 25, keep=0.3, mask=mask)
    print("BUILD nipple", s, np.round(apex, 3).tolist())

# ---- 足りないボーン（指先・頭の上・つま先の先） ----
def far_point(bone, direction, w_min=0.4):
    j = NAMES.index(bone)
    sel = W[:, j] > w_min
    d = direction / np.linalg.norm(direction)
    proj = (P[sel] - heads[bone]) @ d
    return heads[bone] + d * max(float(proj.max()) - 0.002, 0.004)


for side in ("left", "right"):
    for f in FINGERS:
        parts = ["Metacarpal", "Proximal", "Distal"] if f == "Thumb" else ["Proximal", "Intermediate", "Distal"]
        names = [f"{side}{f}{p}" for p in parts]
        tip = far_point(names[2], heads[names[2]] - heads[names[1]])
        heads[f"{side}{f}Tip"] = tip
        parents[f"{side}{f}Tip"] = names[2]
    toes = f"{side}Toes"
    heads[f"{side}ToesTip"] = far_point(toes, np.array([0.0, -1.0, 0.0]))
    parents[f"{side}ToesTip"] = toes
head_sel = W[:, NAMES.index("head")] > 0.5
heads["headTop"] = np.array([heads["head"][0], heads["head"][1], P[head_sel, 2].max()])
parents["headTop"] = "head"

# ---- 重み（4 つまで） ----
order = np.argsort(-W, axis=1)
top = order[:, :4]
topw = np.take_along_axis(W, top, axis=1)
topw[topw < 0.02] = 0
topw /= topw.sum(axis=1, keepdims=True)

mesh.vertices.foreach_set("co", P.astype(np.float32).ravel())
mesh.update()
for g in list(body.vertex_groups):
    body.vertex_groups.remove(g)
for name in NAMES:
    body.vertex_groups.new(name=name)
for i in range(n_v):
    for k in range(4):
        w = float(topw[i, k])
        if w > 0:
            body.vertex_groups[int(top[i, k])].add([i], w, "REPLACE")

# ---- モーフ（前の人形の骨の位置に写した点で、doll-build.py と同じ式） ----
nb = np.empty(n_v * 3, dtype=np.float32)
mesh.vertices.foreach_get("normal", nb)
N = to_three(nb.reshape(-1, 3).astype(np.float64))
P3 = to_three(P)
std = np.stack([np.array(STD[k]) for k in NAMES])
mine = np.stack([to_three(heads[k]) for k in NAMES])
Pq = P3 + W @ (std - mine)  # 前の人形の座標での位置
X, Y, Z = Pq[:, 0], Pq[:, 1], Pq[:, 2]
S = np.sign(P3[:, 0])
wrist_x = abs(STD["leftHand"][0])


def g(c, r):
    q = (Pq - np.array(c)) / np.array(r)
    return np.exp(-(q * q).sum(axis=1))


def gs(c, r):
    c = np.array(c)
    return g(c, r) + g(c * np.array([-1, 1, 1]), r)


def band_y(y0, h):
    return np.exp(-(((Y - y0) / h) ** 2))


torso = (np.abs(X) < 0.2).astype(float)
front = np.clip(N[:, 2], 0, 1)
hand_mask = (np.abs(X) < wrist_x - 0.01).astype(float)
foot_mask = (Y > 0.12).astype(float)
limb_soft = hand_mask * foot_mask


def inflate(amount):
    return N * amount[:, None]


morphs = {}
bust = gs((0.056, 1.165, 0.07), (0.058, 0.052, 0.07)) * front**0.5
bust = smooth_field(bust[:, None], 4, keep=0.5)[:, 0]
morphs["bust"] = (
    np.array([0, -0.2, 1.0])[None, :] * (0.085 * bust)[:, None]
    + np.stack([S * 0.006 * bust, np.zeros(n_v), np.zeros(n_v)], 1)
    + inflate(0.008 * bust)
)
pelvis_side = gs((0.12, 0.84, -0.01), (0.06, 0.09, 0.1))
f = np.zeros((n_v, 3))
f[:, 0] += S * 0.013 * pelvis_side - X * 0.1 * band_y(1.0, 0.055) * torso
f[:, 2] += -0.014 * gs((0.055, 0.83, -0.075), (0.06, 0.06, 0.05))
f += inflate(0.008 * gs((0.088, 0.72, 0.0), (0.07, 0.12, 0.08)) * foot_mask)
f += inflate(-0.004 * (np.abs(X) > 0.2) * hand_mask * (Y > 1.2))
f += inflate(-0.004 * band_y(1.36, 0.05) * (np.abs(X) < 0.06))
f[:, 0] += -X * 0.06 * band_y(1.27, 0.05) * torso
morphs["female"] = f
m = np.zeros((n_v, 3))
m += inflate(0.009 * gs((0.06, 1.19, 0.075), (0.065, 0.05, 0.04)))
m[:, 0] += X * 0.07 * band_y(1.0, 0.06) * torso - S * 0.01 * pelvis_side
m[:, 2] += 0.008 * gs((0.055, 0.83, -0.075), (0.06, 0.06, 0.05))
m += inflate(0.005 * band_y(1.36, 0.05) * (np.abs(X) < 0.07))
m += inflate(0.004 * (np.abs(X) > 0.2) * hand_mask * (Y > 1.2))
m[:, 0] += S * 0.006 * gs((0.045, 1.43, 0.035), (0.03, 0.03, 0.04))
m[:, 0] += X * 0.05 * band_y(1.27, 0.05) * torso
# 胸を平らに（女性の体の元なので、男性寄りでは胸のふくらみを戻す）
m += -0.6 * np.array([0, -0.2, 1.0])[None, :] * (0.085 * bust)[:, None]
morphs["male"] = m
mu = np.zeros(n_v)
mu += 0.012 * gs((0.18, 1.29, 0.0), (0.05, 0.05, 0.05))
mu += 0.011 * gs((0.32, 1.31, 0.03), (0.07, 0.03, 0.03))
mu += 0.008 * gs((0.32, 1.31, -0.03), (0.08, 0.03, 0.03))
mu += 0.006 * gs((0.54, 1.315, 0.0), (0.06, 0.03, 0.03)) * hand_mask
mu += 0.013 * gs((0.065, 1.2, 0.075), (0.07, 0.05, 0.04))
mu += 0.004 * g((0, 1.0, 0.08), (0.06, 0.08, 0.04))
mu += 0.009 * gs((0.1, 1.14, -0.05), (0.04, 0.08, 0.05))
mu += 0.011 * gs((0.07, 1.335, -0.03), (0.05, 0.03, 0.04))
mu += 0.013 * gs((0.09, 0.66, 0.05), (0.05, 0.12, 0.04))
mu += 0.011 * gs((0.09, 0.32, -0.04), (0.04, 0.08, 0.035))
mu += 0.008 * gs((0.06, 0.84, -0.08), (0.06, 0.06, 0.04))
morphs["muscle"] = inflate(mu)
fa = np.zeros((n_v, 3))
belly = g((0, 0.97, 0.07), (0.1, 0.09, 0.08))
fa[:, 2] += 0.05 * belly
fa += inflate(0.012 * torso * band_y(1.0, 0.18))
fa += inflate(0.02 * gs((0.1, 0.95, 0.0), (0.05, 0.06, 0.07)))
fa += inflate(0.016 * gs((0.06, 0.83, -0.07), (0.07, 0.07, 0.05)))
fa += inflate(0.022 * gs((0.088, 0.68, 0.0), (0.07, 0.14, 0.08)) * foot_mask)
fa += inflate(0.008 * gs((0.088, 0.3, 0.0), (0.05, 0.12, 0.05)) * foot_mask)
fa += inflate(0.012 * gs((0.3, 1.3, 0.0), (0.1, 0.04, 0.04)))
fa += inflate(0.005 * gs((0.55, 1.31, 0.0), (0.08, 0.03, 0.03)) * hand_mask)
fa += inflate(0.01 * g((0, 1.41, 0.04), (0.05, 0.03, 0.04)))
fa += inflate(0.006 * gs((0.045, 1.45, 0.05), (0.03, 0.03, 0.03)))
fa += inflate(0.008 * gs((0.06, 1.17, 0.07), (0.06, 0.05, 0.05)))
fa += inflate(0.008 * band_y(1.36, 0.04) * (np.abs(X) < 0.07))
morphs["fat"] = fa
yo = np.zeros((n_v, 3))
yo[:, 2] += 0.022 * g((0, 0.96, 0.06), (0.09, 0.09, 0.07))
yo[:, 0] += X * 0.07 * band_y(1.0, 0.07) * torso
yo += inflate(0.008 * gs((0.042, 1.45, 0.055), (0.035, 0.03, 0.03)))
yo += inflate(-0.005 * gs((0.06, 1.2, 0.07), (0.07, 0.05, 0.04)))
yo += inflate(0.003 * limb_soft * (np.abs(X) > 0.2))
morphs["youth"] = yo
for name in morphs:
    morphs[name] = smooth_field(morphs[name], 3, keep=0.5)

body.shape_key_add(name="Basis", from_mix=False)
for name, delta in morphs.items():
    key = body.shape_key_add(name=name, from_mix=False)
    key.data.foreach_set("co", to_blender(P3 + delta).astype(np.float32).ravel())

# ---- 骨（T ポーズの位置で作り直す） ----
bpy.data.objects.remove(tarm, do_unlink=True)
for m_ in list(body.modifiers):
    body.modifiers.remove(m_)


def tail_of(name):
    kids = children_of(name)
    for prefer in ("MiddleProximal", "Tip", "spine", "chest", "upperChest", "neck", "head", "headTop"):
        for c in kids:
            if c.endswith(prefer) or c == prefer:
                return heads[c]
    for key in ("LowerArm", "Hand", "LowerLeg", "Foot", "Toes", "ToesTip", "UpperArm"):
        for c in kids:
            if c.endswith(key):
                return heads[c]
    if kids:
        return heads[kids[0]]
    return heads[name] + np.array([0, 0, 0.02])


arm_data = bpy.data.armatures.new("StudioDollArmature")
arm_obj = bpy.data.objects.new("StudioDollArmature", arm_data)
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="EDIT")
edit = {}
for name in heads:
    eb = arm_data.edit_bones.new(name)
    h = heads[name]
    t = tail_of(name)
    if np.linalg.norm(t - h) < 0.004:
        t = h + np.array([0, 0, 0.02])
    eb.head = h.tolist()
    eb.tail = t.tolist()
    eb.use_deform = name in NAMES
    edit[name] = eb
for name, parent in parents.items():
    if parent is not None:
        edit[name].parent = edit[parent]
bpy.ops.object.mode_set(mode="OBJECT")
body.name = "StudioDoll"
# 胸はもう形に入っている（標準の体型の胸 0.35 と同じとみなす）。three.js が glTF の extras で読む
body["studioBustOffset"] = 0.35
body.parent = arm_obj
mod = body.modifiers.new("Armature", "ARMATURE")
mod.object = arm_obj

# ---- 色（マットな淡いラベンダーグレー） ----
mesh.materials.clear()
mat = bpy.data.materials.new("StudioDollSkin")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.60, 0.56, 0.68, 1)
bsdf.inputs["Roughness"].default_value = 0.7
mesh.materials.append(mat)
for p in mesh.polygons:
    p.use_smooth = True

print("BUILD tris", sum(len(p.vertices) - 2 for p in mesh.polygons), "bones", len(heads))
print("BUILD heights", {k: round(float(heads[k][2]), 3) for k in ("hips", "neck", "head", "headTop", "leftUpperArm", "leftHand")})
out = DIR / "studio-doll-tripo.glb"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(out),
    export_format="GLB",
    use_selection=True,
    export_skins=True,
    export_morph=True,
    export_morph_normal=False,
    export_animations=False,
    export_apply=False,
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_extras=True,
)
print("BUILD glb", out.stat().st_size)
bpy.ops.wm.save_as_mainfile(filepath=str(DIR / "studio-doll-tripo.blend"))
