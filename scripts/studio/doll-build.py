"""
デッサン人形の GLB を Blender で作る（doll-sdf.py の続き）。

  blender -b --factory-startup --python scripts/studio/doll-build.py -- <dir> [render]

<dir>/doll-raw.npz（面）と doll-bones.json（ボーン）を読み、
面を軽くし（左右対称に間引く）、VRM と同じ名前のボーン・重み・体型のモーフを付けて
<dir>/studio-doll.glb に書き出す。render を付けると見た目の確認の画像も描く。

モーフ（shape key）の名前は studio-doll.client.ts と合わせる:
  bust（胸）, female（女性寄り）, male（男性寄り）, muscle（筋肉）, fat（肉づき）, youth（幼さ）
長さ・幅（身長・頭・腕脚・肩幅・ウエスト・腰）は three.js 側でボーンごとに伸ばすので、ここでは作らない。
"""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
DIR = Path(args[0] if args else ".")
DO_RENDER = "render" in args
TARGET_FACES = 14000

raw = np.load(DIR / "doll-raw.npz")
spec = json.loads((DIR / "doll-bones.json").read_text())
BONES = {k: np.array(p) for k, p in spec["bones"].items()}
PARENTS = spec["parents"]


def to_blender(p):
    """three.js（Y 上、+Z 前）→ Blender（Z 上、-Y 前）"""
    p = np.asarray(p, dtype=np.float64)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], axis=-1)


def to_three(p):
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], axis=-1)


bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- 面 ----
verts = to_blender(raw["verts"])
faces = raw["faces"]
mesh = bpy.data.meshes.new("StudioDoll")
mesh.vertices.add(len(verts))
mesh.vertices.foreach_set("co", verts.astype(np.float32).ravel())
mesh.loops.add(faces.size)
mesh.loops.foreach_set("vertex_index", faces.ravel())
mesh.polygons.add(len(faces))
mesh.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3))
mesh.polygons.foreach_set("loop_total", np.full(len(faces), 3))
mesh.update(calc_edges=True)
mesh.validate()
obj = bpy.data.objects.new("StudioDoll", mesh)
bpy.context.scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0002)
bpy.ops.object.mode_set(mode="OBJECT")

