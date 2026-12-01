"""
デッサン人形の顔を作り直す（目・まぶた・まつ毛・眉・口・口の中・舌）。体・手足の作り方とは別に、
できあがった人形の .blend（StudioDoll メッシュ + StudioDollArmature、VRM の骨の名前）に後から当てる。

  blender -b --python scripts/studio/doll-face-v3.py -- <in.blend> <out-dir> [face-config.json]

- 目・口のまわりの面を切り取り、まぶた・唇の面（輪の格子）を張り直す。目の穴の奥に眼球（白目・瞳・
  瞳孔・ハイライトの島。骨 leftEye / rightEye で向きを変える）、口の奥に口の中の袋と舌（骨 tongue1〜3）
- まつ毛（上まぶたの線・目尻のはね・下まぶたの短い線）と眉は顔の上に少し浮かせた帯
- 表情のモーフ（L = 人形の左 = +X）:
  目 eyeBlink / eyeHalf / eyeJito / eyeWink / eyeSmile / eyeSurprise、
  眉 browUp / browDown / browAngry / browSad、
  口 mouthSmile / mouthFrown / mouthOpenSmall / mouthOpenWide / mouthA / mouthO / mouthPucker
  （口を開くモーフは顎・口の中の下半分・舌もいっしょに下げる）
- 色は頂点色（COLOR_0）。肌も肌の色で塗る。three.js は見た目の材質だけで使う（奥行き・骨格・領域には不要）
- 体型のモーフ（bust など）は近い肌の点の値を写す。前の表情のモーフ（eye*/mouth*/tongue*）は捨てる
- <out-dir>/<name>.glb と <name>.blend を書く

face-config.json（無ければ女性 v2 の値）:
  {"name": "...", "eye": {"x", "z", "a", "b"}, "mouth": {"z", "a"}, "eyeRadius", "eyeRecess", "brow": {...}}
  eye.x = 目の中心の横の位置、z = 高さ、a = 目の幅の半分、b = 目の高さの半分（開いた目）。mouth.a = 口の幅の半分
"""

import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

args = sys.argv[sys.argv.index("--") + 1 :]
SRC = Path(args[0])
OUT = Path(args[1])
CFG = {
    "name": "studio-doll-v3f-female",
    "eye": {"x": 0.036, "z": 1.468, "a": 0.021, "b": 0.016},
    "mouth": {"z": 1.395, "a": 0.012},
    "eyeRadius": 0.034,
    "eyeRecess": 0.0006,
    "mouthDepth": 0.026,
    "tongue": {"length": 0.024, "width": 0.0068, "thickness": 0.0024},
}
if len(args) > 2:
    user = json.loads(Path(args[2]).read_text())
    for k, v in user.items():
        if isinstance(v, dict) and isinstance(CFG.get(k), dict):
            CFG[k] = {**CFG[k], **v}
        else:
            CFG[k] = v
E = CFG["eye"]
MO = CFG["mouth"]
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=str(SRC))
body = bpy.data.objects["StudioDoll"]
arm = bpy.data.objects["StudioDollArmature"]
me = body.data
if any(len(p.vertices) != 3 for p in me.polygons):
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.to_mesh(me)
    bm.free()
N0 = len(me.vertices)
P0 = np.zeros(N0 * 3)
me.vertices.foreach_get("co", P0)
P0 = P0.reshape(-1, 3)
T0 = np.zeros(len(me.polygons) * 3, dtype=np.int64)
me.polygons.foreach_get("vertices", T0)
T0 = T0.reshape(-1, 3)
EXPR_RE = re.compile(r"^(eye|mouth|tongue|brow)[A-Z]")
body_keys = {}
for kb in me.shape_keys.key_blocks[1:]:
    if EXPR_RE.match(kb.name):
        continue
    co = np.zeros(N0 * 3)
    kb.data.foreach_get("co", co)
    body_keys[kb.name] = co.reshape(-1, 3) - P0
group_names = [g.name for g in body.vertex_groups]
W0 = np.zeros((N0, len(group_names)), dtype=np.float32)
for v in me.vertices:
    for g in v.groups:
        W0[v.index, g.group] = g.weight
print("FACE in", N0, "verts", len(T0), "tris", "body keys", list(body_keys))

FRONT = lambda P: -P[:, 1]  # noqa: E731  前 = -Y


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


# ---------------- 切り取り ----------------
def eye_uv(P, s):
    return s * (P[:, 0] - s * E["x"]) / E["a"], (P[:, 2] - E["z"]) / E["b"]


def mouth_uv(P):
    return P[:, 0] / MO["a"], (P[:, 2] - MO["z"]) / MO["a"]


front = (P0[:, 1] < -0.035) & (P0[:, 2] > MO["z"] - 0.06)
EYE_CUT = (1.5, 1.4, 1.7, 1.45)  # 外, 内（鼻の側）, 上, 下（目の半径の何倍）
MOUTH_CUT = (2.1, 0.85, 1.25)  # 横, 上, 下（口の幅の半分の何倍）


def in_eye_cut(P, s, grow=1.0):
    u, v = eye_uv(P, s)
    ru = np.where(u > 0, EYE_CUT[0], EYE_CUT[1]) * grow
    rv = np.where(v > 0, EYE_CUT[2], EYE_CUT[3]) * grow
    return (u / ru) ** 2 + (v / rv) ** 2 < 1


def in_mouth_cut(P, grow=1.0):
    u, v = mouth_uv(P)
    rv = np.where(v > 0, MOUTH_CUT[1], MOUTH_CUT[2]) * grow
    return (u / (MOUTH_CUT[0] * grow)) ** 2 + (v / rv) ** 2 < 1


region_of = np.full(N0, -1)
region_of[front & in_eye_cut(P0, 1)] = 0  # 左目（+X）
region_of[front & in_eye_cut(P0, -1)] = 1  # 右目
region_of[front & in_mouth_cut(P0)] = 2


def directed_boundary(tris):
    edges = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    keys = edges[:, 0] * (N0 + 1) + edges[:, 1]
    rev = edges[:, 1] * (N0 + 1) + edges[:, 0]
    return edges[~np.isin(keys, rev)]


old_boundary = {tuple(e) for e in directed_boundary(T0)}
cut_tri = (region_of[T0] >= 0).any(axis=1)
for _ in range(20):
    kept = T0[~cut_tri]
    bnd = [e for e in map(tuple, directed_boundary(kept)) if e not in old_boundary]
    out_count = {}
    for a, b in bnd:
        out_count[a] = out_count.get(a, 0) + 1
    bad = [a for a, n in out_count.items() if n > 1]
    if not bad:
        break
    # 穴の縁が 8 の字になる点（2 本の縁が通る）は、その点の面も切る
    cut_tri |= np.isin(T0, bad).any(axis=1)
nxt = {a: b for a, b in bnd}
loops = []
seen = set()
for a in nxt:
    if a in seen:
        continue
    loop = [a]
    seen.add(a)
    cur = nxt[a]
    while cur != a:
        loop.append(cur)
        seen.add(cur)
        cur = nxt[cur]
    loops.append(loop)
