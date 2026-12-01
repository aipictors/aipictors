"""
人形 v2 を、スタジオのデッサン人形の GLB にする（2 段目。1 段目は tripo-doll2-prep.py）。
v1 の tripo-doll-build.py に足したもの:
- 前腕をひねって T ポーズの手のひらを下へ（入力の A ポーズは手のひらが前）
- 手首・足首の段（入力画像のタイツの縁）を強くならす。手・足・頭は細かい形を残す
- 足指のボーン（左右 5 本 × 2 関節。leftToe1Proximal… 1 が親指）と重み
- 目・口のまわりを細かく割って、表情のモーフ（目は左右別。口・舌）を付ける
- 口の中に舌（別の島、頭の重み）。舌出しはモーフ

  blender -b --factory-startup --python scripts/studio/tripo-doll2-build.py -- <dir> <doll-bones.json>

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

bpy.ops.wm.open_mainfile(filepath=str(DIR / "tripo-doll2-prep.blend"))
body = bpy.data.objects["TripoDoll"]
tarm = bpy.data.objects["TripoArmature"]
mesh = body.data
# Tripo の法線（custom split normals）を消す。残すと形をならしても元の縁の線が光で出る
bpy.context.view_layer.objects.active = body
body.select_set(True)
if mesh.has_custom_normals:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()

# 小さな島（耳飾りなど、体とつながっていない粒）を消す
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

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

# ---- 目・口のまわりを細かく割る（表情のモーフで線・口の開きがぎざぎざにならないように） ----
# 人形ごとの値（顔の目・口の位置、手首・足首の段の位置、胸の補正、出力名）は <dir>/doll-config.json で上書きする
CONFIG = {
    "eye": {"x": 0.036, "z": 1.468, "a": 0.021, "b": 0.015},
    "mouth": {"z": 1.395, "a": 0.012},
    "wristRing": 0.015,
    "ankleRing": -0.045,
    "bustOffset": 0.1,
    # 頭の上（目より上、耳を除く）を強くならす回数（入力画像の生え際の段が形に残る人形用）
    "scalpSmooth": 0,
    "name": "studio-doll-v2",
}
if (DIR / "doll-config.json").exists():
    CONFIG.update(json.loads((DIR / "doll-config.json").read_text()))
EYE = CONFIG["eye"]
MOUTH = CONFIG["mouth"]


def in_face_box(co):
    x, y, z = co
    if y > -0.06:
        return False
    mouth = abs(x) < MOUTH["a"] * 2.7 and MOUTH["z"] - 0.023 < z < MOUTH["z"] + 0.017
    eye = abs(abs(x) - EYE["x"]) < EYE["a"] * 1.5 and abs(z - EYE["z"]) < EYE["b"] * 1.9
    return mouth or eye


bm = bmesh.new()
bm.from_mesh(mesh)
for _ in range(2):
    sel = [e for e in bm.edges if all(in_face_box(v.co) for v in e.verts)]
    bmesh.ops.subdivide_edges(bm, edges=sel, cuts=1, use_grid_fill=True)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
bm.to_mesh(mesh)
bm.free()
print("BUILD face subdivided verts", len(mesh.vertices))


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


DEBUG_TOES = False
P_in = P.copy()


def debug_move(tag):
    if not DEBUG_TOES:
        return
    tor = (np.abs(P_in[:, 0]) < 0.15) & (P_in[:, 2] > 0.8) & (P_in[:, 2] < 1.35)
    d = np.linalg.norm(P[: len(P_in)] - P_in, axis=1)
    i = np.nonzero(tor)[0][np.argmax(d[tor])]
    print("BUILD move", tag, "torso max", round(float(d[tor].max()), 4), "mean", round(float(d[tor].mean()), 5), "at", np.round(P_in[i], 3).tolist(), [NAMES[j] for j in np.argsort(-W[i])[:3]])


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


def smoothstep(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


# ---- 胴の点に付いた腕の重みを外す（Tripo のリグは胸・脇腹にも腕の重みを付け、T ポーズで胴が引っぱられる） ----
spine_chain = [k for k in ("hips", "spine", "chest", "upperChest", "neck") if k in NAMES]
for side, s_ in (("left", 1.0), ("right", -1.0)):
    arm_cols = [NAMES.index(k) for k in descendants(f"{side}UpperArm")]
    sh = heads[f"{side}UpperArm"]
    inner = smoothstep((abs(sh[0]) - 0.005 - P[:, 0] * s_) / 0.03) * smoothstep((sh[2] - 0.02 - P[:, 2]) / 0.04)
    moved = W[:, arm_cols].sum(1) * inner
    W[:, arm_cols] *= (1 - inner)[:, None]
    # 外した分は高さの近い背骨のボーンへ
    zs = np.array([heads[k][2] for k in spine_chain])
    near = np.argmin(np.abs(P[:, 2][:, None] - zs[None]), axis=1)
    for j, k in enumerate(spine_chain):
        sel = near == j
        W[sel, NAMES.index(k)] += moved[sel]
    print("BUILD arm weight off torso", side, int((moved > 0.01).sum()))
W /= W.sum(1, keepdims=True)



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

debug_move("tpose")


def rotate_about(points, center, axis, angles):
    v = points - center
    c = np.cos(angles)[:, None]
    sn = np.sin(angles)[:, None]
    k = np.broadcast_to(axis, v.shape)
    return center + v * c + np.cross(k, v) * sn + k * (v @ axis)[:, None] * (1 - c)


# ---- 前腕をひねって手のひらを下へ（three.js の手は T ポーズで手のひらが下・親指が前） ----
for side in ("left", "right"):
    elbow, wrist = heads[f"{side}LowerArm"], heads[f"{side}Hand"]
    length = np.linalg.norm(wrist - elbow)
    axis = (wrist - elbow) / length
    k = heads[f"{side}IndexProximal"] - heads[f"{side}LittleProximal"]
    k = k - axis * (k @ axis)
    target = np.array([0.0, -1.0, 0.0])
    target = target - axis * (target @ axis)
    ang = float(np.arctan2(np.cross(k, target) @ axis, k @ target))
    hand_cols = [NAMES.index(n) for n in descendants(f"{side}Hand")]
    t = smoothstep(((P - elbow) @ axis) / length)
    amount = np.clip(W[:, hand_cols].sum(1) + W[:, NAMES.index(f"{side}LowerArm")] * t, 0, 1)
    P = rotate_about(P, elbow, axis, amount * ang)
    for n in descendants(f"{side}Hand"):
        heads[n] = rotate_about(heads[n][None], elbow, axis, np.array([ang]))[0]
    print("BUILD twist", side, round(float(np.degrees(ang)), 1))

# ---- ならす（縮まない Taubin）。手・足・頭は細かい形を残すので弱く、手首・足首の段（入力のタイツの縁）は強く ----
def weight_of(keys):
    cols = [NAMES.index(k) for k in NAMES if any(h in k for h in keys)]
    return np.clip(W[:, cols].sum(1), 0, 1)


fine = np.clip(weight_of(["Hand"] + FINGERS) + weight_of(["Foot", "Toes"]) + weight_of(["head"]), 0, 1)
body_mask = 1 - fine * 0.9
for _ in range(TAUBIN):
    P = smooth_field(P, 1, keep=0.5, mask=body_mask)
    P = P + (smooth_field(P, 1, keep=0.5, mask=body_mask) - P) * (-1.06)
debug_move("taubin")
band = np.zeros(n_v)
for side in ("left", "right"):
    for joint, parent in ((f"{side}Hand", f"{side}LowerArm"), (f"{side}Foot", f"{side}LowerLeg")):
        a_, b_ = heads[joint], heads[parent]
        ax = (a_ - b_) / np.linalg.norm(a_ - b_)
        d = (P - a_) @ ax
        r = np.linalg.norm((P - a_) - np.outer(d, ax), axis=1)
        limb = (W[:, NAMES.index(joint)] + W[:, NAMES.index(parent)] > 0.5) & (r < 0.07)
        # 縁の段の位置（この人形で測った値: 手首は手の骨の 1.5cm 先、足首は足の骨の 4.5cm 上）
        ring = CONFIG["wristRing"] if joint.endswith("Hand") else CONFIG["ankleRing"]
        band += np.exp(-(((d - ring) / 0.014) ** 2)) * limb
band = np.clip(band, 0, 1)
P = smooth_field(P, 8, keep=0.4, mask=band**2)
for _ in range(60):
    P = smooth_field(P, 1, keep=0.5, mask=band)
    P = P + (smooth_field(P, 1, keep=0.5, mask=band) - P) * (-1.04)

# 細い溝（入力のタイツの縫い目・縁が形になった線）だけをならす。筋肉のような広い凹凸は残る
if CONFIG.get("creaseSmooth", 0) > 0:
    lap = smooth_field(P, 2, keep=0.0) - P
    crease = smoothstep((np.linalg.norm(lap, axis=1) - CONFIG.get("creaseThresh", 0.0012)) / 0.0008)
    crease = np.clip(smooth_field(crease[:, None], 2, keep=0.5)[:, 0] * 1.5, 0, 1) * (1 - fine)
    for _ in range(CONFIG["creaseSmooth"]):
        P = smooth_field(P, 1, keep=0.5, mask=crease)
        P = P + (smooth_field(P, 1, keep=0.5, mask=crease) - P) * (-1.04)
    print("BUILD crease", int((crease > 0.5).sum()))

# 人形の継ぎ目のような細く深い溝（Tripo が作ることがある。面が重なっていてならしでは消えない）を埋める。
# ボクセルで作り直した面（溝は埋まる）から離れている点だけをその面へ寄せる。手・足・頭はそのまま
if CONFIG.get("grooveVoxel", 0) > 0:
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree

    tmp = bpy.data.meshes.new("groove")
    tmp.from_pydata(P.tolist(), [], [tuple(f.vertices) for f in mesh.polygons])
    tobj = bpy.data.objects.new("groove", tmp)
    bpy.context.scene.collection.objects.link(tobj)
    rm = tobj.modifiers.new("r", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = CONFIG["grooveVoxel"]
    dg = bpy.context.evaluated_depsgraph_get()
    bvh = BVHTree.FromObject(tobj, dg)
    near = np.array([bvh.find_nearest(Vector(p))[0] for p in P])
    dist = np.linalg.norm(near - P, axis=1)
    g = smoothstep((dist - CONFIG.get("grooveMin", 0.0006)) / 0.0008) * (1 - fine)
    g = np.clip(smooth_field(g[:, None], 4, keep=0.5)[:, 0] * 1.6, 0, 1) * (1 - fine)
    P = P + (near - P) * g[:, None]
    for _ in range(int(CONFIG.get("grooveSmooth", 20))):
        P = smooth_field(P, 1, keep=0.5, mask=g)
        P = P + (smooth_field(P, 1, keep=0.5, mask=g) - P) * (-1.04)
    # 溝の底の折り返った三角形（周りと法線が逆）の点は、周りの点の平均へ（形を残すならしでは折り返しが残る）
    tri = np.array([tuple(f.vertices) for f in mesh.polygons if len(f.vertices) == 3])
    for _ in range(3):
        fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
        vn = np.zeros_like(P)
        for k in range(3):
            np.add.at(vn, tri[:, k], fn)
        vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
        fu = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
        bad_f = np.zeros(len(tri), bool)
        for k in range(3):
            bad_f |= (fu * vn[tri[:, k]]).sum(1) < 0.5
        bad = np.zeros(n_v)
        bad[tri[bad_f].ravel()] = 1
        bad = np.clip(smooth_field(bad[:, None], 2, keep=0.0)[:, 0] * 3, 0, 1) * (g > 0.05)
        P = smooth_field(P, 6, keep=0.0, mask=bad)
    print("BUILD groove folds", int(bad_f.sum()))
    bpy.data.objects.remove(tobj, do_unlink=True)
    bpy.data.meshes.remove(tmp)
    print("BUILD groove", int((g > 0.5).sum()), "max", round(float(dist[fine < 0.5].max()) * 1000, 1), "mm")


if CONFIG["scalpSmooth"] > 0:
    hv = np.nonzero(weight_of(["head"]) > 0.5)[0]
    head_mid = 0.5 * (P[hv].min(0) + P[hv].max(0))
    scalp = weight_of(["head"]) * smoothstep((P[:, 2] - (EYE["z"] + EYE["b"] * 0.6)) / CONFIG.get("scalpBlend", 0.01))
    # 耳（横に出ている所）は除く
    ear = smoothstep((np.abs(P[:, 0]) - CONFIG.get("earX", 0.07)) / 0.006) * smoothstep((EYE["z"] + 0.05 - P[:, 2]) / 0.01) * smoothstep((P[:, 1] - head_mid[1] + 0.03) / 0.01)
    scalp *= 1 - ear
    # 生え際の段は面が重なっていて、ならしでは消えない。頭の中心からの半径を向きでならした滑らかな頭へ寄せる
    center = np.array([0.0, float(head_mid[1]), EYE["z"] + 0.02])
    sel = np.nonzero(scalp > 0.01)[0]
    v = P[sel] - center
    r = np.linalg.norm(v, axis=1)
    d = v / r[:, None]
    ref = np.nonzero(scalp > 0.01)[0]
    dr = (P[ref] - center) / np.linalg.norm(P[ref] - center, axis=1)[:, None]
    rr = np.linalg.norm(P[ref] - center, axis=1)
    smooth_r = np.empty(len(sel))
    for i0 in range(0, len(sel), 800):
        cosang = np.clip(d[i0 : i0 + 800] @ dr.T, -1, 1)
        w = np.exp(-((1 - cosang) / CONFIG.get("scalpKernel", 0.02)))
        smooth_r[i0 : i0 + 800] = (w @ rr) / w.sum(1)
    m = scalp[sel]
    P[sel] = center + d * (r + (smooth_r - r) * m)[:, None]
    print("BUILD scalp", len(sel), "moved max", round(float(np.abs(smooth_r - r).max()) * 1000, 2), "mm", "center", np.round(center, 3).tolist())
    for _ in range(CONFIG["scalpSmooth"]):
        P = smooth_field(P, 1, keep=0.5, mask=scalp)
        P = P + (smooth_field(P, 1, keep=0.5, mask=scalp) - P) * (-1.04)


def vertex_normals(points):
    mesh.vertices.foreach_set("co", points.astype(np.float32).ravel())
    mesh.update()
    nb_ = np.empty(len(points) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("normal", nb_)
    return nb_.reshape(-1, 3).astype(np.float64)


debug_move("band")
# ---- 目のくぼみ（開いた目を形に入れる。閉じる・半目などはモーフで埋める） ----
NB = vertex_normals(P)
face_front = ((NB[:, 1] < -0.2) & (P[:, 1] < -0.05) & (P[:, 2] > CONFIG.get("faceZmin", 1.33)) & (weight_of(["head"]) > 0.5)).astype(float)


def eye_uv(sx):
    u = (P[:, 0] * sx - EYE["x"]) / EYE["a"]
    v = (P[:, 2] - EYE["z"]) / EYE["b"]
    return u, v - 0.12 * u  # 目尻を少し上げる


def eye_inside(sx, grow=1.0):
    u, v = eye_uv(sx)
    r = np.sqrt(u * u + v * v) / grow
    return (1 - smoothstep((r - 0.78) / 0.3)) * face_front, r


EYE_DEPTH = 0.0026
eye_carve = np.zeros(n_v)
for sx in (1, -1):
    inside, r = eye_inside(sx)
    eye_carve += EYE_DEPTH * inside * (1 - 0.35 * np.clip(r, 0, 1) ** 2)
P = P - NB * eye_carve[:, None]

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

# ---- 足指のボーン（5 本 × 2 関節。VRM に無いので leftToe1Proximal… 1 が親指） ----
deg_ = np.bincount(edges.ravel(), minlength=n_v)
order_e = np.argsort(np.concatenate([edges[:, 0], edges[:, 1]]))
nbr_all = np.concatenate([edges[:, 1], edges[:, 0]])[order_e]
nbr_off = np.concatenate([[0], np.cumsum(deg_)])


def components(sel):
    seen = np.zeros(n_v, dtype=bool)
    out = []
    for i in np.nonzero(sel)[0]:
        if seen[i]:
            continue
        stack = [i]
        seen[i] = True
        comp = []
        while stack:
            c = stack.pop()
            comp.append(c)
            for j in nbr_all[nbr_off[c] : nbr_off[c + 1]]:
                if sel[j] and not seen[j]:
                    seen[j] = True
                    stack.append(j)
        out.append(np.array(comp))
    return [c for c in out if len(c) >= 6]


mesh.calc_loop_triangles()
tri_data = mesh.loop_triangles
TOE_NAMES = []
toe_weights = []
for side, s_ in (("left", 1.0), ("right", -1.0)):
    jt, jf = NAMES.index(f"{side}Toes"), NAMES.index(f"{side}Foot")
    foot_sel = (W[:, jt] + W[:, jf] > 0.5) & (P[:, 2] < 0.07) & (P[:, 0] * s_ > 0)
    ball = heads[f"{side}Toes"]
    idx_f = np.nonzero(foot_sel)[0]
    # 上から見た足の高さ（レイ）で、横に並ぶ山（指の背）を探す。指どうしはつながっているので溝で分ける
    tri_idx = np.array([list(t.vertices) for t in tri_data])
    bvh = BVHTree.FromPolygons([tuple(map(float, q)) for q in P], tri_idx.tolist())
    front = float(P[idx_f, 1].min())
    x0, x1 = float(P[idx_f, 0].min()), float(P[idx_f, 0].max())
    if s_ < 0:
        x0, x1 = x1, x0
    xs_ = np.linspace(x0, x1, int(abs(x1 - x0) / 0.0005))

    def ridge_row(y):
        z = np.array([
            (lambda h: h[0].z if h[0] is not None else 0.0)(bvh.ray_cast(Vector((float(x), float(y), 0.2)), Vector((0, 0, -1))))
            for x in xs_
        ])
        z = np.convolve(np.pad(z, 2, mode="edge"), np.ones(5) / 5, mode="valid")
        peaks = []
        for i in range(2, len(z) - 2):
            if z[i] > 0.004 and z[i] >= z[i - 1] and z[i] >= z[i + 1]:
                lo_l = z[max(0, i - 14) : i].min()
                lo_r = z[i + 1 : i + 15].min()
                if z[i] - max(lo_l, lo_r) > 0.0006:
                    peaks.append(i)
        merged = []
        for i in peaks:
            if merged and abs(xs_[i] - xs_[merged[-1]]) < 0.004:
                if z[i] > z[merged[-1]]:
                    merged[-1] = i
            else:
                merged.append(i)
        return [float(xs_[i]) for i in merged]

    rows = [(dy, ridge_row(front + dy)) for dy in np.arange(0.006, 0.066, 0.002)]
    if DEBUG_TOES:
        print("BUILD toe-rows", side, [(round(float(dy), 3), [round(x * 1000) for x in r]) for dy, r in rows if 0.012 <= dy <= 0.04])
    # 列ごとの山をまとめる（小指は背が低く短いので、後ろの列にしか出ない）
    hits = sorted((x, dy) for dy, r in rows for x in r)
    clusters = []
    for x, dy in hits:
        if clusters and abs(x - clusters[-1][-1][0]) < 0.005:
            clusters[-1].append((x, dy))
        else:
            clusters.append([(x, dy)])
    clusters = [c for c in clusters if len(c) >= 2] if sum(len(c) >= 2 for c in clusters) >= 5 else clusters
    clusters = sorted(sorted(clusters, key=len, reverse=True)[:5], key=lambda c: abs(c[0][0]))
    if len(clusters) == 4:
        # 小指の背が低くて山が出ないときは、隣の指の間隔から外側に置く
        x3 = np.mean([h[0] for h in clusters[2]])
        x4 = np.mean([h[0] for h in clusters[3]])
        dy4 = max(h[1] for h in clusters[3])
        clusters.append([(x4 + (x4 - x3) * 0.9, dy4), (x4 + (x4 - x3) * 0.9, dy4 + 0.004)])
        print("BUILD toes little guessed", side)
    if len(clusters) < 5:
        print("BUILD toes not found", side, len(clusters))
        continue
    axes_in = []
    for c in clusters:
        xs_c = np.array([h[0] for h in c])
        ys_c = np.array([front + h[1] for h in c])
        if ys_c.max() - ys_c.min() > 0.004:
            slope = np.polyfit(ys_c, xs_c, 1)[0]
        else:
            slope = 0.0
        pb = np.array([xs_c.mean(), ys_c.mean(), 0.0])
        dirn = np.array([-slope, -1.0, 0.0])
        dirn /= np.linalg.norm(dirn)
        # 先へたどって、面が無くなる所が指先
        q = pb.copy()
        for _ in range(200):
            nq = q + dirn * 0.0005
            h = bvh.ray_cast(Vector((float(nq[0]), float(nq[1]), 0.2)), Vector((0, 0, -1)))
            if h[0] is None or h[0].z < 0.004:
                break
            q = nq
        h = bvh.ray_cast(Vector((float(q[0]), float(q[1]), 0.2)), Vector((0, 0, -1)))
        q[2] = h[0].z * 0.5 if h[0] is not None else 0.01
        axes_in.append((q, dirn))
    order_k = sorted(range(5), key=lambda k: abs(axes_in[k][0][0]))
    axes_in = [axes_in[k] for k in order_k]
    foot_len = float(P[idx_f, 1].max() - P[idx_f, 1].min())
    lengths = np.array([0.034, 0.027, 0.025, 0.022, 0.019]) * foot_len / 0.23
    axes = []
    for k, (tip, dirn) in enumerate(axes_in):
        tip = tip.copy()
        prox = tip - dirn * lengths[k]
        mid = tip - dirn * lengths[k] * (0.5 if k == 0 else 0.55)
        # 関節の高さは、その位置の指の厚みの真ん中
        for q in (prox, mid):
            near = idx_f[np.linalg.norm(P[idx_f][:, :2] - q[:2], axis=1) < 0.004]
            if len(near):
                q[2] = 0.5 * (P[near, 2].min() + P[near, 2].max())
        names = [f"{side}Toe{k + 1}Proximal", f"{side}Toe{k + 1}Distal", f"{side}Toe{k + 1}Tip"]
        heads[names[0]], heads[names[1]], heads[names[2]] = prox, mid, tip - dirn * 0.002
        parents[names[0]], parents[names[1]], parents[names[2]] = f"{side}Toes", names[0], names[1]
        TOE_NAMES += names[:2]
        axes.append((prox, tip, mid, names))
    # 点ごとに一番近い指の軸（付け根 → 先）へ
    pts = P[idx_f]
    dists, us = [], []
    for prox, tip, mid, names in axes:
        seg = tip - prox
        L2 = seg @ seg
        u = (pts - prox) @ seg / L2
        closest = prox + np.clip(u, 0, 1)[:, None] * seg
        dists.append(np.linalg.norm((pts - closest)[:, :2], axis=1))
        us.append(u)
    dists, us = np.array(dists), np.array(us)
    near = np.argmin(dists, axis=0)
    for k, (prox, tip, mid, names) in enumerate(axes):
        sel = (near == k) & (dists[k] < 0.012)
        u = us[k, sel]
        a = smoothstep((u + 0.12) / 0.32)
        um = float((mid - prox) @ (tip - prox) / ((tip - prox) @ (tip - prox)))
        wd = smoothstep((u - (um - 0.1)) / 0.2)
        keep = a > 0
        toe_weights.append((idx_f[sel][keep], names[0], names[1], a[keep], (1 - wd)[keep], wd[keep]))
    print("BUILD toes", side, [int((near == k).sum()) for k in range(5)])
NAMES += TOE_NAMES
W = np.concatenate([W, np.zeros((n_v, len(TOE_NAMES)))], axis=1)
for idx, pn, dn, a, wp, wd in toe_weights:
    W[idx] *= (1 - a)[:, None]
    W[idx, NAMES.index(pn)] += a * wp
    W[idx, NAMES.index(dn)] += a * wd

# ---- 指の重みを指の軸に沿って作り直す（Tripo の重みは付け根に寄っていて、中・先の関節が曲がらない） ----
for side in ("left", "right"):
    for f in FINGERS:
        parts = ["Metacarpal", "Proximal", "Distal"] if f == "Thumb" else ["Proximal", "Intermediate", "Distal"]
        chain = [f"{side}{f}{q}" for q in parts]
        cols = [NAMES.index(c) for c in chain]
        joints = [heads[c] for c in chain] + [heads[f"{side}{f}Tip"]]
        F = W[:, cols].sum(1)
        sel = np.nonzero(F > 0.02)[0]
        seg_len = [np.linalg.norm(joints[i + 1] - joints[i]) for i in range(3)]
        J = np.concatenate([[0.0], np.cumsum(seg_len)])
        # 折れ線への射影（弧長）
        best_d = np.full(len(sel), np.inf)
        arc = np.zeros(len(sel))
        for i in range(3):
            a0, a1 = joints[i], joints[i + 1]
            sv = a1 - a0
            t = np.clip((P[sel] - a0) @ sv / (sv @ sv), 0 if i else -0.6, 1 if i < 2 else 1.3)
            dd = np.linalg.norm(P[sel] - (a0 + t[:, None] * sv), axis=1)
            better = dd < best_d
            best_d[better] = dd[better]
            arc[better] = J[i] + t[better] * seg_len[i]
        delta = 0.22 * min(seg_len)
        w = np.zeros((len(sel), 3))
        for k in range(3):
            lo = smoothstep((arc - (J[k] - delta)) / (2 * delta)) if k else np.ones(len(sel))
            hi = smoothstep((arc - (J[k + 1] - delta)) / (2 * delta)) if k < 2 else np.zeros(len(sel))
            w[:, k] = lo - hi
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        W[np.ix_(sel, cols)] = F[sel, None] * w

# ---- 舌（口の中の別の島。頭の重み。舌出しはモーフ） ----
near_mouth = (np.abs(P[:, 0]) < 0.004) & (np.abs(P[:, 2] - MOUTH["z"]) < 0.003) & (P[:, 1] < -0.05)
mouth_y = float(P[near_mouth, 1].min())
TONGUE_LEN, TONGUE_W, TONGUE_T = 0.036, 0.0095, 0.0042
tongue_tip = np.array([0.0, mouth_y + 0.009, MOUTH["z"] - 0.003])
tongue_root = tongue_tip + np.array([0.0, TONGUE_LEN, -0.006])
bm = bmesh.new()
bm.from_mesh(mesh)
n_before = len(bm.verts)
bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1.0)
bm.to_mesh(mesh)
bm.free()
mesh.update()
n_t = len(mesh.vertices) - n_before
uv_co = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", uv_co)
S_ = uv_co.reshape(-1, 3)[n_before:].astype(np.float64)
# 球 → 平たい舌（先は丸く、上の真ん中に浅い溝）
along = (S_[:, 1] + 1) / 2  # 0 先 〜 1 根元
width = TONGUE_W * (0.75 + 0.25 * np.sqrt(np.clip(along * 3, 0, 1)))
T_ = np.stack(
    [
        S_[:, 0] * width,
        tongue_tip[1] + along * TONGUE_LEN,
        tongue_tip[2] + along * (tongue_root[2] - tongue_tip[2]) + S_[:, 2] * TONGUE_T * (1 - 0.35 * np.exp(-((S_[:, 0] / 0.35) ** 2)) * (S_[:, 2] > 0)),
    ],
    1,
)
P = np.concatenate([P, T_])
W = np.concatenate([W, np.zeros((n_t, len(NAMES)))])
W[n_v:, NAMES.index("head")] = 1
tongue_along = np.concatenate([np.full(n_v, -1.0), along])
n_v = len(P)
edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
mesh.edges.foreach_get("vertices", edges)
edges = edges.reshape(-1, 2)
is_tongue = tongue_along >= 0
print("BUILD tongue verts", n_t, "mouth_y", round(mouth_y, 4))

# ---- 膝のボーンを脚の断面の前後の真ん中へ（Tripo のリグは前へずれることがあり、深く曲げると膝の前が潰れる） ----
for side, s_ in (("left", 1.0), ("right", -1.0)):
    k = side + "LowerLeg"
    kh = heads[k]
    sl = (np.abs(P[:, 2] - kh[2]) < 0.006) & (np.abs(P[:, 0] - kh[0]) < 0.09) & (P[:, 0] * s_ > 0)
    if sl.sum() > 20:
        y0, y1 = P[sl, 1].min(), P[sl, 1].max()
        ny = y0 + (y1 - y0) * CONFIG.get("kneeDepth", 0.5)
        dy = ny - kh[1]
        heads[k] = kh + np.array([0.0, dy, 0.0])
        print("BUILD knee", side, round(float(dy) * 1000, 1), "mm")

# ---- 胴の重みを背骨に沿ってなめらかに作り直す ----
# Tripo の重みは腰・背骨・胸の境目がまだらで、前屈・座るで胸や腹がくしゃっと潰れる。
# 胴（hips〜neck）の分の合計はそのままに、高さだけで決まる区分線形（隣の骨の真ん中どうしを結ぶ）に配り直し、
# 腕・脚・頭との境目は少しならす。torsoRemap: false で前のまま
if CONFIG.get("torsoRemap", True):
    t_chain = [k for k in ("hips", "spine", "chest", "upperChest", "neck") if k in NAMES]
    t_cols = [NAMES.index(k) for k in t_chain]
    zj = [heads[k][2] for k in t_chain] + [heads["head"][2]]
    mids = [(zj[i] + zj[i + 1]) / 2 for i in range(len(t_chain))]
    # 腰は脚の付け根の少し上まで、首は頭の付け根まで
    # 太ももの重みは脚の付け根より上（腹・腰）へ広げない（座ると腹に斜めの線が出る）。上の分は腰へ
    if CONFIG.get("upLegCut", 0.0) > 0:
        for side in ("left", "right"):
            cu = NAMES.index(side + "UpperLeg")
            j0, j1 = heads[side + "UpperLeg"], heads[side + "LowerLeg"]
            L = np.linalg.norm(j1 - j0)
            f = smoothstep((j0[2] + CONFIG["upLegCut"] * L - P[:, 2]) / (0.12 * L) + 0.5)
            moved = W[:, cu] * (1 - f)
            W[:, cu] -= moved
            W[:, NAMES.index("hips")] += moved
    T = W[:, t_cols].sum(1)
    Wt = np.stack([np.interp(P[:, 2], mids, np.eye(len(t_chain))[i]) for i in range(len(t_chain))], 1)
    W[:, t_cols] = T[:, None] * Wt
    limb = [NAMES.index(k) for k in NAMES if k.startswith(("left", "right")) and any(
        k.endswith(s) for s in ("Shoulder", "UpperArm", "UpperLeg"))]
    keep_cols = t_cols + limb + [NAMES.index("head")]
    mask = (T > 0.02).astype(np.float64)
    sub = W[:, keep_cols]
    other = W.sum(1) - sub.sum(1)
    sub = smooth_field(sub, int(CONFIG.get("torsoSmooth", 12)), keep=0.5, mask=mask * (other < 0.02))
    W[:, keep_cols] = sub
    W /= W.sum(1, keepdims=True)
    # 膝・肘: 上と下の骨の分けを関節の前後の短い区間でなめらかに（Tripo の重みは膝の上下でまだら）
    for side in ("left", "right"):
        for a_, b_, c_ in (("UpperLeg", "LowerLeg", "Foot"), ("UpperArm", "LowerArm", "Hand")):
            ca, cb = NAMES.index(side + a_), NAMES.index(side + b_)
            j0, j1, j2 = heads[side + a_], heads[side + b_], heads[side + c_]
            F = W[:, ca] + W[:, cb]
            sel = np.nonzero(F > 0.02)[0]
            axis = (j2 - j0) / np.linalg.norm(j2 - j0)
            t = (P[sel] - j1) @ axis
            delta = CONFIG.get("jointBlend", 0.13) * np.linalg.norm(j2 - j1)
            wb = smoothstep((t + delta) / (2 * delta))
            W[sel, ca] = F[sel] * (1 - wb)
            W[sel, cb] = F[sel] * wb
    print("BUILD torso remap", int((T > 0.02).sum()), [round(float(z), 3) for z in mids])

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
def std_of(k):
    if k in STD:
        return np.array(STD[k])
    side = "left" if k.startswith("left") else "right"
    return np.array(STD[f"{side}Toes"]) + to_three(heads[k]) - to_three(heads[f"{side}Toes"])


std = np.stack([std_of(k) for k in NAMES])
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
    morphs[name][is_tongue] = 0

# ---- 表情のモーフ（Blender の座標で作って three.js の座標へ）。目は左右別 ----
NB = vertex_normals(P)
face_front = np.concatenate([face_front, np.zeros(n_v - len(face_front))])
eye_carve = np.concatenate([eye_carve, np.zeros(n_v - len(eye_carve))])
up = np.array([0.0, 0.0, 1.0])
expr = {}
for sx, tag in ((1, "L"), (-1, "R")):
    inside, r = eye_inside(sx)
    inside = np.concatenate([inside, np.zeros(n_v - len(inside))])
    u, v = eye_uv(sx)
    pad = n_v - len(u)
    u = np.concatenate([u, np.zeros(pad)])
    v = np.concatenate([v, np.full(pad, 9.0)])
    ins_wide, _ = eye_inside(sx, 1.12)
    ins_wide = np.concatenate([ins_wide, np.zeros(pad)])
    mine = eye_carve * (np.sign(P[:, 0]) == sx)
    fill = NB * mine[:, None]
    near_u = 1 - smoothstep((np.abs(u) - 0.95) / 0.2)

    def crease(line, depth=0.0007, w=0.09):
        return -NB * (depth * np.exp(-(((v - line) / w) ** 2)) * near_u * face_front)[:, None]

    # 閉じる: くぼみを埋めて、少しふくらんだまぶた + 下向きの弧の線
    expr[f"eyeBlink{tag}"] = fill + NB * (0.0004 * inside)[:, None] + crease(-0.18 - 0.22 * (1 - u * u))
    # 半目: 上半分を埋める（まぶたの縁が段になる）
    expr[f"eyeHalf{tag}"] = fill * smoothstep((v - 0.0) / 0.12)[:, None]
    # ジト目: 上を水平に深く下ろし、下まぶたも少し上げる
    jito = np.maximum(smoothstep((v + 0.22) / 0.08), smoothstep((-0.62 - v) / 0.1))
    expr[f"eyeJito{tag}"] = fill * jito[:, None]
    # 驚き: くぼみを大きく深く + 眉のあたりを上へ
    brow = np.exp(-(((v - 1.8) / 0.7) ** 2) - (u / 1.4) ** 2) * face_front
    expr[f"eyeSurprise{tag}"] = -NB * (0.0012 * ins_wide)[:, None] + up * (0.0022 * brow)[:, None]
    # 笑顔の目: 埋めて上向きの弧の線、頬を上げる
    cheek = np.exp(-(((v + 1.9) / 0.8) ** 2) - ((u - 0.1) / 1.1) ** 2) * face_front
    expr[f"eyeSmile{tag}"] = (
        fill
        + crease(-0.3 + 0.45 * (1 - u * u), 0.0008)
        + up * (0.0016 * cheek)[:, None]
        + NB * (0.0007 * cheek)[:, None]
    )

# 口: 顎を下げ（下の唇から顎まで）、唇の間の面を奥へ。幅・唇の突き出しで あ・お・すぼめ
X_, Z_ = P[:, 0], P[:, 2]
mouth_face = face_front * (np.abs(X_) < 0.07)


jaw_region = (
    (weight_of(["head"]) > 0.3)
    * smoothstep((mouth_y + 0.06 - P[:, 1]) / 0.04)
    * (np.abs(X_) < 0.075)
    * (~is_tongue)
)


def mouth(drop, width=1.0, depth=0.0, protrude=0.0, smile=0.0):
    d = np.zeros((n_v, 3))
    t = smoothstep((MOUTH["z"] + 0.0015 - Z_) / 0.0045)
    lat = np.exp(-((X_ / 0.05) ** 2))
    chin = smoothstep((Z_ - 1.335) / 0.03)
    jaw = t * lat * chin * jaw_region
    d[:, 2] -= drop * jaw
    d[:, 1] += drop * 0.3 * jaw
    gm = np.exp(-((X_ / 0.024) ** 2) - ((Z_ - MOUTH["z"]) / 0.012) ** 2) * mouth_face
    d[:, 0] += X_ * (width - 1) * gm
    gap = smoothstep(t / 0.18) * smoothstep((1 - t) / 0.18)
    wmask = 1 - smoothstep((np.abs(X_) / MOUTH["a"] - 0.75 * width) / (0.4 * width))
    d -= NB * (depth * gap * wmask * mouth_face)[:, None]
    lips = np.exp(-((X_ / (0.016 * width)) ** 2) - ((Z_ - MOUTH["z"]) / 0.007) ** 2) * mouth_face
    d[:, 1] -= protrude * lips
    corner = np.exp(-(((np.abs(X_) - MOUTH["a"]) / 0.006) ** 2) - ((Z_ - MOUTH["z"]) / 0.005) ** 2) * mouth_face
    d[:, 2] += smile * corner
    d[:, 1] += smile * 0.5 * corner
    d[:, 0] += np.sign(X_) * smile * 0.3 * corner
    # 舌は顎について下がる
    d[is_tongue, 2] -= drop * 0.55
    return d


expr["mouthSmile"] = mouth(0.0, 1.06, 0.0, 0.0, 0.0024)
expr["mouthOpenSmall"] = mouth(0.0035, 0.95, 0.005, 0.0)
expr["mouthOpenWide"] = mouth(0.014, 1.12, 0.014, 0.0)
expr["mouthA"] = mouth(0.009, 1.05, 0.011, 0.0)
expr["mouthO"] = mouth(0.0075, 0.62, 0.009, 0.0022)
expr["mouthPucker"] = mouth(0.0015, 0.45, 0.003, 0.0045)
# 舌: 前へ出す・さらに伸ばす・先を上げる・下げる
s_t = np.clip(tongue_along, 0, 1)
tip_w = (1 - s_t) * is_tongue
for name, dy, dz, power in (
    ("tongueOut", -0.021, -0.005, 1.0),
    ("tongueLong", -0.012, -0.002, 2.0),
    ("tongueUp", 0.0, 0.009, 2.0),
    ("tongueDown", 0.0, -0.010, 2.0),
):
    d = np.zeros((n_v, 3))
    w_ = tip_w**power if power != 1.0 else (0.55 + 0.45 * tip_w) * is_tongue
    d[:, 1] += dy * w_
    d[:, 2] += dz * w_
    expr[name] = d
for name, d in expr.items():
    morphs[name] = to_three(d)
print("BUILD expressions", len(expr))

body.shape_key_add(name="Basis", from_mix=False)
for name, delta in morphs.items():
    key = body.shape_key_add(name=name, from_mix=False)
    key.data.foreach_set("co", to_blender(P3 + delta).astype(np.float32).ravel())
    key.value = 0.0  # Blender 5 は 1 で作るので、書き出す既定の重みも 0 にする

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
# 胸はもう形に入っている（体型の胸 bustOffset と同じとみなす）。three.js が glTF の extras で読む
body["studioBustOffset"] = CONFIG["bustOffset"]
# 頭の大きさ（額より上の真ん中の前後の半径、m）。頭身の違う人形で髪を頭に合わせるのに使う
Ph = P[:n_v]
skull = (np.abs(Ph[:, 0]) < 0.01) & (Ph[:, 2] > EYE["z"] + 2 * EYE["b"]) & (W[:n_v, NAMES.index("head")] > 0.5)
crown = (Ph[:, 2] > EYE["z"] + 2 * EYE["b"]) & (W[:n_v, NAMES.index("head")] > 0.5)
# 前後と左右の半径の大きい方（ちびの頭は横に広い）
body["studioHeadSize"] = float(max((Ph[skull, 1].max() - Ph[skull, 1].min()) / 2, (Ph[crown, 0].max() - Ph[crown, 0].min()) / 2))
# 頭の中心（頭のボーンから、three.js の向き。髪の原点に使う）: 前後は額より上の真ん中、高さは頭の上から半径ぶん下
hc = np.array([0.0, (Ph[skull, 1].max() + Ph[skull, 1].min()) / 2, Ph[skull, 2].max() - (Ph[skull, 1].max() - Ph[skull, 1].min()) / 2])
body["studioHeadCenter"] = [float(x) for x in to_three(hc - heads["head"])]
print("BUILD head size", round(body["studioHeadSize"], 4), "center", [round(x, 4) for x in body["studioHeadCenter"]])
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
out = DIR / f"{CONFIG['name']}.glb"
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
    export_try_sparse_sk=True,
)
print("BUILD glb", out.stat().st_size)
bpy.ops.wm.save_as_mainfile(filepath=str(DIR / f"{CONFIG['name']}.blend"))