# 間引く前に、マーチングキューブの細かい段をならす
sm = obj.modifiers.new("sm", "SMOOTH")
sm.factor = 0.5
sm.iterations = 3
bpy.ops.object.modifier_apply(modifier="sm")
# 一度に間引くと細い三角形が残るので、2 回に分ける（間で三角形を整える）
dec = obj.modifiers.new("dec", "DECIMATE")
dec.ratio = 0.03
dec.use_symmetry = True
dec.symmetry_axis = "X"
bpy.ops.object.modifier_apply(modifier="dec")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.beautify_fill()
bpy.ops.object.mode_set(mode="OBJECT")
# 2 回目は体だけ間引く（手は指の曲げで伸びるので細かく残す）
nv1 = len(mesh.vertices)
co1 = np.empty(nv1 * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", co1)
body_group = obj.vertex_groups.new(name="decimate")
body_idx = np.nonzero(np.abs(co1.reshape(-1, 3)[:, 0]) < 0.7152 + 0.005)[0]
body_group.add(body_idx.tolist(), 1.0, "REPLACE")
hand_faces = 0
dec = obj.modifiers.new("dec", "DECIMATE")
dec.ratio = TARGET_FACES / len(mesh.polygons)
dec.use_symmetry = True
dec.symmetry_axis = "X"
dec.vertex_group = "decimate"
# 群れ（体）の点だけ間引く（重み 0 の手はそのまま）
bpy.ops.object.modifier_apply(modifier="dec")
obj.vertex_groups.remove(obj.vertex_groups["decimate"])
nv2 = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", nv2)
print("HAND VERTS", int((np.abs(nv2.reshape(-1, 3)[:, 0]) > 0.72).sum()), "OF", len(mesh.vertices))
if len(mesh.polygons) > TARGET_FACES * 1.3:
    # 手が多すぎたら、全体をもう少し
    dec = obj.modifiers.new("dec", "DECIMATE")
    dec.ratio = TARGET_FACES / len(mesh.polygons)
    dec.use_symmetry = True
    dec.symmetry_axis = "X"
    bpy.ops.object.modifier_apply(modifier="dec")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.beautify_fill()
bpy.ops.mesh.dissolve_degenerate(threshold=0.0004)
bpy.ops.mesh.delete_loose()
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")
def report(label):
    c = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", c)
    c = c.reshape(-1, 3)
    print("STAGE", label, round(float(np.abs(c[:, 0]).max()), 3), round(float(c[:, 2].max()), 3))


report("decimated")
# 体のでこぼこ（間引きの跡）をならす。手・顔は形が細かいので弱く
n0 = len(mesh.vertices)
co0 = np.empty(n0 * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", co0)
co0 = co0.reshape(-1, 3)
wrist0 = 0.7152
smooth_group = obj.vertex_groups.new(name="smooth")
ax0 = np.abs(co0[:, 0])
weight0 = np.clip((wrist0 - 0.01 - ax0) / 0.04, 0, 1)
# 顔（頭の前の下半分）と足の先
face0 = (co0[:, 2] > 1.38) & (co0[:, 2] < 1.53) & (co0[:, 1] < -0.04)
weight0[face0] *= 0.3
for i, w in enumerate(weight0):
    if w > 0:
        smooth_group.add([i], float(w), "REPLACE")
sm = obj.modifiers.new("sm", "LAPLACIANSMOOTH")
sm.lambda_factor = 0.4
sm.iterations = 6
# 体積を保つ設定は全体を大きくする（手がボーンからずれる）ので使わない
sm.use_volume_preserve = False
sm.vertex_group = "smooth"
bpy.ops.object.modifier_apply(modifier="sm")
obj.vertex_groups.remove(obj.vertex_groups["smooth"])
report("laplacian")


def unfold(rounds=4):
    """間引きでできた折れ（隣と逆を向く三角形）の周りをならしてほどく"""
    import bmesh

    for _ in range(rounds):
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bad = set()
        for f in bm.faces:
            ns = [g.normal for e in f.edges for g in e.link_faces if g is not f]
            if ns and f.normal.dot(sum(ns, f.normal * 0).normalized()) < 0.0:
                for v in f.verts:
                    bad.add(v.index)
                    for e in v.link_edges:
                        bad.add(e.other_vert(v).index)
        bm.free()
        print("FOLDS", len(bad))
        if not bad:
            return
        for v in mesh.vertices:
            v.select = v.index in bad
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="VERT")
        bpy.ops.mesh.vertices_smooth(factor=0.8, repeat=6)
        bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.object.mode_set(mode="OBJECT")


bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="DESELECT")
bpy.ops.object.mode_set(mode="OBJECT")
unfold()
for poly in mesh.polygons:
    poly.use_smooth = True
print("FACES", len(mesh.polygons), "VERTS", len(mesh.vertices))

# ---- 点・法線（three.js の座標で計算する） ----
n_v = len(mesh.vertices)
co = np.empty(n_v * 3, dtype=np.float32)
mesh.vertices.foreach_get("co", co)
P = to_three(co.reshape(-1, 3).astype(np.float64))
nb = np.empty(n_v * 3, dtype=np.float32)
mesh.vertices.foreach_get("normal", nb)
N = to_three(nb.reshape(-1, 3).astype(np.float64))
X, Y, Z = P[:, 0], P[:, 1], P[:, 2]
S = np.sign(X)

edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
mesh.edges.foreach_get("vertices", edges)
edges = edges.reshape(-1, 2)


def smooth_field(values, iterations, keep=0.5):
    """面のつながりで値をならす（values: [n_v, k]）"""
    deg = np.bincount(edges.ravel(), minlength=n_v).astype(np.float64)[:, None]
    for _ in range(iterations):
        acc = np.zeros_like(values)
        np.add.at(acc, edges[:, 0], values[edges[:, 1]])
        np.add.at(acc, edges[:, 1], values[edges[:, 0]])
        values = keep * values + (1 - keep) * acc / np.maximum(deg, 1)
    return values