centers = [
    np.array([E["x"], E["z"]]),
    np.array([-E["x"], E["z"]]),
    np.array([0.0, MO["z"]]),
]
B = [None, None, None]
for loop in loops:
    c = P0[loop][:, [0, 2]].mean(axis=0)
    r = int(np.argmin([np.linalg.norm(c - k) for k in centers]))
    if B[r] is None or len(loop) > len(B[r]):
        B[r] = loop
print("FACE loops", len(loops), [len(b) for b in B])
assert all(b is not None and len(b) > 12 for b in B)
kept_tris = T0[~cut_tri]
used = np.zeros(N0, bool)
used[kept_tris.ravel()] = True
old_index = np.flatnonzero(used)  # 残す点（元の番号）
new_of_old = np.full(N0, -1)
new_of_old[old_index] = np.arange(len(old_index))
print("FACE kept", len(old_index))
skin_P = P0[old_index]


# 顔の面をならした形（穴の外の輪の点に 2 次式を当てる。目の窪みなどを無視した肌）
def fit_surface(mask):
    X, Z, F = P0[mask, 0], P0[mask, 2], FRONT(P0[mask])
    A = np.stack([np.ones_like(X), X, Z, X * X, X * Z, Z * Z], 1)
    coef = np.linalg.lstsq(A, F, rcond=None)[0]

    def f(x, z):
        x = np.asarray(x, float)
        z = np.asarray(z, float)
        return coef[0] + coef[1] * x + coef[2] * z + coef[3] * x * x + coef[4] * x * z + coef[5] * z * z

    def grad(x, z):
        return coef[1] + 2 * coef[3] * x + coef[4] * z, coef[2] + coef[4] * x + 2 * coef[5] * z

    return f, grad


bvh0 = BVHTree.FromPolygons([Vector(p) for p in P0], T0.tolist())


def f_orig(x, z):
    """切り取る前の顔の面（前から +Y へ当てる）。当たらなければ nan"""
    x = np.broadcast_to(np.asarray(x, float), np.broadcast(x, z).shape)
    z = np.broadcast_to(np.asarray(z, float), x.shape)
    out = np.full(x.shape, np.nan)
    for i in np.ndindex(x.shape):
        hit = bvh0.ray_cast(Vector((x[i], -0.5, z[i])), Vector((0, 1, 0)))
        if hit[0] is not None:
            out[i] = -hit[0].y
    return out


ring_t = np.array([0.0, 0.025, 0.06, 0.11, 0.18, 0.27, 0.38, 0.5, 0.64])


def smooth_loop(a, iterations=6):
    """閉じた輪の値をならす（穴の縁のぎざぎざを、まぶた・唇の面に写さない）"""
    a = np.array(a, float)
    for _ in range(iterations):
        a = 0.25 * np.roll(a, 1, axis=0) + 0.5 * a + 0.25 * np.roll(a, -1, axis=0)
    return a


def map_boundary(buv, upper, lower):
    """穴の縁の点 → 輪郭の (上下, c)。両端（c = ±1 の角）に一番近い縁の点を決め、その間を
    縁の長さの割合で輪郭の長さへ写す（c が縁に沿って単調になるので、面が折れない）"""
    M = len(buv)
    cs = np.linspace(-1, 1, 801)
    corners = [upper(np.array([-1.0]))[0], upper(np.array([1.0]))[0]]
    ang = np.arctan2(buv[:, 1], buv[:, 0])
    j_corner = []
    for c in corners:
        a = math.atan2(c[1], c[0])
        j_corner.append(int(np.argmin(np.abs(np.angle(np.exp(1j * (ang - a)))))))
    j_in, j_out = j_corner
    path_a = [(j_in + k) % M for k in range((j_out - j_in) % M + 1)]
    path_b = [(j_in - k) % M for k in range((j_in - j_out) % M + 1)]
    if buv[path_a, 1].mean() < buv[path_b, 1].mean():
        path_a, path_b = path_b, path_a
    side = np.zeros(M)
    cB = np.zeros(M)
    for path, fn, sgn in ((path_a, upper, 1.0), (path_b, lower, -1.0)):
        q = buv[path]
        arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        arc /= arc[-1]
        cp = fn(cs)
        carc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(cp, axis=0), axis=1))])
        carc /= carc[-1]
        cB[path] = np.interp(arc, carc, cs)
        side[path] = sgn
    side[j_in] = side[j_out] = 1.0
    return side, cB


# ---------------- 目 ----------------
def eye_line(c):
    return -0.1 + (c + 1) / 2 * 0.3  # 目頭 → 目尻（目尻を上げる）


def eye_upper0(c):
    return eye_line(c) + 1.0 * (1 - c * c) ** 0.6 * (1 + 0.12 * c)


def eye_lower0(c):
    return eye_line(c) - 0.82 * (1 - c * c) ** 0.75 * (1 - 0.15 * c)


def eye_shape(kind):
    """表情 → (上まぶた v(c), 下まぶた v(c))。c は目頭 -1 〜 目尻 1"""
    U0, L0 = eye_upper0, eye_lower0
    if kind == "open":
        return U0, L0
    if kind == "half":  # 半目: 上まぶたを丸いまま半分より下へ
        return (lambda c: L0(c) + 0.38 * (U0(c) - L0(c))), L0
    if kind == "jito":  # ジト目: 上まぶたは水平にまっすぐ、下まぶたも上げて細く
        lo = lambda c: eye_line(c) - 0.5 * (1 - c * c) ** 0.75  # noqa: E731
        up = lambda c: np.minimum(U0(c), np.maximum(lo(c), 0.2 + 0.0 * c + 0.06 * c))  # noqa: E731
        return up, lo
    if kind == "blink":  # 閉じ: 下へ少したわんだ線
        cl = lambda c: eye_line(c) - 0.3 * (1 - c * c) ** 0.8  # noqa: E731
        return cl, cl
    if kind == "wink":  # ウィンク: 上へ少し反った線（下まぶたを押し上げる）
        cl = lambda c: eye_line(c) + 0.1 * (1 - c * c) ** 0.8  # noqa: E731
        return cl, cl
    if kind == "smile":  # 笑い目（^ ^）
        cl = lambda c: eye_line(c) + 0.28 * (1 - c * c) ** 0.7  # noqa: E731
        return cl, cl
    if kind == "surprise":
        return (lambda c: eye_line(c) + (U0(c) - eye_line(c)) * 1.18), (lambda c: eye_line(c) + (L0(c) - eye_line(c)) * 1.12)
    raise ValueError(kind)


EYE_KINDS = {"eyeBlink": "blink", "eyeHalf": "half", "eyeJito": "jito", "eyeWink": "wink", "eyeSmile": "smile", "eyeSurprise": "surprise"}
# 目のまわりのならした肌（左目のまわりの輪で当てる。右は左右反転）
ring_mask = front & in_eye_cut(P0, 1, 1.6) & ~in_eye_cut(P0, 1, 1.02) & used
f_eye_L, g_eye_L = fit_surface(ring_mask)


EYE_RING = {}  # 目ごとの穴の縁（ならした位置）の x, z, f。まぶたの下の肌の面はこれを距離で混ぜて作る