# ---- 重み ----
DEFORM = [
    name
    for name in BONES
    if not name.endswith("Tip") and name != "headTop"
]


def tail_of(name):
    children = [c for c, p in PARENTS.items() if p == name]
    for prefer in ("MiddleProximal", "Tip", "Spine", "spine", "chest", "upperChest", "neck", "head", "headTop"):
        for c in children:
            if c.endswith(prefer) or c == prefer:
                return BONES[c]
    for key in ("LowerArm", "Hand", "LowerLeg", "Foot", "Toes", "ToesTip", "UpperArm"):
        for c in children:
            if c.endswith(key):
                return BONES[c]
    if children:
        return BONES[children[0]]
    return BONES[name] + np.array([0, 0.05, 0])


def radius_of(name):
    table = [
        ("Thumb", 0.0095),
        ("Index", 0.008),
        ("Middle", 0.008),
        ("Ring", 0.0076),
        ("Little", 0.0066),
        ("Hand", 0.022),
        ("LowerArm", 0.028),
        ("UpperArm", 0.038),
        ("Shoulder", 0.05),
        ("UpperLeg", 0.065),
        ("LowerLeg", 0.045),
        ("ToesTip", 0.02),
        ("Toes", 0.02),
        ("Foot", 0.03),
    ]
    for key, r in table:
        if name.endswith(key) or key in name:
            return r
    return {"hips": 0.11, "spine": 0.1, "chest": 0.11, "upperChest": 0.11, "neck": 0.045, "head": 0.09}[name]


def segment_distance(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)


wrist_x = abs(BONES["leftHand"][0])
scores = np.full((n_v, len(DEFORM)), np.inf)
for j, name in enumerate(DEFORM):
    a = BONES[name].copy()
    b = tail_of(name).copy()
    if name == "hips":
        a = np.array([0, 0.79, 0.0])
    if name.endswith("UpperLeg"):
        # 骨盤の横が脚について行き過ぎないように、少し下から
        a = a + (b - a) * 0.12
    if name.endswith("Shoulder"):
        a = a + (b - a) * 0.4
    d = segment_distance(P, a, b) / radius_of(name)
    mask = np.ones(n_v, dtype=bool)
    side = 1 if name.startswith("left") else -1 if name.startswith("right") else 0
    if side != 0:
        mask &= S * side > 0
    ax = np.abs(X)
    if name in ("hips", "spine", "chest", "upperChest"):
        mask &= (ax < 0.24) & (Y > 0.72) & (Y < 1.38)
    if name == "neck":
        mask &= (Y > 1.24) & (Y < 1.47)
    if name == "head":
        mask &= Y > 1.36
    if "Arm" in name or "Shoulder" in name:
        mask &= (Y > 1.15) & (ax > 0.06)
    if name.endswith("Hand"):
        mask &= ax > wrist_x - 0.06
    if any(f in name for f in ("Thumb", "Index", "Middle", "Ring", "Little")):
        mask &= ax > wrist_x + 0.025
    if "Leg" in name or "Foot" in name or "Toes" in name:
        mask &= Y < 0.95
    if "Foot" in name or "Toes" in name:
        mask &= Y < 0.14
    if name == "hips":
        # 股の下（太ももの内側）は脚に付ける。腰に残すと脚を上げたときに内ももが突き出る
        d = d + np.clip((0.83 - Y) / 0.025, 0, None) * (np.abs(X) > 0.004)
    scores[mask, j] = d[mask]

best = scores.min(axis=1, keepdims=True)
sigma = 0.35
W = np.exp(-((scores - best) ** 2) / (2 * sigma**2))
W[~np.isfinite(scores)] = 0
# 指どうし・手と指は重みを混ぜにくく（指の間で隣の指が付いて来ないように）
W /= W.sum(axis=1, keepdims=True)
W = smooth_field(W, 10, keep=0.5)
# 手は指ごとに、指に沿った位置で重みを決める（関節の前後 数 mm でなめらかに移す）。
# 距離だけで決めて広くならすと、指の曲げが手のひらに漏れたり、付け根が膜のように伸びる
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


finger_list = ["Thumb", "Index", "Middle", "Ring", "Little"]
for side, sgn in (("left", 1), ("right", -1)):
    rows = np.nonzero((S * sgn > 0) & (np.abs(X) > wrist_x - 0.005))[0]
    if len(rows) == 0:
        continue
    p = P[rows]
    best = np.full(len(rows), np.inf)
    choice = np.zeros(len(rows), dtype=int)
    params = np.zeros(len(rows))
    seg_info = {}
    for fi, finger in enumerate(finger_list):
        parts = ["Metacarpal", "Proximal", "Distal"] if finger == "Thumb" else ["Proximal", "Intermediate", "Distal"]
        names = [f"{side}{finger}{part}" for part in parts]
        joints = [BONES[n] for n in names] + [BONES[f"{side}{finger}Tip"]]
        r = radius_of(names[0])
        dmin = np.full(len(rows), np.inf)
        smin_ = np.zeros(len(rows))
        cum = 0.0
        cums = [0.0]
        for k in range(3):
            a, b = joints[k], joints[k + 1]
            ab = b - a
            L = np.linalg.norm(ab)
            t = ((p - a) @ ab) / (L * L)
            tc = np.clip(t, 0, 1) if k > 0 else np.clip(t, -10, 1)
            d = np.linalg.norm(p - (a + np.clip(t, 0, 1)[:, None] * ab), axis=1)
            sp = cum + tc * L
            better = d < dmin
            dmin = np.where(better, d, dmin)
            smin_ = np.where(better, sp, smin_)
            cum += L
            cums.append(cum)
        score = dmin - r
        better = score < best
        best = np.where(better, score, best)
        choice = np.where(better, fi, choice)
        params = np.where(better, smin_, params)
        seg_info[fi] = (names, cums)
    rw = np.zeros((len(rows), len(DEFORM)))
    for fi in range(len(finger_list)):
        sel = choice == fi
        if not np.any(sel):
            continue
        names, cums = seg_info[fi]
        sp = params[sel]
        # 付け根: 手 → 1 節目（親指は付け根が手首の近くで、ふくらみごと動くので広く）
        w0 = 0.014 if fi == 0 else 0.010
        wf = smoothstep(-w0, w0 * 0.8, sp)
        w1 = smoothstep(cums[1] - 0.004, cums[1] + 0.004, sp)
        w2 = smoothstep(cums[2] - 0.0035, cums[2] + 0.0035, sp)
        idx = [DEFORM.index(n) for n in names]
        sub = np.zeros((sel.sum(), len(DEFORM)))
        sub[:, idx[0]] = wf * (1 - w1)
        sub[:, idx[1]] = wf * w1 * (1 - w2)
        sub[:, idx[2]] = wf * w1 * w2
        # 残り（手の側）は、今までの重みの手・前腕の分
        base = W[rows][sel].copy()
        finger_cols = [DEFORM.index(n) for n in DEFORM if n.startswith(side) and any(f in n for f in finger_list)]
        base[:, finger_cols] = 0
        base /= np.maximum(base.sum(axis=1, keepdims=True), 1e-9)
        sub += base * (1 - wf)[:, None]
        rw[sel] = sub
    W[rows] = rw
W /= W.sum(axis=1, keepdims=True)
# 4 つまで
order = np.argsort(-W, axis=1)
top = order[:, :4]
topw = np.take_along_axis(W, top, axis=1)
topw[topw < 0.02] = 0
topw /= topw.sum(axis=1, keepdims=True)

for name in DEFORM:
    obj.vertex_groups.new(name=name)
for i in range(n_v):
    for k in range(4):
        w = float(topw[i, k])
        if w > 0:
            obj.vertex_groups[int(top[i, k])].add([i], w, "REPLACE")

# ---- モーフ ----


def g(c, r):
    q = (P - np.array(c)) / np.array(r)
    return np.exp(-(q * q).sum(axis=1))


def gs(c, r):
    """左右対称（c の x は左の値）"""
    c = np.array(c)
    return g(c, r) + g(c * np.array([-1, 1, 1]), r)


def band_y(y0, h):
    return np.exp(-(((Y - y0) / h) ** 2))