def eye_ring(s):
    if s not in EYE_RING:
        loop = np.array(B[0 if s > 0 else 1])
        q = P0[loop]
        uS, vS = smooth_loop(np.stack(eye_uv(q, s), 1), 30).T
        x, z = s * E["x"] + s * uS * E["a"], E["z"] + vS * E["b"]
        f = f_orig(x, z)
        EYE_RING[s] = (x, z, np.where(np.isfinite(f), f, FRONT(q)), uS, vS)
    return EYE_RING[s]


def f_eye(x, z):
    """目のまわりの肌（穴の中）: 穴の縁の高さを距離で混ぜる（元の目の窪み・2 次式のふくらみを使わない）"""
    x = np.asarray(x, float)
    z = np.asarray(z, float)
    s_ = np.where(np.asarray(x) >= 0, 1, -1)
    out = np.zeros(np.broadcast(x, z).shape)
    xb, zb = np.broadcast_to(x, out.shape), np.broadcast_to(z, out.shape)
    for s in (1, -1):
        m = np.broadcast_to(s_, out.shape) == s
        if not m.any():
            continue
        rx, rz, rf, _, _ = eye_ring(s)
        d2 = (xb[m][:, None] - rx[None]) ** 2 + (zb[m][:, None] - rz[None]) ** 2 + 1e-10
        w = 1 / d2**1.5
        out[m] = (w * rf[None]).sum(1) / w.sum(1)
    return out


R_EYE = CFG["eyeRadius"]
eyes = {}
for s in (1, -1):
    ex, ez = s * E["x"], E["z"]
    gx, gz = g_eye_L(E["x"], ez)
    gx *= s
    # 球の向きは顔の面の傾きを少しだけ（外へ約 6 度まで、上下はまっすぐ）。傾けすぎると瞳が外を向く
    n = np.array([-np.clip(gx * 0.45, -0.1, 0.1), -1.0, 0.0])
    n /= np.linalg.norm(n)
    apex = np.array([ex, -(float(f_eye(ex, ez)) - CFG["eyeRecess"]), ez])
    eyes[s] = {"center": apex - R_EYE * n, "axis": n}
    # 球が目のまわりの肌（輪郭の外）より前に出ないように、出るぶん奥へ下げる
    ring = front & used & in_eye_cut(P0, s, 1.25) & ~in_eye_cut(P0, s, 0.78)
    u_r, v_r = eye_uv(P0[ring], s)
    outside = (v_r > eye_upper0(np.clip(u_r, -1, 1)) + 0.25) | (v_r < eye_lower0(np.clip(u_r, -1, 1)) - 0.25) | (np.abs(u_r) > 1.15)
    pts = P0[ring][outside]
    for _ in range(3):
        fs_ = -(eyes[s]["center"][1] - np.sqrt(np.maximum(R_EYE**2 - (pts[:, 0] - eyes[s]["center"][0]) ** 2 - (pts[:, 2] - eyes[s]["center"][2]) ** 2, 0)))
        push = float(np.max(fs_ + 0.0008 - FRONT(pts)))
        if push <= 0:
            break
        eyes[s]["center"] = eyes[s]["center"] + np.array([0.0, push, 0.0])
    print("FACE eye", s, "center", np.round(eyes[s]["center"], 4), "axis", np.round(n, 3), "pushed", round(max(push, 0), 4))


def sphere_front(s, x, z, extra=0.0):
    C = eyes[s]["center"]
    r = R_EYE + extra
    d2 = r * r - (x - C[0]) ** 2 - (z - C[2]) ** 2
    ok = d2 > 0
    return np.where(ok, -(C[1] - np.sqrt(np.maximum(d2, 0))), -np.inf)


def eye_xyz(s, u, v, t, fB, uB, vB, upper_side, tuck=False):
    """まぶたの面の点。u, v は目の座標、t は縁 0 → 外の輪 1"""
    x = s * E["x"] + s * u * E["a"]
    z = E["z"] + v * E["b"]
    f_ref = f_eye(x, z)
    f_refB = f_eye(s * E["x"] + s * uB * E["a"], E["z"] + vB * E["b"])
    f = f_ref + (fB - f_refB) * smoothstep(t)
    off = np.where(upper_side, 0.0014, 0.0011)
    fs = sphere_front(s, x, z)
    wrap = 1 - smoothstep(t / 0.2)
    lid = np.where(np.isfinite(fs), fs + off, f)
    f = wrap * lid + (1 - wrap) * f
    f = np.where(np.isfinite(fs), np.maximum(f, fs + off), f)
    if tuck:
        f = np.where(np.isfinite(fs), fs - 0.0014, f - 0.0014)
    return np.stack([x, -f, z], -1)


# ---------------- 口 ----------------
ring_mask_m = front & in_mouth_cut(P0, 1.5) & ~in_mouth_cut(P0, 1.02) & used
f_mouth_fit, g_mouth = fit_surface(ring_mask_m)


def f_mouth(x, z):
    orig = f_orig(x, z)
    return np.where(np.isfinite(orig), orig, f_mouth_fit(x, z))
gmz = g_mouth(0.0, MO["z"])[1]
m_axis = np.array([0.0, -1.0, -gmz])
m_axis /= np.linalg.norm(m_axis)  # 口の前の向き
MOUTH = {
    "closed": dict(w=1.0, cv=0.0, up=lambda c: -0.05 * (1 - c * c), lo=lambda c: -0.05 * (1 - c * c), drop=0.0, pro=0.0, cheek=0.0),
    "mouthSmile": dict(w=1.12, cv=0.42, up=lambda c: 0.42 * c * c - 0.06, lo=lambda c: 0.42 * c * c - 0.06, drop=0.0, pro=0.0, cheek=1.0),
    "mouthFrown": dict(w=0.94, cv=-0.32, up=lambda c: -0.32 * c * c + 0.04, lo=lambda c: -0.32 * c * c + 0.04, drop=0.0, pro=0.0004, cheek=-0.3),
    "mouthOpenSmall": dict(w=0.95, cv=0.0, up=lambda c: 0.12 * (1 - c * c) ** 0.7, lo=lambda c: -0.25 * (1 - c * c) ** 0.7, drop=0.003, pro=0.0, cheek=0.0),
    "mouthOpenWide": dict(w=1.1, cv=0.05, up=lambda c: 0.3 * (1 - c * c) ** 0.5, lo=lambda c: -0.35 * (1 - c * c) ** 0.5, drop=0.0135, pro=0.0, cheek=0.3),
    "mouthA": dict(w=1.08, cv=0.0, up=lambda c: 0.32 * (1 - c * c) ** 0.45, lo=lambda c: -0.3 * (1 - c * c) ** 0.45, drop=0.0125, pro=0.0, cheek=0.0),
    "mouthO": dict(w=0.62, cv=0.0, up=lambda c: 0.5 * (1 - c * c) ** 0.5, lo=lambda c: -0.45 * (1 - c * c) ** 0.5, drop=0.0065, pro=0.0016, cheek=-0.2),
    "mouthPucker": dict(w=0.42, cv=0.0, up=lambda c: 0.16 * (1 - c * c) ** 0.5, lo=lambda c: -0.16 * (1 - c * c) ** 0.5, drop=0.0012, pro=0.0038, cheek=-0.4),
}
JAW_DIR = np.array([0.0, 0.3, -1.0]) / np.linalg.norm([0.0, 0.3, -1.0])
CAV_S = np.array([0.03, 0.1, 0.2, 0.33, 0.48, 0.63, 0.77, 0.89])
HB = 0.95  # 口の中の袋の高さ（口の幅の半分の何倍）