torso = (np.abs(X) < 0.2).astype(float)
front = np.clip(N[:, 2], 0, 1)
back = np.clip(-N[:, 2], 0, 1)
hand_mask = (np.abs(X) < wrist_x - 0.01).astype(float)
foot_mask = (Y > 0.12).astype(float)
limb_soft = hand_mask * foot_mask


def inflate(amount):
    return N * amount[:, None]


morphs = {}
# 胸（前へ、少し下へ）
bust = gs((0.056, 1.165, 0.07), (0.058, 0.052, 0.07)) * front**0.5
bust = smooth_field(bust[:, None], 4, keep=0.5)[:, 0]
morphs["bust"] = (
    np.array([0, -0.2, 1.0])[None, :] * (0.085 * bust)[:, None]
    + np.stack([S * 0.006 * bust, np.zeros(n_v), np.zeros(n_v)], 1)
    + inflate(0.008 * bust)
)

# 女性寄り: 腰・お尻・太もも、細いウエスト・肩・腕
pelvis_side = gs((0.12, 0.84, -0.01), (0.06, 0.09, 0.1))
f = np.zeros((n_v, 3))
f[:, 0] += S * 0.013 * pelvis_side - X * 0.1 * band_y(1.0, 0.055) * torso
f[:, 2] += -0.014 * gs((0.055, 0.83, -0.075), (0.06, 0.06, 0.05))
f += inflate(0.008 * gs((0.088, 0.72, 0.0), (0.07, 0.12, 0.08)) * foot_mask)
f += inflate(-0.004 * (np.abs(X) > 0.2) * hand_mask * (Y > 1.2))
f += inflate(-0.004 * band_y(1.36, 0.05) * (np.abs(X) < 0.06))
f[:, 0] += -X * 0.06 * band_y(1.27, 0.05) * torso
morphs["female"] = f

# 男性寄り: 厚い胸板・まっすぐな胴・細い腰・太い首と腕・広いあご
m = np.zeros((n_v, 3))
m += inflate(0.009 * gs((0.06, 1.19, 0.075), (0.065, 0.05, 0.04)))
m[:, 0] += X * 0.07 * band_y(1.0, 0.06) * torso - S * 0.01 * pelvis_side
m[:, 2] += 0.008 * gs((0.055, 0.83, -0.075), (0.06, 0.06, 0.05))
m += inflate(0.005 * band_y(1.36, 0.05) * (np.abs(X) < 0.07))
m += inflate(0.004 * (np.abs(X) > 0.2) * hand_mask * (Y > 1.2))
m[:, 0] += S * 0.006 * gs((0.045, 1.43, 0.035), (0.03, 0.03, 0.04))
m[:, 0] += X * 0.05 * band_y(1.27, 0.05) * torso
morphs["male"] = m

# 筋肉
mu = np.zeros(n_v)
mu += 0.012 * gs((0.18, 1.29, 0.0), (0.05, 0.05, 0.05))  # 肩
mu += 0.011 * gs((0.32, 1.31, 0.03), (0.07, 0.03, 0.03))  # 力こぶ
mu += 0.008 * gs((0.32, 1.31, -0.03), (0.08, 0.03, 0.03))  # 二の腕の裏
mu += 0.006 * gs((0.54, 1.315, 0.0), (0.06, 0.03, 0.03)) * hand_mask  # 前腕
mu += 0.013 * gs((0.065, 1.2, 0.075), (0.07, 0.05, 0.04))  # 胸
mu += 0.004 * g((0, 1.0, 0.08), (0.06, 0.08, 0.04))  # 腹
mu += 0.009 * gs((0.1, 1.14, -0.05), (0.04, 0.08, 0.05))  # 背中の横
mu += 0.011 * gs((0.07, 1.335, -0.03), (0.05, 0.03, 0.04))  # 首から肩
mu += 0.013 * gs((0.09, 0.66, 0.05), (0.05, 0.12, 0.04))  # 太ももの前
mu += 0.011 * gs((0.09, 0.32, -0.04), (0.04, 0.08, 0.035))  # ふくらはぎ
mu += 0.008 * gs((0.06, 0.84, -0.08), (0.06, 0.06, 0.04))  # お尻
morphs["muscle"] = inflate(mu)