def mouth_jaw_weight_outer(P):
    """顎を開くときの肌の点の下がり方（切り取りの外・縁の点）"""
    below = np.clip((MO["z"] - P[:, 2]) / 0.010, 0, 1)
    side = np.exp(-((P[:, 0] / 0.05) ** 4))
    fr = np.clip((FRONT(P) - 0.045) / 0.03, 0, 1)
    return smoothstep(below) * side * fr


def mouth_contour(m, c, upper_side):
    u = c * m["w"]
    v = np.where(upper_side, m["up"](c), m["lo"](c))
    return u, v


def mouth_xyz(u, v, t, fB, uB, vB, pro, upper_side):
    x = u * MO["a"]
    z = MO["z"] + v * MO["a"]
    f_ref = f_mouth(x, z)
    f_refB = f_mouth(uB * MO["a"], MO["z"] + vB * MO["a"])
    f = f_ref + (fB - f_refB) * smoothstep(t)
    lip = 1 - smoothstep(t / 0.35)
    f = f + 0.0007 * lip - 0.0003 * (t == 0) + pro * (1 - smoothstep(t / 0.65))
    return np.stack([x, -f, z], -1)


# ---------------- 点・面を組み立てる ----------------
class Builder:
    def __init__(self):
        self.P = [skin_P]
        self.part = [np.zeros(len(skin_P), np.int32)]  # 0 肌 1 白目 2 瞳 3 瞳孔 4 ハイライト 5 まつ毛 6 眉 7 口の中 8 舌 9 唇の内側
        self.color = []
        self.n = len(skin_P)
        self.tris = [new_of_old[kept_tris]]
        self.tag = {}  # 名前 → 点の番号

    def add(self, pts, part, name=None):
        pts = np.asarray(pts, float).reshape(-1, 3)
        idx = np.arange(self.n, self.n + len(pts))
        self.P.append(pts)
        self.part.append(np.full(len(pts), part, np.int32) if np.isscalar(part) else np.asarray(part, np.int32))
        self.n += len(pts)
        if name:
            self.tag[name] = idx
        return idx

    def faces(self, tris):
        self.tris.append(np.asarray(tris, np.int64).reshape(-1, 3))


bld = Builder()


def grid_faces(cols, flip=False, closed=True):
    """cols[k] = 輪 k の点（同じ数、j 方向に閉じた輪）。輪 k と k+1 の間を四角（2 つの三角）で張る"""
    out = []
    M = len(cols[0])
    jr = range(M) if closed else range(M - 1)
    for k in range(len(cols) - 1):
        a, b = cols[k], cols[k + 1]
        for j in jr:
            j2 = (j + 1) % M
            q = (a[j], a[j2], b[j2], b[j])
            out += [(q[0], q[1], q[2]), (q[0], q[2], q[3])] if not flip else [(q[0], q[2], q[1]), (q[0], q[3], q[2])]
    return out


def orient(tris, P, outward_point, inward=False):
    """面の向きをそろえる（最初の面の法線が outward_point から離れる向きか）"""
    tris = np.asarray(tris)
    a, b, c = P[tris[:, 0]], P[tris[:, 1]], P[tris[:, 2]]
    nrm = np.cross(b - a, c - a)
    cen = (a + b + c) / 3
    score = np.sum(nrm * (cen - outward_point), axis=1)
    score = np.sum(score) * (-1 if inward else 1)
    return tris if score > 0 else tris[:, ::-1]


def allP():
    return np.concatenate(bld.P)


# まぶた（目ごと）
eye_info = {}
for s, ri in ((1, 0), (-1, 1)):
    loop_old = np.array(B[ri])
    bP = P0[loop_old]
    uB, vB = eye_uv(bP, s)
    fB = FRONT(bP)
    # 穴の縁の点そのものをならした位置へ（元の面の上）。縁のぎざぎざがまぶたの折れになるので
    xS, zS, fS, uS, vS = eye_ring(s)
    skin_P[new_of_old[loop_old]] = np.stack([xS, -fS, zS], 1)
    uB, vB, fB = uS, vS, fS
    side, cB = map_boundary(np.stack([uS, vS], 1), lambda c: np.stack([c, eye_upper0(c)], 1), lambda c: np.stack([c, eye_lower0(c)], 1))
    upper_side = side > 0

    def lid_rings(kind, s=s, uB=uB, vB=vB, fB=fB, uS=uS, vS=vS, fS=fS, cB=cB, upper_side=upper_side):
        U, L = eye_shape(kind)
        cu = np.where(upper_side, U(cB), L(cB))
        rings = [eye_xyz(s, cB, cu, 0.0, fS, uS, vS, upper_side, tuck=True)]
        for t in ring_t:
            # 内側の輪はならした縁へ、外の輪に近いほど本当の縁へ
            k = smoothstep((t - 0.55) / 0.45)
            ut, vt, ft = uS + (uB - uS) * k, vS + (vB - vS) * k, fS + (fB - fS) * k
            u = cB + (ut - cB) * t
            v = cu + (vt - cu) * t
            rings.append(eye_xyz(s, u, v, t, ft, ut, vt, upper_side))
        return rings

    rings0 = lid_rings("open")
    cols = [bld.add(r, 0) for r in rings0]
    cols.append(new_of_old[loop_old])
    eye_info[s] = dict(cols=cols, lid_rings=lid_rings, uB=uS, vB=vS, fB=fS, cB=cB, upper_side=upper_side)
    tris = grid_faces(cols)
    bld.faces(orient(tris, allP(), eyes[s]["center"]))

# 口（唇の格子 + 口の中の袋）
loop_old = np.array(B[2])
bP = P0[loop_old]
uBm, vBm = mouth_uv(bP)
fBm = FRONT(bP)
uSm, vSm = smooth_loop(np.stack([uBm, vBm], 1), 30).T
fSm = f_orig(uSm * MO["a"], MO["z"] + vSm * MO["a"])
fSm = np.where(np.isfinite(fSm), fSm, fBm)
skin_P[new_of_old[loop_old]] = np.stack([uSm * MO["a"], -fSm, MO["z"] + vSm * MO["a"]], 1)
bP = skin_P[new_of_old[loop_old]]
uBm, vBm, fBm = uSm, vSm, fSm
side_m, cBm = map_boundary(
    np.stack([uSm, vSm], 1),
    lambda c: np.stack([c, np.full_like(c, 0.25) * (1 - c * c) ** 0.5], 1),
    lambda c: np.stack([c, -0.25 * (1 - c * c) ** 0.5], 1),
)
up_m = side_m > 0
wjB = mouth_jaw_weight_outer(bP)


def mouth_rings(name):
    """口の形 → (点の輪のリスト（袋の奥 → 縁 → 外の輪）, 奥の 1 点, 顎の重み, 下げる量)"""
    m = MOUTH[name]
    cu_u, cu_v = mouth_contour(m, cBm, up_m)
    edge = mouth_xyz(cu_u, cu_v, 0.0, fSm, uSm, vSm, m["pro"], up_m)
    f_edge = FRONT(edge)
    rings, wj = [], []
    w_contour = np.where(up_m, 0.0, (1 - np.clip(cBm, -1, 1) ** 2) ** 0.6)
    for s_ in CAV_S[::-1]:
        u = cu_u * (1 + 0.35 * math.sin(math.pi * s_)) * (1 - s_**2.5)
        v = cu_v * (1 - s_) + np.where(up_m, 1, -1) * HB * math.sin(math.pi * s_) ** 0.8 * np.sqrt(np.clip(1 - cBm**2, 0, 1))
        f = f_edge - CFG["mouthDepth"] * s_**0.9
        rings.append(np.stack([u * MO["a"], -f, MO["z"] + v * MO["a"]], -1))
        wj.append(w_contour * (1 - s_) ** 0.6)
    for t in ring_t:
        k = smoothstep((t - 0.55) / 0.45)
        ut, vt, ft = uSm + (uBm - uSm) * k, vSm + (vBm - vSm) * k, fSm + (fBm - fSm) * k
        u = cu_u + (ut - cu_u) * t
        v = cu_v + (vt - cu_v) * t
        rings.append(mouth_xyz(u, v, t, ft, ut, vt, m["pro"], up_m))
        wj.append(w_contour + (np.where(up_m, 0.0, wjB) - w_contour) * t)
    back = np.array([0.0, -(float(f_mouth(0, MO["z"])) - CFG["mouthDepth"]), MO["z"]])
    return rings, back, wj, m["drop"]




def relax_band():
    """縁の点を動かしたので、そのまわりの元の点（2〜3 周）もならして面の折れを防ぐ"""
    grow = np.zeros(N0, bool)
    grow |= front & (in_eye_cut(P0, 1, 1.35) | in_eye_cut(P0, -1, 1.35) | in_mouth_cut(P0, 1.35))
    band_old = np.flatnonzero(grow & used)
    fixed = set()
    for b in B:
        fixed.update(b)
    band_old = np.array([i for i in band_old if i not in fixed])
    nb = {int(i): set() for i in band_old}
    for t in kept_tris:
        for a in t:
            if int(a) in nb:
                nb[int(a)].update(int(x) for x in t if x != a)
    band = new_of_old[band_old]
    nbr = [new_of_old[list(nb[int(i)])] for i in band_old]
    for _ in range(8):
        xz = skin_P[:, [0, 2]]
        new = np.array([0.5 * xz[i] + 0.5 * xz[n].mean(axis=0) for i, n in zip(band, nbr)])
        f = f_orig(new[:, 0], new[:, 1])
        ok = np.isfinite(f)
        skin_P[band[ok], 0] = new[ok, 0]
        skin_P[band[ok], 2] = new[ok, 1]
        skin_P[band[ok], 1] = -f[ok]


relax_band()
rings_m, back_m, wj_m, _ = mouth_rings("closed")
n_cav = len(CAV_S)
part_ring = [7 if k < n_cav - 2 else 9 for k in range(n_cav)] + [0] * len(ring_t)
cols_m = [bld.add(r, p) for r, p in zip(rings_m, part_ring)]
back_i = bld.add(back_m[None], 7)[0]
cols_m.append(new_of_old[loop_old])
tris = grid_faces(cols_m)
M_ = len(cols_m[0])
tris += [(back_i, cols_m[0][(j + 1) % M_], cols_m[0][j]) for j in range(M_)]
# 唇の面の法線が前を向くように（外の輪の面で決めて、袋も同じ向き）
tris = np.asarray(tris)
Pn = allP()
lip_tris = np.asarray(grid_faces(cols_m[-3:]))
a_, b_, c_ = Pn[lip_tris[:, 0]], Pn[lip_tris[:, 1]], Pn[lip_tris[:, 2]]
if np.sum(np.cross(b_ - a_, c_ - a_)[:, 1]) > 0:  # 前（-Y）を向いていない
    tris = tris[:, ::-1]
lip_tris_set = None
bld.faces(tris)
mouth_info = dict(cols=cols_m, back=back_i)


# 眼球（白目の球の前の部分、瞳・瞳孔・ハイライトは少し浮かせた島）
def eye_frame(s):
    # 瞳はまっすぐ前（少しだけ外）に置く（骨の回転 0 で正面を見る）
    n = eyes[s]["axis"] + np.array([0.0, -1.0, 0.0])
    n /= np.linalg.norm(n)
    e1 = np.cross([0.0, 0.0, 1.0], n)
    e1 /= np.linalg.norm(e1)
    if e1[0] < 0:
        e1 = -e1  # +X 向き
    e2 = np.cross(n, e1)
    if e2[2] < 0:
        e2 = -e2
    return n, e1, e2


def on_sphere(s, p, q, lift):
    """球の上の点（接平面の座標 p 横 +X, q 上）"""
    n, e1, e2 = eye_frame(s)
    d = n[None] + (p[:, None] * e1[None] + q[:, None] * e2[None]) / R_EYE
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    return eyes[s]["center"][None] + d * (R_EYE + lift)


def disc(s, cp, cq, rp, rq, lift, part, rings=6, seg=40, color_fn=None):
    pts = [np.array([[cp, cq]])]
    for r in np.linspace(0, 1, rings + 1)[1:]:
        a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
        pts.append(np.stack([cp + rp * r * np.cos(a), cq + rq * r * np.sin(a)], 1))
    pq = np.concatenate(pts)
    idx = bld.add(on_sphere(s, pq[:, 0], pq[:, 1], lift), part)
    tris = [(idx[0], idx[1 + (j + 1) % seg], idx[1 + j]) for j in range(seg)]
    for k in range(rings - 1):
        a0, b0 = 1 + k * seg, 1 + (k + 1) * seg
        for j in range(seg):
            j2 = (j + 1) % seg
            tris += [(idx[a0 + j], idx[a0 + j2], idx[b0 + j2]), (idx[a0 + j], idx[b0 + j2], idx[b0 + j])]
    bld.faces(orient(tris, allP(), eyes[s]["center"]))
    return idx, pq