# 肉づき（ぽっちゃり）
fa = np.zeros((n_v, 3))
belly = g((0, 0.97, 0.07), (0.1, 0.09, 0.08))
fa[:, 2] += 0.05 * belly
fa += inflate(0.012 * torso * band_y(1.0, 0.18))
fa += inflate(0.02 * gs((0.1, 0.95, 0.0), (0.05, 0.06, 0.07)))  # わき腹
fa += inflate(0.016 * gs((0.06, 0.83, -0.07), (0.07, 0.07, 0.05)))  # お尻
fa += inflate(0.022 * gs((0.088, 0.68, 0.0), (0.07, 0.14, 0.08)) * foot_mask)  # 太もも
fa += inflate(0.008 * gs((0.088, 0.3, 0.0), (0.05, 0.12, 0.05)) * foot_mask)  # すね
fa += inflate(0.012 * gs((0.3, 1.3, 0.0), (0.1, 0.04, 0.04)))  # 二の腕
fa += inflate(0.005 * gs((0.55, 1.31, 0.0), (0.08, 0.03, 0.03)) * hand_mask)
fa += inflate(0.01 * g((0, 1.41, 0.04), (0.05, 0.03, 0.04)))  # あご下
fa += inflate(0.006 * gs((0.045, 1.45, 0.05), (0.03, 0.03, 0.03)))  # ほお
fa += inflate(0.008 * gs((0.06, 1.17, 0.07), (0.06, 0.05, 0.05)))  # 胸
fa += inflate(0.008 * band_y(1.36, 0.04) * (np.abs(X) < 0.07))  # 首
morphs["fat"] = fa

# 幼さ（子どもの体つき: 丸いおなか・ほお、くびれが少ない）
yo = np.zeros((n_v, 3))
yo[:, 2] += 0.022 * g((0, 0.96, 0.06), (0.09, 0.09, 0.07))
yo[:, 0] += X * 0.07 * band_y(1.0, 0.07) * torso
yo += inflate(0.008 * gs((0.042, 1.45, 0.055), (0.035, 0.03, 0.03)))
yo += inflate(-0.005 * gs((0.06, 1.2, 0.07), (0.07, 0.05, 0.04)))
yo += inflate(0.003 * limb_soft * (np.abs(X) > 0.2))
morphs["youth"] = yo

# モーフの動きもならす（でこぼこが出ないように）
for name in morphs:
    morphs[name] = smooth_field(morphs[name], 3, keep=0.5)

obj.shape_key_add(name="Basis", from_mix=False)
for name, delta in morphs.items():
    key = obj.shape_key_add(name=name, from_mix=False)
    target = to_blender(P + delta).astype(np.float32).ravel()
    key.data.foreach_set("co", target)
    print("MORPH", name, "max", round(float(np.abs(delta).max()), 4))

# ---- 骨 ----
arm_data = bpy.data.armatures.new("StudioDollArmature")
arm_obj = bpy.data.objects.new("StudioDollArmature", arm_data)
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="EDIT")
edit = {}
for name in BONES:
    eb = arm_data.edit_bones.new(name)
    head = to_blender(BONES[name])
    tail = to_blender(tail_of(name))
    if np.linalg.norm(tail - head) < 0.005:
        tail = head + np.array([0, 0, 0.02])
    eb.head = head.tolist()
    eb.tail = tail.tolist()
    eb.use_deform = name in DEFORM
    edit[name] = eb
for name, parent in PARENTS.items():
    if parent is not None:
        edit[name].parent = edit[parent]
bpy.ops.object.mode_set(mode="OBJECT")

obj.parent = arm_obj
mod = obj.modifiers.new("Armature", "ARMATURE")
mod.object = arm_obj

# ---- 色（マットな明るいベージュ） ----
mat = bpy.data.materials.new("StudioDollSkin")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value = (0.80, 0.74, 0.66, 1)
bsdf.inputs["Roughness"].default_value = 0.62
mesh.materials.append(mat)

out = DIR / "studio-doll.glb"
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
)
print("GLB", out.stat().st_size)
bpy.ops.wm.save_as_mainfile(filepath=str(DIR / "studio-doll.blend"))