eye_parts = {}
for s in (1, -1):
    n, e1, e2 = eye_frame(s)
    th = np.radians(np.linspace(0, 62, 22))[1:]
    ph = np.linspace(0, 2 * np.pi, 56, endpoint=False)
    pts = [eyes[s]["center"] + n * R_EYE]
    for t in th:
        for p in ph:
            pts.append(eyes[s]["center"] + R_EYE * (math.cos(t) * n + math.sin(t) * (math.cos(p) * e1 + math.sin(p) * e2)))
    idx = bld.add(np.array(pts), 1)
    seg = len(ph)
    tris = [(idx[0], idx[1 + j], idx[1 + (j + 1) % seg]) for j in range(seg)]
    for k in range(len(th) - 1):
        a0, b0 = 1 + k * seg, 1 + (k + 1) * seg
        for j in range(seg):
            j2 = (j + 1) % seg
            tris += [(idx[a0 + j], idx[b0 + j], idx[b0 + j2]), (idx[a0 + j], idx[b0 + j2], idx[a0 + j2])]
    bld.faces(orient(tris, allP(), eyes[s]["center"]))
    iris, iris_pq = disc(s, 0.0, 0.0, 0.0098, 0.0125, 0.00012, 2, rings=7, seg=48)
    pupil, pupil_pq = disc(s, 0.0, 0.0006, 0.0042, 0.006, 0.0002, 3, rings=2, seg=32)
    hl1, _ = disc(s, -0.0036, 0.0052, 0.0024, 0.0024, 0.0003, 4, rings=2, seg=24)
    hl2, _ = disc(s, 0.0032, -0.0058, 0.0011, 0.0011, 0.0003, 4, rings=1, seg=16)
    eye_parts[s] = dict(ball=idx, iris=iris, iris_pq=iris_pq, pupil=pupil, pupil_pq=pupil_pq, hl=np.concatenate([hl1, hl2]))
    eye_parts[s]["all"] = np.concatenate([idx, iris, pupil, hl1, hl2])


# まつ毛（上まぶたの縁に沿う帯 + 目尻のはね、下まぶたの外側の短い線）
def lid_point(s, kind, c, t, upper):
    """任意の c, t のまぶたの面の点（B の値は同じ側の B を c で補間）"""
    info = eye_info[s]
    sel = info["upper_side"] == upper
    order = np.argsort(info["cB"][sel])
    cs = info["cB"][sel][order]
    uB = np.interp(c, cs, info["uB"][sel][order])
    vB = np.interp(c, cs, info["vB"][sel][order])
    fB = np.interp(c, cs, info["fB"][sel][order])
    U, L = eye_shape(kind)
    cu = U(c) if upper else L(c)
    u = c + (uB - c) * t
    v = cu + (vB - cu) * t
    return eye_xyz(s, u, v, t, fB, uB, vB, np.full_like(c, upper, dtype=bool))


LASH_C = np.linspace(-0.9, 1.0, 30)
LASH_H = 0.05 + 0.13 * smoothstep((LASH_C + 0.6) / 1.5)  # 目尻ほど太い
LOW_C = np.linspace(0.25, 0.98, 12)


def lash_points(s, kind):
    inner = lid_point(s, kind, LASH_C, 0.0, True)
    outer = lid_point(s, kind, LASH_C, LASH_H, True)
    lift = np.array([0.0, -0.0005, 0.0])
    inner = inner + lift
    outer = outer + lift * 1.6
    # 目尻のはね（外・上へ）
    tip_dir = np.array([s * 0.85, 0.0, 0.55])
    base_o, base_i = outer[-1], inner[-1]
    fl_o = [base_o + tip_dir * 0.0022, base_o + tip_dir * 0.0042]
    fl_i = [base_i + tip_dir * 0.0026, base_o + tip_dir * 0.0046]
    inner = np.concatenate([inner, fl_i])
    outer = np.concatenate([outer, fl_o])
    low_i = lid_point(s, kind, LOW_C, 0.0, False) + lift * 0.8
    low_o = lid_point(s, kind, LOW_C, 0.035 + 0.02 * (LOW_C - 0.25), False) + lift * 1.1
    return inner, outer, low_i, low_o


lash_idx = {}
for s in (1, -1):
    inner, outer, low_i, low_o = lash_points(s, "open")
    a = bld.add(inner, 5)
    b = bld.add(outer, 5)
    c = bld.add(low_i, 5)
    d = bld.add(low_o, 5)
    t1 = grid_faces([a, b], closed=False) + grid_faces([c, d], closed=False)
    t1 = np.asarray(t1)
    Pn = allP()
    nr = np.cross(Pn[t1[:, 1]] - Pn[t1[:, 0]], Pn[t1[:, 2]] - Pn[t1[:, 0]])
    if np.sum(nr[:, 1]) > 0:
        t1 = t1[:, ::-1]
    bld.faces(t1)
    lash_idx[s] = (a, b, c, d)

# 肌の当たり判定（眉を顔の上に置く）。ここまでの肌の面で
P_rest_skin = allP()
skin_tris = np.concatenate([t for t in bld.tris])
part_now = np.concatenate(bld.part)
skin_only = skin_tris[(part_now[skin_tris] == 0).all(axis=1)]
bvh = BVHTree.FromPolygons([Vector(p) for p in P_rest_skin], skin_only.tolist())


def project_face(x, z, lift):
    out = []
    for xi, zi in zip(x, z):
        hit = bvh.ray_cast(Vector((xi, -0.5, zi)), Vector((0, 1, 0)))
        if hit[0] is None:
            out.append((xi, -0.09, zi))
            continue
        nrm = hit[1]
        if nrm.y > 0:
            nrm = -nrm
        out.append(tuple(hit[0] + nrm * lift))
    return np.array(out)


BROW_C = np.linspace(0, 1, 18)


def brow_lines(s, kind):
    c = BROW_C
    u = -0.95 + 2.2 * c
    v = 1.85 + 0.4 * np.sin(np.pi * np.clip(c * 0.95 + 0.05, 0, 1) ** 0.85) - 0.1 * c
    w = 0.17 * (1 - c) + 0.05 * c
    if kind == "browUp":
        v = v + 0.4
    elif kind == "browDown":
        v = v - 0.3
        u = u + 0.05 * (1 - c)
    elif kind == "browAngry":
        v = v - 0.55 * (1 - c) ** 1.3 + 0.18 * c
        u = u + 0.06 * (1 - c)
    elif kind == "browSad":
        v = v + 0.55 * (1 - c) ** 1.3 - 0.15 * c
    x = s * E["x"] + s * u * E["a"]
    z_top = E["z"] + (v + w / 2) * E["b"]
    z_bot = E["z"] + (v - w / 2) * E["b"]
    return project_face(x, z_top, 0.0005), project_face(x, z_bot, 0.0005)


brow_idx = {}
for s in (1, -1):
    top, bot = brow_lines(s, "rest")
    a = bld.add(top, 6)
    b = bld.add(bot, 6)
    t1 = np.asarray(grid_faces([a, b], closed=False))
    Pn = allP()
    nr = np.cross(Pn[t1[:, 1]] - Pn[t1[:, 0]], Pn[t1[:, 2]] - Pn[t1[:, 0]])
    if np.sum(nr[:, 1]) > 0:
        t1 = t1[:, ::-1]
    bld.faces(t1)
    brow_idx[s] = (a, b)

# 舌（つぶした楕円体。根元は口の奥、先は唇の少し奥）
TG = CFG["tongue"]
f_lip = float(f_mouth(0.0, MO["z"]))
t_root = np.array([0.0, -(f_lip - CFG["mouthDepth"] * 0.86), MO["z"] - 0.0042])
t_tip = np.array([0.0, -(f_lip - 0.0062), MO["z"] - 0.0036])
t_dir = (t_tip - t_root) / np.linalg.norm(t_tip - t_root)
t_len = float(np.linalg.norm(t_tip - t_root))
nl, na = 22, 28
tongue_pts, tongue_l = [], []
for i in range(nl + 1):
    l = i / nl
    # 根元は太いまま、先は丸く
    wl = TG["width"] * (0.82 + 0.18 * math.sin(math.pi * min(l * 1.4, 1.0))) * (math.sqrt(max(0.0, 1 - ((l - 0.62) / 0.38) ** 2)) if l > 0.62 else 1.0)
    tl = TG["thickness"] * (1.0 - 0.35 * l) * (math.sqrt(max(0.0, 1 - ((l - 0.62) / 0.38) ** 2)) if l > 0.62 else 1.0)
    cen = t_root + t_dir * t_len * l
    for j in range(na):
        a = 2 * math.pi * j / na
        cx, cz = math.cos(a), math.sin(a)
        x = wl * np.sign(cx) * abs(cx) ** 0.7
        z = tl * np.sign(cz) * abs(cz) ** 0.85
        if cz > 0:
            z -= 0.0006 * math.exp(-((x / 0.0022) ** 2)) * (1 - l) * (wl > 0)  # 真ん中の溝
        tongue_pts.append(cen + np.array([x, 0.0, z]))
        tongue_l.append(l)
tongue_pts.append(t_tip + t_dir * 0.0003)
tongue_l.append(1.0)
t_idx = bld.add(np.array(tongue_pts), 8)
tongue_l = np.array(tongue_l)
tris = []
for i in range(nl):
    for j in range(na):
        j2 = (j + 1) % na
        a0, b0 = i * na, (i + 1) * na
        tris += [(t_idx[a0 + j], t_idx[b0 + j], t_idx[b0 + j2]), (t_idx[a0 + j], t_idx[b0 + j2], t_idx[a0 + j2])]
tip_i = t_idx[-1]
tris += [(t_idx[nl * na + j], tip_i, t_idx[nl * na + (j + 1) % na]) for j in range(na)]
root_c = bld.add(t_root[None], 8)[0]
tongue_l = np.append(tongue_l, 0.0)
tris += [(t_idx[(j + 1) % na], root_c, t_idx[j]) for j in range(na)]
Pn = allP()
tc = (t_root + t_tip) / 2
bld.faces(orient(tris, Pn, tc))
tongue_all = np.append(t_idx, root_c)
TONGUE_BONES = [("tongue1", t_root), ("tongue2", t_root + t_dir * t_len * 0.4), ("tongue3", t_root + t_dir * t_len * 0.74)]

# ---------------- まとめる ----------------
P = allP()
part = np.concatenate(bld.part)
TRI = np.concatenate(bld.tris)
NV = len(P)


def unflip(P, iterations=40):
    """穴の縁を動かして裏返った元の肌の三角（元の形と向きが逆になったもの）の点を、隣の点の平均へ寄せる。
    動かすのは元の肌の点だけ（まぶた・唇の格子はそのまま）"""
    movable = np.zeros(NV, bool)
    movable[: len(skin_P)] = True
    sk = new_of_old[kept_tris]
    n0 = np.cross(P0[kept_tris[:, 1]] - P0[kept_tris[:, 0]], P0[kept_tris[:, 2]] - P0[kept_tris[:, 0]])
    nbrs = {}
    for t in sk:
        for a in t:
            nbrs.setdefault(int(a), set()).update(int(x) for x in t if x != a)
    bad = np.zeros(len(sk), bool)
    it = 0
    for it in range(iterations):
        a, b, c = P[sk[:, 0]], P[sk[:, 1]], P[sk[:, 2]]
        n = np.cross(b - a, c - a)
        # 元の向きから 70 度より大きく傾いた三角も直す（縁の点を動かして立った細い三角）
        cosang = np.sum(n * n0, axis=1) / (np.linalg.norm(n, axis=1) * np.linalg.norm(n0, axis=1) + 1e-15)
        bad = cosang < 0.35
        if not bad.any():
            break
        vs = {int(v) for v in sk[bad].ravel() if movable[v]}
        for t in sk[bad]:
            for v in t:
                vs.update(x for x in nbrs[int(v)] if movable[x])
        for v in vs:
            P[v] = 0.5 * P[v] + 0.5 * P[list(nbrs[v])].mean(axis=0)
    print("FACE unflip", it, int(bad.sum()))


unflip(P)
print("FACE verts", NV, "tris", len(TRI), "parts", np.bincount(part).tolist())

# 重み・体型のモーフ: 新しい点は近い肌（残した点）から写す
kd = KDTree(len(skin_P))
for i, p in enumerate(skin_P):
    kd.insert(Vector(p), i)
kd.balance()
src = np.zeros(NV, np.int64)
src[: len(skin_P)] = np.arange(len(skin_P))
for i in range(len(skin_P), NV):
    src[i] = kd.find(Vector(P[i]))[2]
for s in (1, -1):  # 眼球は目の真ん中の肌の点の値で動かす（形を崩さない）
    apex = eyes[s]["center"] + eyes[s]["axis"] * R_EYE
    src[eye_parts[s]["all"]] = kd.find(Vector(apex))[2]
mouth_c = np.array([0.0, -f_lip, MO["z"]])
src[tongue_all] = kd.find(Vector(mouth_c))[2]
W = W0[old_index][src]
keys_body = {k: d[old_index][src] for k, d in body_keys.items()}
head_g = group_names.index("head")
extra_groups = ["leftEye", "rightEye", "tongue1", "tongue2", "tongue3"]
W = np.concatenate([W, np.zeros((NV, len(extra_groups)), np.float32)], 1)
gi = {n: len(group_names) + i for i, n in enumerate(extra_groups)}
for s, name in ((1, "leftEye"), (-1, "rightEye")):
    W[eye_parts[s]["all"]] = 0
    W[eye_parts[s]["all"], gi[name]] = 1
W[tongue_all] = 0
lt = tongue_l
w1 = np.clip(1 - lt / 0.4, 0, 1)
w3 = np.clip((lt - 0.4) / 0.34, 0, 1)
w2 = 1 - w1 - w3
w3 = np.where(lt > 0.74, 1.0, w3)
w2 = np.where(lt > 0.74, 0.0, w2)
W[tongue_all, gi["tongue1"]] = w1
W[tongue_all, gi["tongue2"]] = w2
W[tongue_all, gi["tongue3"]] = w3
# 口の中の袋・まぶた・唇は頭だけ（首の重みが混ざると口の中が動く）
face_new = np.zeros(NV, bool)
face_new[len(skin_P) :] = True
face_new[tongue_all] = False
for s in (1, -1):
    face_new[eye_parts[s]["all"]] = False
W[face_new] = 0
W[face_new, head_g] = 1

# ---------------- 表情のモーフ ----------------
expr = {}
for s, tag in ((1, "L"), (-1, "R")):
    info = eye_info[s]
    side_mask = (P[:, 0] * s) > 0
    u_all, v_all = eye_uv(P, s)
    for key, kind in EYE_KINDS.items():
        d = np.zeros_like(P)
        rings = info["lid_rings"](kind)
        for col, r in zip(info["cols"][:-1], rings):
            d[col] = r - P[col]
        a, b, c, dd = lash_idx[s]
        inner, outer, low_i, low_o = lash_points(s, kind)
        d[a] = inner - P[a]
        d[b] = outer - P[b]
        d[c] = low_i - P[c]
        d[dd] = low_o - P[dd]
        if kind in ("wink", "smile"):
            # 頬を少し上げる（下まぶたの下の肌）
            cheek = np.exp(-((u_all / 1.4) ** 2) - ((v_all + 1.9) / 0.9) ** 2) * side_mask * (part == 0)
            d += cheek[:, None] * np.array([0.0, -0.0003, 0.0018 if kind == "wink" else 0.0024])
        if kind == "surprise":
            # 瞳を少し小さく
            for nm, lift in (("iris", 0.00012), ("pupil", 0.0002)):
                idx = eye_parts[s][nm]
                pq = eye_parts[s][nm + "_pq"] * 0.84
                d[idx] = on_sphere(s, pq[:, 0], pq[:, 1], lift) - P[idx]
        expr[f"{key}{tag}"] = d
    for kind in ("browUp", "browDown", "browAngry", "browSad"):
        d = np.zeros_like(P)
        a, b = brow_idx[s]
        top, bot = brow_lines(s, kind)
        d[a] = top - P[a]
        d[b] = bot - P[b]
        expr[f"{kind}{tag}"] = d

outer_skin = np.zeros(NV, bool)
outer_skin[: len(skin_P)] = True
w_outer = mouth_jaw_weight_outer(P) * outer_skin
cav_cols = mouth_info["cols"]
for name in [k for k in MOUTH if k != "closed"]:
    d = np.zeros_like(P)
    rings, _, wj, drop = mouth_rings(name)
    m = MOUTH[name]
    for col, r in zip(cav_cols[:-1], rings):
        d[col] = r - P[col]
    jaw_w = w_outer.copy()
    for col, w in zip(cav_cols[:-1], wj):
        jaw_w[col] = w
    # 舌は口の中の床といっしょに下がる（奥ほど少し）
    s_t = 0.86 - 0.86 * tongue_l
    jaw_w[tongue_all] = (1 - s_t) ** 0.6
    d += (drop * jaw_w)[:, None] * JAW_DIR[None]
    ch = m["cheek"]
    if ch:
        g = np.exp(-(((np.abs(P[:, 0]) - 0.022) / 0.012) ** 2) - ((P[:, 2] - (MO["z"] + 0.006)) / 0.012) ** 2)
        g *= (part == 0) & (FRONT(P) > 0.05)
        g[np.concatenate(cav_cols[:-1])] *= 0.0
        d += (ch * g)[:, None] * np.array([0.0, -0.0006, 0.0016])
    expr[name] = d
print("FACE expressions", len(expr))

# ---------------- メッシュを作り直す ----------------
new_me = bpy.data.meshes.new("StudioDollMesh")
new_me.from_pydata(P.tolist(), [], TRI.tolist())
new_me.update()
old_me = body.data
body.data = new_me
for p in new_me.polygons:
    p.use_smooth = True
mat = old_me.materials[0] if len(old_me.materials) else bpy.data.materials.new("StudioDollSkin")
new_me.materials.append(mat)
bpy.data.meshes.remove(old_me)

# 色（頂点色。線形の値）
PART_COLOR = {
    0: (0.672, 0.624, 0.745),  # 肌
    1: (0.905, 0.89, 0.955),  # 白目
    3: (0.013, 0.007, 0.03),  # 瞳孔
    4: (1.0, 1.0, 1.0),  # ハイライト
    5: (0.042, 0.027, 0.065),  # まつ毛
    6: (0.12, 0.085, 0.16),  # 眉
    7: (0.12, 0.022, 0.035),  # 口の中
    8: (0.745, 0.255, 0.325),  # 舌
    9: (0.43, 0.17, 0.22),  # 唇の内側
}
col = np.zeros((NV, 4), np.float32)
col[:, 3] = 1
for k, c in PART_COLOR.items():
    col[part == k, :3] = c
for s in (1, -1):  # 瞳: 上が濃く下が明るい紫、縁は濃く
    idx = eye_parts[s]["iris"]
    pq = eye_parts[s]["iris_pq"]
    tq = np.clip((pq[:, 1] / 0.0125 + 1) / 2, 0, 1)
    rr = np.sqrt((pq[:, 0] / 0.0098) ** 2 + (pq[:, 1] / 0.0125) ** 2)
    top, bot, rim = np.array([0.05, 0.03, 0.15]), np.array([0.36, 0.25, 0.68]), np.array([0.02, 0.012, 0.05])
    c_ = bot[None] * (1 - tq[:, None]) + top[None] * tq[:, None]
    rimw = smoothstep((rr - 0.8) / 0.2)[:, None]
    col[idx, :3] = c_ * (1 - rimw) + rim[None] * rimw
attr = new_me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
attr.data.foreach_set("color", col.ravel())
new_me.color_attributes.active_color = attr

# 重み
body.vertex_groups.clear()
vgs = [body.vertex_groups.new(name=n) for n in group_names + extra_groups]
nz = np.argwhere(W > 1e-4)
for g in range(W.shape[1]):
    rows = nz[nz[:, 1] == g, 0]
    if len(rows) == 0:
        continue
    vals = W[rows, g]
    for val in np.unique(np.round(vals, 3)):
        sel = rows[np.round(vals, 3) == val]
        vgs[g].add(sel.tolist(), float(val), "REPLACE")

# モーフ
body.shape_key_add(name="Basis", from_mix=False)
for name, d in list(keys_body.items()) + list(expr.items()):
    kb = body.shape_key_add(name=name, from_mix=False)
    kb.data.foreach_set("co", (P + d).astype(np.float32).ravel())
    kb.value = 0.0

# 骨（目は球の中心、舌は根元から先へ）
bpy.context.view_layer.objects.active = arm
for o in bpy.context.selected_objects:
    o.select_set(False)
arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
eb_head = arm.data.edit_bones["head"]
for s, name in ((1, "leftEye"), (-1, "rightEye")):
    eb = arm.data.edit_bones.get(name) or arm.data.edit_bones.new(name)
    eb.head = eyes[s]["center"].tolist()
    eb.tail = (eyes[s]["center"] + eyes[s]["axis"] * 0.02).tolist()
    eb.parent = eb_head
    eb.use_deform = True
prev = eb_head
for i, (name, h) in enumerate(TONGUE_BONES):
    eb = arm.data.edit_bones.get(name) or arm.data.edit_bones.new(name)
    eb.head = h.tolist()
    nxt_h = TONGUE_BONES[i + 1][1] if i + 1 < len(TONGUE_BONES) else t_tip
    eb.tail = nxt_h.tolist()
    eb.parent = prev
    eb.use_deform = True
    prev = eb
bpy.ops.object.mode_set(mode="OBJECT")

# Blender で見るための材質（頂点色を使う）
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes.get("Principled BSDF")
ca = nt.nodes.get("FaceColor") or nt.nodes.new("ShaderNodeVertexColor")
ca.name = "FaceColor"
ca.layer_name = "Col"
nt.links.new(ca.outputs["Color"], bsdf.inputs["Base Color"])
body["studioFaceVersion"] = 3

out = OUT / f"{CFG['name']}.glb"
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
    export_vertex_color="ACTIVE",
)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f"{CFG['name']}.blend"))
print("DONE", out, out.stat().st_size, "verts", NV)
