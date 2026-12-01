"""
デッサン人形の手・足を作り直して差し替える（v3h）。

  python doll-hands-feet.py <入力 GLB> <出力 GLB> [設定 JSON]

- 手・足は距離場（SDF）で作る: 指・足指を 1 本ずつ別の形にして足し合わせる（指どうしは混ぜない）ので、
  指の間が必ず分かれる。手のひら・甲・母指球・小指球・爪、足の甲・土踏まず・かかと・くるぶし・足裏も形で入れる
- 前腕・すねの途中で元の体を切り、切り口の形（輪）に合わせた筒を新しい手・足から伸ばして縫う
- 重み: 指・足指は 1 本ずつ完全に分ける（隣の指の重みは付けない）。関節のまわりだけなめらかに混ぜる
- ボーン: 指は VRM と同じ名前（親指 Metacarpal・Proximal・Distal、ほか Proximal・Intermediate・Distal、Tip）、
  足指は leftToe1Proximal・Distal・Tip（親指）、leftToe2〜5Proximal・Intermediate・Distal・Tip
- モーフ（体型・表情）は元の点から近いところを写す。体の形が変わる男性・別の人形にもそのまま当てられる
  （手・足の大きさは腕・脚の長さから決める。設定 JSON の handScale・footScale・handWidth で直せる）

依存: numpy・scipy・scikit-image、Blender（点を減らす）。
"""

import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doll_glb import read_glb, write_glb  # noqa: E402

BLENDER = os.environ.get("BLENDER", "/opt/homebrew/bin/blender")
HERE = os.path.dirname(os.path.abspath(__file__))

src, dst = sys.argv[1], sys.argv[2]
cfg = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
VOXEL = cfg.get("voxel", 0.0007)
HAND_VERTS = cfg.get("handVerts", 9000)
FOOT_VERTS = cfg.get("footVerts", 8000)

body = read_glb(src)
names = list(body["names"])
parents = list(body["parents"])
rest = {n: body["rest"][i].copy() for i, n in enumerate(names)}
P0 = body["positions"]
F0 = body["faces"]
NB0 = len(names)
W0 = np.zeros((len(P0), NB0))
for k in range(4):
    np.add.at(W0, (np.arange(len(P0)), body["joints"][:, k]), body["weights"][:, k])

# 大きさ: 女性 v2 の腕（上腕 + 前腕 0.4336）・脚（太もも〜足首 0.75）を 1 とする
arm_len = np.linalg.norm(rest["leftLowerArm"] - rest["leftUpperArm"]) + np.linalg.norm(rest["leftHand"] - rest["leftLowerArm"])
leg_len = np.linalg.norm(rest["leftLowerLeg"] - rest["leftUpperLeg"]) + np.linalg.norm(rest["leftFoot"] - rest["leftLowerLeg"])
HS = cfg.get("handScale", arm_len / 0.4336)
FS = cfg.get("footScale", leg_len / 0.7501)
HW = cfg.get("handWidth", 1.0)
FW = cfg.get("footWidth", 1.0)
print("BUILD scale hand", round(HS, 3), "foot", round(FS, 3))


# ---------------- 距離場の部品 ----------------
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def rot(axis, deg):
    axis = unit(axis)
    a = np.radians(deg)
    K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def ellipsoid(X, c, axes, radii):
    """axes: 3x3 の行が軸。近似の距離（中の形には十分）"""
    q = (X - c) @ np.asarray(axes).T
    r = np.asarray(radii)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


class Chain:
    """指: 点の列（関節）と太さ。断面は楕円（横 1 : 縦 thick）。dorsal は爪の側"""

    def __init__(self, joints, radii_fn, dorsals, thick):
        self.joints = [np.asarray(j, float) for j in joints]
        self.radii_fn = radii_fn
        self.dorsals = dorsals
        self.thick = thick
        # 細かい点に分ける（関節のふくらみ・くびれを太さに入れる）
        pts, rs, frames = [], [], []
        total = sum(np.linalg.norm(self.joints[i + 1] - self.joints[i]) for i in range(len(self.joints) - 1))
        s0 = 0.0
        for i in range(len(self.joints) - 1):
            a, b = self.joints[i], self.joints[i + 1]
            L = np.linalg.norm(b - a)
            d = (b - a) / L
            n = dorsals[i] - d * np.dot(dorsals[i], d)
            n = n / np.linalg.norm(n)
            m = 8
            for k in range(m + (1 if i == len(self.joints) - 2 else 0)):
                t = k / m
                pts.append(a + (b - a) * t)
                rs.append(radii_fn(i, t, (s0 + L * t) / total))
                frames.append((d, n))
            s0 += L
        self.pts = np.array(pts)
        self.rs = np.array(rs)
        self.frames = frames

    def sdf(self, X):
        out = np.full(len(X), 1e3)
        for k in range(len(self.pts) - 1):
            a, b = self.pts[k], self.pts[k + 1]
            d, n = self.frames[k]
            s = np.cross(d, n)
            L = np.linalg.norm(b - a)
            q = X - a
            xd = q @ d
            xn = q @ n
            xs = q @ s
            t = np.clip(xd / L, 0, 1)
            r = self.rs[k] + (self.rs[k + 1] - self.rs[k]) * t
            dist = np.sqrt((xd - t * L) ** 2 + (xn / self.thick) ** 2 + xs**2) - r
            out = np.minimum(out, dist)
        return out

    def bbox(self, margin):
        lo = (self.pts - self.rs[:, None]).min(0) - margin
        hi = (self.pts + self.rs[:, None]).max(0) + margin
        return lo, hi


def boxed(fn, X, lo, hi):
    """箱の外は遠い値（計算を省く）"""
    m = np.all((X >= lo) & (X <= hi), axis=1)
    out = np.full(len(X), 0.05)
    if m.any():
        out[m] = fn(X[m])
    return out


def profile(r0, r1, joint_bulge=0.05, waist=0.03, nseg=3):
    """指の太さ: 付け根 r0 → 先 r1、関節で少しふくらみ、節の中ほどで少しくびれる"""

    def fn(seg, t, s):
        r = r0 + (r1 - r0) * s
        bulge = joint_bulge * (np.exp(-((t / 0.22) ** 2)) if seg > 0 else 0)
        if seg < nseg - 1:
            bulge += joint_bulge * np.exp(-(((1 - t) / 0.22) ** 2))
        r *= 1 + bulge - waist * np.sin(np.pi * t) ** 2
        return r

    return fn


def ring_profile(points_vw, n=180):
    """切り口の輪（局所座標の (v, w) の点）→ 中心と角度ごとの半径"""
    c = points_vw.mean(0)
    q = points_vw - c
    ang = np.arctan2(q[:, 1], q[:, 0])
    rad = np.linalg.norm(q, axis=1)
    order = np.argsort(ang)
    ang, rad = ang[order], rad[order]
    grid = np.linspace(-np.pi, np.pi, n, endpoint=False)
    r = np.interp(grid, np.concatenate([ang - 2 * np.pi, ang, ang + 2 * np.pi]), np.concatenate([rad, rad, rad]))
    return c, r


def star_r(theta, table):
    n = len(table)
    x = (theta + np.pi) / (2 * np.pi) * n
    i0 = np.floor(x).astype(int) % n
    f = x - np.floor(x)
    return table[i0] * (1 - f) + table[(i0 + 1) % n] * f


def plane_section(P, F, origin, axis_u, axis_v, axis_w, u0):
    """メッシュを u = u0 の面で切った点（局所 (v, w)）"""
    U = (P - origin) @ axis_u
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    a, b = U[E[:, 0]] - u0, U[E[:, 1]] - u0
    m = (a * b) < 0
    E, a, b = E[m], a[m], b[m]
    t = a / (a - b)
    X = P[E[:, 0]] + (P[E[:, 1]] - P[E[:, 0]]) * t[:, None]
    return np.stack([(X - origin) @ axis_v, (X - origin) @ axis_w], 1)


def evaluate(sdf, lo, hi, h):
    nx, ny, nz = [int(np.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]
    vol = np.empty((nx, ny, nz), np.float32)
    ys = lo[1] + np.arange(ny) * h
    zs = lo[2] + np.arange(nz) * h
    Y, Z = np.meshgrid(ys, zs, indexing="ij")
    slab = 6
    for i0 in range(0, nx, slab):
        xs = lo[0] + np.arange(i0, min(nx, i0 + slab)) * h
        X = np.stack([np.repeat(xs, Y.size), np.tile(Y.ravel(), len(xs)), np.tile(Z.ravel(), len(xs))], 1)
        vol[i0 : i0 + len(xs)] = sdf(X).reshape(len(xs), ny, nz)
    verts, faces, _, _ = marching_cubes(vol, 0.0, spacing=(h, h, h))
    verts += lo
    # 外向きにそろえる
    v = verts[faces]
    vol_sign = np.einsum("ij,ij->i", v[:, 0], np.cross(v[:, 1], v[:, 2])).sum()
    if vol_sign < 0:
        faces = faces[:, ::-1]
    return verts.astype(np.float64), faces.astype(np.int64)


def write_ply(path, V, F):
    with open(path, "wb") as f:
        f.write(f"ply\nformat binary_little_endian 1.0\nelement vertex {len(V)}\nproperty float x\nproperty float y\nproperty float z\nelement face {len(F)}\nproperty list uchar int vertex_indices\nend_header\n".encode())
        f.write(V.astype("<f4").tobytes())
        rec = np.zeros(len(F), dtype=[("n", "u1"), ("i", "<i4", 3)])
        rec["n"] = 3
        rec["i"] = F
        f.write(rec.tobytes())


def read_ply(path):
    data = open(path, "rb").read()
    end = data.index(b"end_header\n") + len(b"end_header\n")
    header = data[:end].decode()
    nv = int(header.split("element vertex ")[1].split()[0])
    nf = int(header.split("element face ")[1].split()[0])
    props = [ln.split()[-1] for ln in header.split("element vertex")[1].split("element face")[0].splitlines() if ln.startswith("property")]
    stride = 4 * len(props)
    V = np.frombuffer(data, "<f4", count=nv * len(props), offset=end).reshape(nv, len(props))[:, :3].astype(np.float64)
    off = end + nv * stride
    F = []
    raw = data[off:]
    pos = 0
    for _ in range(nf):
        n = raw[pos]
        idx = np.frombuffer(raw, "<i4", count=n, offset=pos + 1)
        if n == 3:
            F.append(idx)
        else:
            for k in range(1, n - 1):
                F.append([idx[0], idx[k], idx[k + 1]])
        pos += 1 + 4 * n
    return V, np.array(F, np.int64)


def decimate(V, F, target):
    """Blender の Decimate（折りたたみ）で点を減らす"""
    with tempfile.TemporaryDirectory() as tmp:
        a, b = os.path.join(tmp, "in.ply"), os.path.join(tmp, "out.ply")
        write_ply(a, V, F)
        ratio = min(1.0, target / max(1, len(V)))
        r = subprocess.run([BLENDER, "-b", "--factory-startup", "--python", os.path.join(HERE, "doll_decimate_blender.py"), "--", a, b, str(ratio)], capture_output=True, text=True)
        if not os.path.exists(b):
            print(r.stdout[-2000:], r.stderr[-2000:])
            raise RuntimeError("decimate failed")
        return read_ply(b)


def neighbors_of(n, F):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    E = np.concatenate([E, E[:, ::-1]])
    E = np.unique(E, axis=0)
    return E


def laplacian(V, E, mask, lam):
    acc = np.zeros_like(V)
    cnt = np.zeros(len(V))
    np.add.at(acc, E[:, 0], V[E[:, 1]])
    np.add.at(cnt, E[:, 0], 1)
    avg = acc / np.maximum(cnt, 1)[:, None]
    out = V.copy()
    out[mask] += lam * (avg[mask] - V[mask])
    return out


def taubin(V, F, mask=None, iters=4, lam=0.5, mu=-0.53):
    E = neighbors_of(len(V), F)
    if mask is None:
        mask = np.ones(len(V), bool)
    for _ in range(iters):
        V = laplacian(V, E, mask, lam)
        V = laplacian(V, E, mask, mu)
    return V


def smooth_field(values, E, mask, iters, keep=0.5):
    acc_n = np.zeros(len(values))
    np.add.at(acc_n, E[:, 0], 1)
    for _ in range(iters):
        acc = np.zeros_like(values)
        np.add.at(acc, E[:, 0], values[E[:, 1]])
        avg = acc / np.maximum(acc_n, 1)[:, None]
        values = np.where(mask[:, None], values * keep + avg * (1 - keep), values)
    return values


def boundary_loops(F):
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    key = np.sort(E, 1)
    _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    b = E[cnt[inv.ravel()] == 1]
    nxt = {int(a): int(c) for a, c in b}
    loops, seen = [], set()
    for s in list(nxt):
        if s in seen:
            continue
        loop, v = [], s
        while v not in seen and v in nxt:
            seen.add(v)
            loop.append(v)
            v = nxt[v]
        loops.append(loop)
    return loops


def zipper(loopA, loopB, angA, angB):
    """角度で並べた 2 つの輪を三角形でつなぐ"""
    oa = np.argsort(angA)
    ob = np.argsort(angB)
    A = [loopA[i] for i in oa]
    B = [loopB[i] for i in ob]
    aa = np.sort(angA)
    bb = np.sort(angB)
    # B を A の先頭に近い角度から始める
    shift = int(np.argmin(np.abs(np.angle(np.exp(1j * (bb - aa[0]))))))
    B = B[shift:] + B[:shift]
    bb = np.concatenate([bb[shift:], bb[:shift] + 2 * np.pi])
    bb = np.where(bb < aa[0] - np.pi, bb + 2 * np.pi, bb)
    na, nb = len(A), len(B)
    aa_ext = np.concatenate([aa, [aa[0] + 2 * np.pi]])
    bb_ext = np.concatenate([bb, [bb[0] + 2 * np.pi]])
    i = j = 0
    tris = []
    while i < na or j < nb:
        if j >= nb or (i < na and aa_ext[i + 1] <= bb_ext[j + 1]):
            tris.append((A[i % na], A[(i + 1) % na], B[j % nb]))
            i += 1
        else:
            tris.append((A[i % na], B[(j + 1) % nb], B[j % nb]))
            j += 1
    return np.array(tris, np.int64)


# ---------------- 手（左手の局所座標: u 指先へ、v 手の甲、w 親指の側） ----------------
FINGERS = ["Index", "Middle", "Ring", "Little"]


def hand_design():
    s = HS
    sw = HS * HW
    # 付け根の関節（MCP）の位置（u, v, w）と開きの角度（度、+ が親指の側）、節の長さ、太さ（付け根・先の半径）
    spec = {
        "Index": dict(mcp=(0.090, 0.0, 0.0225), ang=5.0, lens=(0.0365, 0.0222, 0.0190), r=(0.0086, 0.0066)),
        "Middle": dict(mcp=(0.093, 0.0005, 0.0035), ang=0.0, lens=(0.0395, 0.0250, 0.0200), r=(0.0089, 0.0068)),
        "Ring": dict(mcp=(0.0885, 0.0, -0.0150), ang=-5.0, lens=(0.0372, 0.0236, 0.0195), r=(0.0083, 0.0064)),
        "Little": dict(mcp=(0.0800, -0.001, -0.0320), ang=-11.0, lens=(0.0292, 0.0180, 0.0168), r=(0.0072, 0.0055)),
    }
    out = {}
    for f, sp in spec.items():
        mcp = np.array([sp["mcp"][0] * s, sp["mcp"][1] * s, sp["mcp"][2] * sw])
        d = unit([np.cos(np.radians(sp["ang"])), 0, np.sin(np.radians(sp["ang"]))])
        joints = [mcp]
        for L in sp["lens"]:
            joints.append(joints[-1] + d * L * s)
        out[f] = dict(joints=joints, r=(sp["r"][0] * sw, sp["r"][1] * sw), dorsal=np.array([0, 1.0, 0]), dir=d)
    # 親指: CMC（母指球の中）から。中手骨は手のひらの面から下へ、外へ。指先へ向かって少しずつ人さし指の側へ戻る
    cmc = np.array([0.024 * s, -0.008 * s, 0.016 * sw])
    # rot([0,1,0], -a) は +X を +Z（親指の側）へ、rot([0,0,1], -b) は下（手のひらの側）へ
    d1 = unit(rot([0, 1, 0], -34) @ rot([0, 0, 1], -26) @ np.array([1.0, 0, 0]))
    d2 = unit(rot([0, 1, 0], 8) @ rot([0, 0, 1], 8) @ d1)
    d3 = unit(rot([0, 1, 0], 5) @ rot([0, 0, 1], 5) @ d2)
    j = [cmc, cmc + d1 * 0.040 * s]
    j.append(j[-1] + d2 * 0.0285 * s)
    j.append(j[-1] + d3 * 0.0250 * s)
    # 爪の向き: 手の甲（+v）を親指の軸のまわりに外（+w）へ回す
    dors = [rot(d, 60) @ np.array([0, 1.0, 0]) for d in (d1, d2, d3)]
    out["Thumb"] = dict(joints=j, r=(0.0104 * sw, 0.0078 * sw), dorsals=dors, dir=d3)
    return out


def hand_sdf_builder(design, ring):
    """ring: (中心 (v, w), 角度ごとの半径, 切り口の u)"""
    s = HS
    sw = HS * HW
    chains = {}
    for f in FINGERS:
        dz = design[f]
        chains[f] = Chain(dz["joints"], profile(dz["r"][0], dz["r"][1], 0.045, 0.035), [dz["dorsal"]] * 3, 0.86)
    tz = design["Thumb"]

    def thumb_r(seg, t, sfrac):
        r0, r1 = tz["r"]
        base = [1.18, 1.0, 0.96][seg] * (r0 + (r1 - r0) * sfrac)
        if seg == 0:
            base *= 1.0 + 0.10 * np.sin(np.pi * t)  # 母指球の中の太さ
        return base * (1 + 0.04 * np.exp(-((t / 0.2) ** 2)) - 0.03 * np.sin(np.pi * t) ** 2 * (seg > 0))

    chains["Thumb"] = Chain(tz["joints"], thumb_r, tz["dorsals"], 0.82)
    boxes = {f: c.bbox(0.012) for f, c in chains.items()}
    ring_c, ring_r, u_cut = ring

    def nails(X):
        out = np.full(len(X), 1e3)
        for f, c in chains.items():
            j = c.joints
            a, b = j[-2], j[-1]
            d = unit(b - a)
            n = c.frames[-1][1]
            L = np.linalg.norm(b - a)
            r = c.rs[-1] * 1.0 + 0.0
            rr = c.rs[-6]
            center = a + d * (L * 0.62) + n * (rr * c.thick * 0.80)
            side = np.cross(d, n)
            out = np.minimum(out, ellipsoid(X, center, [d, n, side], [L * 0.36, 0.0011 * s, rr * 0.72]))
        return out

    def palm(X):
        u, v, w = X[:, 0], X[:, 1], X[:, 2]
        # 中手骨（平たい棒）を混ぜて手のひらの板にする
        base_w = {"Index": 0.0145, "Middle": 0.0035, "Ring": -0.0085, "Little": -0.0185}
        d = np.full(len(X), 1e3)
        for f in FINGERS:
            mcp = design[f]["joints"][0]
            a = np.array([0.016 * s, 0.0, base_w[f] * sw])
            b = mcp
            ax = unit(b - a)
            side = unit(np.cross(ax, [0, 1, 0]))
            up = np.cross(side, ax)
            c = (a + b) / 2
            L = np.linalg.norm(b - a)
            rw = {"Index": 0.0108, "Middle": 0.0108, "Ring": 0.0102, "Little": 0.0098}[f] * sw
            e = ellipsoid(X, c, [ax, up, side], [L * 0.5 + 0.006 * s, 0.0118 * s, rw])
            d = smin(d, e, 0.011 * s)
        # 手根（手首の付け根の塊）
        d = smin(d, ellipsoid(X, np.array([0.016 * s, -0.001 * s, 0.000]), np.eye(3), [0.024 * s, 0.0145 * s, 0.0268 * sw]), 0.014 * s)
        # 母指球（親指の中手骨に沿う）
        cmc = tz["joints"][0]
        mc = tz["joints"][1]
        ax = unit(mc - cmc)
        side = unit(np.cross(ax, [0, 1, 0]))
        up = np.cross(side, ax)
        thenar_c = cmc + (mc - cmc) * 0.42 + np.array([-0.002 * s, -0.003 * s, -0.006 * sw])
        d = smin(d, ellipsoid(X, thenar_c, [ax, up, side], [0.028 * s, 0.0128 * s, 0.0160 * sw]), 0.017 * s)
        # 親指と人さし指の間の水かき（薄い板）
        im = design["Index"]["joints"][0]
        a = cmc + (mc - cmc) * 0.55
        b = mc + (tz["joints"][2] - mc) * 0.25
        for t_ in (0.0, 0.5, 1.0):
            p0 = a + (b - a) * t_
            c = (p0 + im) / 2 + np.array([-0.006 * s, -0.001 * s, 0])
            ax2 = unit(im - p0)
            up2 = unit(np.cross(ax2, unit(b - a)))
            if up2[1] < 0:
                up2 = -up2
            side2 = np.cross(up2, ax2)
            d = smin(d, ellipsoid(X, c + np.array([0, 0.002 * s, 0]), [ax2, up2, side2], [np.linalg.norm(im - p0) * 0.5, 0.0060 * s, 0.0065 * s]), 0.013 * s)
        # 小指球
        d = smin(d, ellipsoid(X, np.array([0.046 * s, -0.0045 * s, -0.0225 * sw]), np.eye(3), [0.031 * s, 0.0108 * s, 0.0115 * sw]), 0.010 * s)
        # 指の付け根のふくらみ（手のひらの側）
        for f in FINGERS:
            m = design[f]["joints"][0]
            d = smin(d, ellipsoid(X, m + np.array([-0.006 * s, -0.0040 * s, 0]), np.eye(3), [0.013 * s, 0.0070 * s, design[f]["r"][0] * 1.1]), 0.009 * s)
        # 手のひらのくぼみ
        hollow = ellipsoid(X, np.array([0.050 * s, -0.0255 * s, -0.001 * sw]), np.eye(3), [0.026 * s, 0.0145 * s, 0.016 * sw])
        d = smax(d, -hollow, 0.008 * s)
        # 手の甲は少し平らに（上を切る）
        d = smax(d, v - (0.0115 * s + 0.002 * s * np.clip(1 - np.abs(w) / (0.03 * sw), 0, 1) + 0.005 * s * smoothstep(0.06 * s, 0.01 * s, u)), 0.006 * s)
        return d

    def wrist(X):
        u, v, w = X[:, 0], X[:, 1], X[:, 2]
        # 切り口の輪 → 手首の楕円
        t = smoothstep(u_cut, 0.004 * s, u)
        cv = ring_c[0] * (1 - t) + (-0.001 * s) * t
        cw = ring_c[1] * (1 - t) + (0.000) * t
        qv, qw = v - cv, w - cw
        theta = np.arctan2(qw, qv)
        rho = np.hypot(qv, qw)
        a_w, b_v = 0.0272 * sw, 0.0172 * s
        r_ell = 1.0 / np.sqrt((np.cos(theta) / b_v) ** 2 + (np.sin(theta) / a_w) ** 2)
        R = star_r(theta, ring_r) * (1 - t) + r_ell * t
        # 手首の先は手根の大きさへ細らせて手のひらに埋める
        R = R * (1 - 0.10 * smoothstep(0.005 * s, 0.032 * s, u))
        lateral = (rho - R) * 0.92
        cap = (u_cut - 0.012) - u
        cap2 = u - 0.034 * s
        return smax(np.maximum(lateral, cap), cap2, 0.012 * s)

    def sdf(X):
        d = boxed(palm, X, np.array([-0.02 * s, -0.04 * s, -0.05 * sw]), np.array([0.12 * s, 0.03 * s, 0.06 * sw]))
        d = smin(d, wrist(X), 0.018 * s)
        fingers = np.full(len(X), 1e3)
        for f, c in chains.items():
            lo, hi = boxes[f]
            fingers = np.minimum(fingers, boxed(c.sdf, X, lo, hi))
        d = smin(d, fingers, 0.0055 * s)
        lo = np.min([c.joints[-2] for c in chains.values()], 0) - 0.015
        hi = np.max([c.joints[-1] for c in chains.values()], 0) + 0.015
        d = smin(d, boxed(nails, X, lo, hi), 0.0007 * s)
        return d

    return sdf, chains


# ---------------- 足（左足の局所座標: x 外、y 上（地面 0 からの高さ）、z 前。原点は足首の真下の地面） ----------------
def foot_design():
    s, sw = FS, FS * FW
    # 足指の付け根（MTP）・向き（度、+ が外）・節の長さ・太さ
    spec = [
        dict(mtp=(-0.0250, 0.0200, 0.150), ang=-1.0, lens=(0.0280, 0.0235), r=(0.0124, 0.0113), drop=(-0.19, -0.26), thick=0.74),
        dict(mtp=(-0.0048, 0.0168, 0.154), ang=0.5, lens=(0.0175, 0.0100, 0.0108), r=(0.0080, 0.0074), drop=(0.02, -0.55, -0.42), thick=0.80),
        dict(mtp=(0.0112, 0.0158, 0.148), ang=3.0, lens=(0.0160, 0.0093, 0.0102), r=(0.0077, 0.0071), drop=(0.02, -0.55, -0.42), thick=0.80),
        dict(mtp=(0.0262, 0.0148, 0.138), ang=6.0, lens=(0.0145, 0.0085, 0.0094), r=(0.0074, 0.0068), drop=(0.0, -0.52, -0.40), thick=0.81),
        dict(mtp=(0.0398, 0.0138, 0.124), ang=9.5, lens=(0.0123, 0.0072, 0.0083), r=(0.0070, 0.0065), drop=(-0.04, -0.48, -0.38), thick=0.82),
    ]
    out = []
    for sp in spec:
        m = np.array([sp["mtp"][0] * sw, sp["mtp"][1] * s, sp["mtp"][2] * s])
        h = unit([np.sin(np.radians(sp["ang"])), 0, np.cos(np.radians(sp["ang"]))])
        joints = [m]
        for L, dr in zip(sp["lens"], sp["drop"]):
            d = unit(h + np.array([0, dr, 0]))
            joints.append(joints[-1] + d * L * s)
        out.append(dict(joints=joints, r=(sp["r"][0] * sw, sp["r"][1] * sw), thick=sp["thick"]))
    return out


def foot_sdf_builder(design, ring, ankle_y):
    s, sw = FS, FS * FW
    chains = []
    for k, dz in enumerate(design):
        if k == 0:
            fn = profile(dz["r"][0], dz["r"][1], 0.04, 0.02, 2)
        else:
            fn = profile(dz["r"][0], dz["r"][1], 0.06, 0.05, 3)
        j = dz["joints"]
        dors = []
        for i in range(len(j) - 1):
            d = unit(j[i + 1] - j[i])
            dors.append(unit(np.array([0, 1.0, 0]) - d * d[1]))
        chains.append(Chain(j, fn, dors, dz["thick"]))
    boxes = [c.bbox(0.01) for c in chains]
    ring_c, ring_r, y_cut = ring
    mtp = np.array([d["joints"][0] for d in design])

    def nails(X):
        out = np.full(len(X), 1e3)
        for k, c in enumerate(chains):
            a, b = c.joints[-2], c.joints[-1]
            d = unit(b - a)
            n = c.frames[-1][1]
            L = np.linalg.norm(b - a)
            rr = c.rs[-5]
            center = a + d * (L * (0.62 if k == 0 else 0.58)) + n * (rr * c.thick * 0.80)
            side = np.cross(d, n)
            out = np.minimum(out, ellipsoid(X, center, [d, n, side], [L * (0.36 if k == 0 else 0.30), 0.0010 * s, rr * (0.74 if k == 0 else 0.62)]))
        return out

    # 足の本体: z ごとの断面（横 xmin〜xmax、高さ ybot〜ytop の超楕円。上は丸く、足裏は平たく）
    kz = np.array([-0.063, -0.056, -0.045, -0.032, -0.014, 0.006, 0.026, 0.048, 0.073, 0.098, 0.120, 0.139, 0.157, 0.172]) * s
    kxmin = np.array([-0.006, -0.0165, -0.0220, -0.0245, -0.0258, -0.0272, -0.0298, -0.0338, -0.0378, -0.0408, -0.0423, -0.0425, -0.0410, -0.0380]) * sw
    kxmax = np.array([0.012, 0.0215, 0.0265, 0.0282, 0.0292, 0.0306, 0.0332, 0.0368, 0.0408, 0.0438, 0.0458, 0.0458, 0.0435, 0.0370]) * sw
    kybot = np.array([0.022, 0.0075, 0.0015, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0010, 0.0030, 0.0065]) * s
    kytop = np.array([0.034, 0.050, 0.066, 0.100, 0.104, 0.098, 0.084, 0.066, 0.051, 0.041, 0.033, 0.028, 0.0245, 0.0215]) * s

    def interp(z, k):
        return np.interp(z, kz, k)

    def body(X):
        x, y, z = X[:, 0], X[:, 1], X[:, 2]
        zc = np.clip(z, kz[0], kz[-1])
        x0, x1 = interp(zc, kxmin), interp(zc, kxmax)
        y0, y1 = interp(zc, kybot), interp(zc, kytop)
        cx, ax = (x0 + x1) / 2, (x1 - x0) / 2
        # 断面の中心の高さ: 足裏から 0.42（下が平たい）
        cy = y0 + (y1 - y0) * 0.40
        by_top = y1 - cy
        by_bot = cy - y0
        qx = np.abs(x - cx) / ax
        # 甲は内側が高く外側が低い
        tl = np.clip((x - x0) / (x1 - x0), 0, 1)
        by_top = by_top * (1.06 - 0.30 * tl)
        qy = np.where(y > cy, (y - cy) / by_top, (cy - y) / by_bot)
        n = np.where(y > cy, 2.2, 3.0)
        f = (qx**n + qy**n) ** (1 / n)
        d = (f - 1) * np.minimum(ax, np.where(y > cy, by_top, by_bot)) * 0.9
        # かかとの後ろ・前の端を丸く
        d = np.maximum(d, (kz[0] - z) * 1.0)
        # 足首より上は細くして脚の筒に任せる
        d = smax(d, (y - (ankle_y - 0.004 * s)) * 0.7, 0.03 * s)
        # 前は MTP の線に沿って斜めに切って丸める（親指の側が前）
        zf = np.interp(x, [-0.045 * sw, 0.048 * sw], [0.170 * s, 0.132 * s])
        d = smax(d, z - zf, 0.014 * s)
        # 土踏まず（内側の足裏を持ち上げる）
        arch = ellipsoid(X, np.array([-0.033 * sw, -0.008 * s, 0.046 * s]), np.eye(3), [0.022 * sw, 0.025 * s, 0.050 * s])
        d = smax(d, -arch, 0.02 * s)
        # 足の甲の骨（中足骨）の筋をうっすら
        for k in range(5):
            b = mtp[k]
            a = np.array([b[0] * 0.55, 0.050 * s - 0.004 * s * k, 0.040 * s])
            ax_ = unit(b - a)
            side = unit(np.cross([0, 1.0, 0], ax_))
            up = np.cross(ax_, side)
            r = [0.0115, 0.0085, 0.0082, 0.0080, 0.0082][k]
            e = ellipsoid(X, (a + b) / 2, [ax_, up, side], [np.linalg.norm(b - a) * 0.5 + 0.004 * s, r * s, r * sw * 1.1])
            d = smin(d, e, 0.010 * s)
        # 拇指球・足指の付け根の肉（足裏）
        for k in range(5):
            r = [0.0125, 0.0090, 0.0086, 0.0083, 0.0080][k]
            c = mtp[k] + np.array([0, -0.0055 * s, -0.003 * s])
            d = smin(d, ellipsoid(X, c, np.eye(3), [r * sw * 1.05, r * s * 0.95, r * s * 1.2]), 0.008 * s)
        # かかとの丸み（後ろ下）
        d = smin(d, ellipsoid(X, np.array([0.003 * sw, 0.026 * s, -0.040 * s]), np.eye(3), [0.0255 * sw, 0.026 * s, 0.024 * s]), 0.012 * s)
        # くるぶし（内は高く前、外は低く後ろ）
        d = smin(d, ellipsoid(X, np.array([-0.0195 * sw, ankle_y - 0.006 * s, 0.002 * s]), np.eye(3), [0.0075 * sw, 0.010 * s, 0.009 * s]), 0.006 * s)
        d = smin(d, ellipsoid(X, np.array([0.0205 * sw, ankle_y - 0.015 * s, -0.008 * s]), np.eye(3), [0.0075 * sw, 0.010 * s, 0.009 * s]), 0.006 * s)
        return d

    def leg(X):
        x, y, z = X[:, 0], X[:, 1], X[:, 2]
        t = smoothstep(y_cut, ankle_y + 0.004 * s, y)
        # 足首: 横 0.028、前後 0.027、後ろ（アキレス腱）は細く
        cx = ring_c[0] * (1 - t) + 0.000 * t
        cz = ring_c[1] * (1 - t) + (-0.005 * s) * t
        qx, qz = x - cx, z - cz
        theta = np.arctan2(qz, qx)
        rho = np.hypot(qx, qz)
        a_x, b_z = 0.0255 * sw, 0.0255 * s
        r_ell = 1.0 / np.sqrt((np.cos(theta) / a_x) ** 2 + (np.sin(theta) / b_z) ** 2)
        r_ell = r_ell * (1 - 0.18 * np.clip(-np.sin(theta), 0, 1) ** 3)
        R = star_r(theta, ring_r) * (1 - t) + r_ell * t
        lateral = (rho - R) * 0.92
        cap = y - (y_cut + 0.012)
        cap2 = (ankle_y - 0.05 * s) - y
        return np.maximum(np.maximum(lateral, cap), cap2)

    def sdf(X):
        d = boxed(body, X, np.array([-0.06 * sw, -0.01, -0.08 * s]), np.array([0.07 * sw, 0.11 * s, 0.18 * s]))
        d = smin(d, leg(X), 0.024 * s)
        toes = np.full(len(X), 1e3)
        for c, (lo, hi) in zip(chains, boxes):
            toes = np.minimum(toes, boxed(c.sdf, X, lo, hi))
        d = smin(d, toes, 0.0045 * s)
        lo = np.min([c.joints[1] for c in chains], 0) - 0.02
        hi = np.max([c.joints[-1] for c in chains], 0) + 0.015
        d = smin(d, boxed(nails, X, lo, hi), 0.0006 * s)
        # 足裏を平らに（地面の下へ出さない）
        d = smax(d, -X[:, 1] + 0.0002, 0.0025 * s)
        return d

    return sdf, chains


# ---------------- 重み（局所座標で計算） ----------------
def chain_param(X, joints, back):
    """点 → 指の線（付け根の手前へ back だけ伸ばす）での位置 s（付け根 0）と横の距離"""
    j = [joints[0] - unit(joints[1] - joints[0]) * back] + list(joints)
    best_d = np.full(len(X), 1e9)
    best_s = np.zeros(len(X))
    acc = -back
    for i in range(len(j) - 1):
        a, b = j[i], j[i + 1]
        L = np.linalg.norm(b - a)
        d = (b - a) / L
        t = np.clip((X - a) @ d, 0, L)
        dist = np.linalg.norm(X - (a + d[None] * t[:, None]), axis=1)
        m = dist < best_d
        best_d[m] = dist[m]
        best_s[m] = acc + t[m]
        acc += L
    # 指先より先
    return best_s, best_d


def chain_weights(s, lens, bones, blends, base_bone, base_blend):
    """s に沿って base → bones[0] → bones[1] ... と混ぜる。lens は関節の間の長さ"""
    out = {}
    edges = [0.0] + list(np.cumsum(lens[:-1]))
    # 付け根の前は base
    w_prev = 1 - smoothstep(-base_blend[0], base_blend[1], s)
    out[base_bone] = w_prev
    remaining = 1 - w_prev
    for i, b in enumerate(bones):
        if i + 1 < len(bones):
            e = edges[i + 1]
            bl = blends[i]
            w_next = smoothstep(e - bl, e + bl, s)
            out[b] = remaining * (1 - w_next)
            remaining = remaining * w_next
        else:
            out[b] = remaining
    return out


# ---------------- 体を切って縫う ----------------
pieces = []  # (V_world, F, weights dict name→array, kind, side, cut info)
new_bones = {}  # name → (位置, 親)


def to_world(L, origin, ex, ey, ez):
    return origin + L[:, 0:1] * ex + L[:, 1:2] * ey + L[:, 2:3] * ez


def build_hand(side):
    sgn = 1 if side == "left" else -1
    origin = rest[f"{side}Hand"].copy()
    ex, ey, ez = np.array([sgn, 0, 0.0]), np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
    u_cut = -0.055 * HS
    sec = plane_section(P0, F0, origin, ex, ey, ez, u_cut)
    near = np.linalg.norm(sec, axis=1) < 0.06
    ring_c, ring_r = ring_profile(sec[near])
    design = hand_design()
    sdf, chains = hand_sdf_builder(design, (ring_c, ring_r, u_cut))
    if os.environ.get("DEBUG_THUMB"):
        c = chains["Thumb"]
        print("BUILD thumb joints", np.round(np.array(c.joints), 4).tolist())
        for t in np.linspace(0, 1, 25):
            k = t * (len(c.pts) - 1)
            i = int(min(k, len(c.pts) - 2))
            q = c.pts[i] + (c.pts[i + 1] - c.pts[i]) * (k - i)
            print("BUILD thumb", round(t, 2), np.round(sdf(q[None])[0], 4), np.round(c.sdf(q[None])[0], 4))
        sys.exit(0)
    lo = np.array([u_cut - 0.01, -0.06 * HS, -0.06 * HS * HW])
    hi = np.array([0.205 * HS, 0.035 * HS, 0.10 * HS * HW])
    cache = os.path.join(cfg["cacheDir"], f"hand-{side}.npz") if cfg.get("cacheDir") else None
    if cache and os.path.exists(cache):
        z = np.load(cache)
        V, F = z["V"], z["F"]
    else:
        V, F = evaluate(sdf, lo, hi, VOXEL)
        print("BUILD hand mc", side, len(V))
        V, F = decimate(V, F, HAND_VERTS)
        V = taubin(V, F, iters=3)
        if cache:
            np.savez(cache, V=V, F=F)
    print("BUILD hand dec", side, len(V))
    # 重み
    bones = {}
    wts = {}
    best = np.full(len(V), 1e9)
    member = np.full(len(V), -1)
    params = []
    all_f = FINGERS + ["Thumb"]
    for k, f in enumerate(all_f):
        c = chains[f]
        back = 0.07 * HS if f != "Thumb" else 0.03 * HS
        s_, d_ = chain_param(V, c.joints, back)
        rr = np.interp(np.clip(s_, 0, None), np.concatenate([[0], np.cumsum([np.linalg.norm(c.joints[i + 1] - c.joints[i]) for i in range(len(c.joints) - 1)])]), [c.rs[0], c.rs[8], c.rs[16], c.rs[-1]])
        score = d_ / rr
        m = score < best
        best[m] = score[m]
        member[m] = k
        params.append(s_)
    dense = {}
    for k, f in enumerate(all_f):
        c = chains[f]
        lens = [np.linalg.norm(c.joints[i + 1] - c.joints[i]) for i in range(3)]
        sel = member == k
        s_ = params[k][sel]
        if f == "Thumb":
            bn = [f"{side}ThumbMetacarpal", f"{side}ThumbProximal", f"{side}ThumbDistal"]
            ww = chain_weights(s_, lens, bn, [0.0065 * HS, 0.0055 * HS], f"{side}Hand", (0.016 * HS, 0.022 * HS))
        else:
            bn = [f"{side}{f}Proximal", f"{side}{f}Intermediate", f"{side}{f}Distal"]
            ww = chain_weights(s_, lens, bn, [0.0055 * HS, 0.0045 * HS], f"{side}Hand", (0.014 * HS, 0.007 * HS))
        for b, w in ww.items():
            dense.setdefault(b, np.zeros(len(V)))[sel] += w
        for i, b in enumerate(bn):
            bones[b] = (c.joints[i], None)
        tipname = f"{side}{f}Tip"
        bones[tipname] = (c.joints[3], None)
    # 指の付け根の間（水かき・甲）だけ重みをならす（指の重みは隣の指へは広げない）
    E = neighbors_of(len(V), F)
    keys = list(dense.keys())
    M = np.stack([dense[k] for k in keys], 1)
    hand_i = keys.index(f"{side}Hand")
    web = (M[:, hand_i] > 0.02) & (M[:, hand_i] < 0.98)
    grow = web.copy()
    for _ in range(2):
        g = np.zeros(len(V), bool)
        g[E[:, 0][grow[E[:, 1]]]] = True
        grow |= g
    M = smooth_field(M, E, grow, 6, 0.5)
    # 親指の付け根（母指球・水かき）は広くならす（回したときに皮膚が折れないように）
    th = [keys.index(f"{side}Thumb{x}") for x in ("Metacarpal", "Proximal")]
    zone = (M[:, th].sum(1) > 0.01) & (M[:, th[1]] < 0.5)
    for _ in range(3):
        g = np.zeros(len(V), bool)
        g[E[:, 0][zone[E[:, 1]]]] = True
        zone |= g
    M = smooth_field(M, E, zone, 14, 0.5)
    # 手首の筒: 前腕 → 手（切り口の近くは元の体の重みへ寄せる）
    u = V[:, 0]
    w_hand_stub = smoothstep(-0.016 * HS, 0.006 * HS, u)
    M = M * w_hand_stub[:, None]
    keys.append(f"{side}LowerArm")
    M = np.concatenate([M, (1 - w_hand_stub)[:, None]], 1)
    Vw = to_world(V, origin, ex, ey, ez)
    if sgn < 0:
        F = F[:, ::-1]
    bones_w = {b: to_world(p[None], origin, ex, ey, ez)[0] for b, (p, _) in bones.items()}
    return dict(V=Vw, Vl=V, F=F, keys=keys, M=M, bones=bones_w, origin=origin, ex=ex, ey=ey, ez=ez, u_cut=u_cut, kind="hand", side=side)


def build_foot(side):
    sgn = 1 if side == "left" else -1
    ankle = rest[f"{side}Foot"].copy()
    origin = np.array([ankle[0], 0.0, ankle[2]])
    ex, ey, ez = np.array([sgn, 0, 0.0]), np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
    y_cut = ankle[1] + 0.052 * FS
    # 輪: 局所座標の (x, z) を (v, w) として扱う
    sec = plane_section(P0, F0, origin, ey, ex, ez, y_cut)
    near = np.linalg.norm(sec, axis=1) < 0.07
    ring_c, ring_r = ring_profile(sec[near])
    design = foot_design()
    sdf, chains = foot_sdf_builder(design, (ring_c, ring_r, y_cut), ankle[1])
    lo = np.array([-0.06 * FS * FW, -0.002, -0.075 * FS])
    hi = np.array([0.065 * FS * FW, y_cut + 0.012, 0.235 * FS])
    cache = os.path.join(cfg["cacheDir"], f"foot-{side}.npz") if cfg.get("cacheDir") else None
    if cache and os.path.exists(cache):
        z = np.load(cache)
        V, F = z["V"], z["F"]
    else:
        V, F = evaluate(sdf, lo, hi, VOXEL)
        print("BUILD foot mc", side, len(V))
        V, F = decimate(V, F, FOOT_VERTS)
        V = taubin(V, F, iters=3)
        if cache:
            np.savez(cache, V=V, F=F)
    print("BUILD foot dec", side, len(V))
    bones = {}
    best = np.full(len(V), 1e9)
    member = np.full(len(V), -1)
    params = []
    for k, c in enumerate(chains):
        s_, d_ = chain_param(V, c.joints, 0.09 * FS)
        score = d_ / c.rs[0]
        m = score < best
        best[m] = score[m]
        member[m] = k
        params.append(s_)
    dense = {}
    for k, c in enumerate(chains):
        nj = len(c.joints) - 1
        lens = [np.linalg.norm(c.joints[i + 1] - c.joints[i]) for i in range(nj)]
        sel = member == k
        s_ = params[k][sel]
        if nj == 2:
            bn = [f"{side}Toe{k + 1}Proximal", f"{side}Toe{k + 1}Distal"]
            bl = [0.0045 * FS]
        else:
            bn = [f"{side}Toe{k + 1}Proximal", f"{side}Toe{k + 1}Intermediate", f"{side}Toe{k + 1}Distal"]
            bl = [0.0032 * FS, 0.0028 * FS]
        ww = chain_weights(s_, lens, bn, bl, f"{side}Toes", (0.006 * FS, 0.005 * FS))
        for b, w in ww.items():
            dense.setdefault(b, np.zeros(len(V)))[sel] += w
        for i, b in enumerate(bn):
            bones[b] = (c.joints[i], None)
        bones[f"{side}Toe{k + 1}Tip"] = (c.joints[-1], None)
    keys = list(dense.keys())
    M = np.stack([dense[k] for k in keys], 1)
    # 足の甲・足裏の付け根の側: 足 → つま先（MTP の線の手前 2.2cm から）
    toes_i = keys.index(f"{side}Toes")
    s_all = np.choose(member, params)
    w_foot = 1 - smoothstep(-0.026 * FS, -0.006 * FS, s_all)
    foot_col = M[:, toes_i] * w_foot
    M[:, toes_i] -= foot_col
    keys.append(f"{side}Foot")
    M = np.concatenate([M, foot_col[:, None]], 1)
    E = neighbors_of(len(V), F)
    ti = keys.index(f"{side}Toes")
    fi = keys.index(f"{side}Foot")
    web = (M[:, ti] + M[:, fi] > 0.02) & (M[:, ti] + M[:, fi] < 0.98)
    M = smooth_field(M, E, web, 4, 0.5)
    # すね → 足（足首の関節の高さで）
    ay = ankle[1]
    w_leg = smoothstep(ay - 0.004 * FS, ay + 0.03 * FS, V[:, 1]) * smoothstep(0.035 * FS, 0.0, V[:, 2] - 0.0)
    w_leg = np.where(V[:, 1] > ay + 0.03 * FS, 1.0, w_leg)
    M = M * (1 - w_leg)[:, None]
    keys.append(f"{side}LowerLeg")
    M = np.concatenate([M, w_leg[:, None]], 1)
    mtp = np.mean([c.joints[0] for c in chains], 0)
    bones[f"{side}Toes"] = (mtp, None)
    bones[f"{side}ToesTip"] = (mtp + np.array([0, 0, 0.045 * FS]), None)
    Vw = to_world(V, origin, ex, ey, ez)
    if sgn < 0:
        F = F[:, ::-1]
    bones_w = {b: to_world(p[None], origin, ex, ey, ez)[0] for b, (p, _) in bones.items()}
    # 局所の u（切る軸）は高さ
    return dict(V=Vw, Vl=V, F=F, keys=keys, M=M, bones=bones_w, origin=origin, ex=ey, ey=ex, ez=ez, u_cut=y_cut, kind="foot", side=side)


parts = []
for side in ("left", "right"):
    parts.append(build_hand(side))
    parts.append(build_foot(side))

# ---- 体から手・足を外す（面を切り口の面でちょうど切る） ----
def clip_mesh(P, F, A, sd):
    """sd > 0 の側を捨てる。切られた面は切り口の面で分ける。A は点ごとの値（重み・モーフ、補間する）"""
    out_v = sd > 0
    nout = out_v[F].sum(1)
    keep = F[nout == 0]
    cross = F[(nout == 1) | (nout == 2)]
    newP, newA, edge_id = [], [], {}
    base = len(P)

    def mid(a, b):
        key = (min(a, b), max(a, b))
        if key not in edge_id:
            t = sd[a] / (sd[a] - sd[b])
            edge_id[key] = base + len(newP)
            newP.append(P[a] + (P[b] - P[a]) * t)
            newA.append(A[a] + (A[b] - A[a]) * t)
        return edge_id[key]

    tris = []
    for f in cross:
        o = out_v[f]
        for r in range(3):
            if o[r] if o.sum() == 1 else not o[r]:
                break
        a, b, c = f[r], f[(r + 1) % 3], f[(r + 2) % 3]
        if o.sum() == 1:
            # a が外: b, c が中
            xab, xca = mid(a, b), mid(c, a)
            tris += [(xab, b, c), (xab, c, xca)]
        else:
            # a が中
            xab, xca = mid(a, b), mid(c, a)
            tris.append((a, xab, xca))
    P2 = np.concatenate([P, np.array(newP).reshape(-1, 3)])
    A2 = np.concatenate([A, np.array(newA).reshape(-1, A.shape[1])])
    F2 = np.concatenate([keep, np.array(tris, np.int64).reshape(-1, 3)])
    used = np.zeros(len(P2), bool)
    used[F2.ravel()] = True
    rm = -np.ones(len(P2), np.int64)
    rm[used] = np.arange(used.sum())
    return P2[used], rm[F2], A2[used]


def cut_sd(P, p, u):
    U = (P - p["origin"]) @ p["ex"]
    lat = P - p["origin"]
    lat = lat - np.outer(lat @ p["ex"], p["ex"])
    if p["kind"] == "hand":
        return np.where(np.linalg.norm(lat, axis=1) < 0.14, U - u, -1.0)
    # その側の脚（体の真ん中より外）で、足首から 25cm 以内
    near = (P[:, 0] * np.sign(p["origin"][0]) > 0.002) & (np.linalg.norm(lat, axis=1) < 0.25)
    return np.where(near, u - U, -1.0)


morph_names = list(body["morphs"].keys())
A0 = np.concatenate([W0] + [body["morphs"][k] for k in morph_names], 1)
Pb, Fb, Ab = P0, F0, A0
for p in parts:
    Pb, Fb, Ab = clip_mesh(Pb, Fb, Ab, cut_sd(Pb, p, p["u_cut"]))
print("BUILD body kept", len(Pb), "of", len(P0))

# ボーン（名前の並び: 元の順。新しい関節は後ろへ）
all_names = list(names)
bone_pos = {n: rest[n].copy() for n in names}
bone_parent = {n: (names[parents[i]] if parents[i] >= 0 else None) for i, n in enumerate(names)}
for p in parts:
    for b, pos in p["bones"].items():
        if b not in bone_pos:
            all_names.append(b)
        bone_pos[b] = pos
for side in ("left", "right"):
    for k in range(1, 6):
        if k == 1:
            chain = [f"{side}Toes", f"{side}Toe1Proximal", f"{side}Toe1Distal", f"{side}Toe1Tip"]
        else:
            chain = [f"{side}Toes", f"{side}Toe{k}Proximal", f"{side}Toe{k}Intermediate", f"{side}Toe{k}Distal", f"{side}Toe{k}Tip"]
        for a, b in zip(chain[:-1], chain[1:]):
            bone_parent[b] = a
    bone_parent[f"{side}ToesTip"] = f"{side}Toes"
    bone_parent[f"{side}Toes"] = f"{side}Foot"
    for f in FINGERS:
        chain = [f"{side}Hand"] + [f"{side}{f}{x}" for x in ("Proximal", "Intermediate", "Distal", "Tip")]
        for a, b in zip(chain[:-1], chain[1:]):
            bone_parent[b] = a
    chain = [f"{side}Hand"] + [f"{side}Thumb{x}" for x in ("Metacarpal", "Proximal", "Distal", "Tip")]
    for a, b in zip(chain[:-1], chain[1:]):
        bone_parent[b] = a
NB = len(all_names)
bidx = {n: i for i, n in enumerate(all_names)}

Wb = np.zeros((len(Pb), NB))
Wb[:, :NB0] = Ab[:, :NB0]
Mb = {k: Ab[:, NB0 + 3 * i : NB0 + 3 * i + 3] for i, k in enumerate(morph_names)}
tree_old = cKDTree(P0)
tree_body = cKDTree(Pb)

allP = [Pb]
allF = [Fb]
allW = [Wb]
allM = {k: [Mb[k]] for k in morph_names}
offset = len(Pb)
GAP = 0.004

for p in parts:
    V, F = p["V"], p["F"]
    u2 = p["u_cut"] + (GAP if p["kind"] == "hand" else -GAP)
    # 新しい形を切り口の少し先で切る（向きは体と逆）
    Un = (V - p["origin"]) @ p["ex"]
    sd = (u2 - Un) if p["kind"] == "hand" else (Un - u2)
    V2, F2, M2 = clip_mesh(V, F, p["M"], sd)
    U2 = (V2 - p["origin"]) @ p["ex"]
    loops_new = boundary_loops(F2)
    loop_new = max(loops_new, key=lambda lp: len(lp) if np.abs(U2[lp] - u2).max() < 1e-4 else 0)
    Ub = (Pb - p["origin"]) @ p["ex"]
    cand = []
    for lp in boundary_loops(Fb):
        q = Pb[lp] - p["origin"]
        lat = q - np.outer(q @ p["ex"], p["ex"])
        if np.abs(Ub[lp] - p["u_cut"]).max() < 1e-4 and np.linalg.norm(lat, axis=1).max() < 0.08:
            cand.append(lp)
    loop_b = max(cand, key=len)
    a1, a2 = p["ey"], p["ez"]
    ang_b = np.arctan2((Pb[loop_b] - p["origin"]) @ a2, (Pb[loop_b] - p["origin"]) @ a1)
    ang_n = np.arctan2((V2[loop_new] - p["origin"]) @ a2, (V2[loop_new] - p["origin"]) @ a1)
    nb_ = len(Pb)
    tris = zipper(list(loop_b), [x + nb_ for x in loop_new], ang_b, ang_n)
    allPtmp = np.concatenate([Pb, V2])
    nrm = np.cross(allPtmp[tris[:, 1]] - allPtmp[tris[:, 0]], allPtmp[tris[:, 2]] - allPtmp[tris[:, 0]])
    cen = allPtmp[tris].mean(1) - p["origin"]
    cen = cen - np.outer(cen @ p["ex"], p["ex"])
    if np.einsum("ij,ij->i", nrm, cen).sum() < 0:
        tris = tris[:, ::-1]
    tris = np.where(tris >= nb_, tris - nb_ + offset, tris)
    Wn = np.zeros((len(V2), NB))
    for j, k in enumerate(p["keys"]):
        Wn[:, bidx[k]] += M2[:, j]
    dist_cut = np.abs(U2 - p["u_cut"])
    blend = 1 - smoothstep(0.006, 0.022, dist_cut)
    dd, ii = tree_body.query(V2, k=6)
    ww = 1 / np.maximum(dd, 1e-5)
    ww /= ww.sum(1, keepdims=True)
    Wk = np.einsum("nk,nkb->nb", ww, Wb[ii])
    Wn = Wn * (1 - blend[:, None]) + Wk * blend[:, None]
    dd, ii = tree_old.query(V2, k=6)
    ww = 1 / np.maximum(dd, 1e-5)
    ww /= ww.sum(1, keepdims=True)
    for k in morph_names:
        allM[k].append(np.einsum("nk,nkd->nd", ww, body["morphs"][k][ii]))
    allP.append(V2)
    allF.append(F2 + offset)
    allF.append(tris)
    allW.append(Wn)
    offset += len(V2)
    print("BUILD seam", p["kind"], p["side"], len(loop_b), len(loop_new))

P = np.concatenate(allP)
F = np.concatenate(allF)
W = np.concatenate(allW)
morphs = {k: np.concatenate(v) for k, v in allM.items()}
# 縫い目のまわりをならす
mask = np.zeros(len(P), bool)
for p in parts:
    U = (P - p["origin"]) @ p["ex"]
    lat = P - p["origin"]
    lat = lat - np.outer(lat @ p["ex"], p["ex"])
    mask |= (np.abs(U - p["u_cut"]) < 0.014) & (np.linalg.norm(lat, axis=1) < 0.07)
P = taubin(P, F, mask, iters=6)
E = neighbors_of(len(P), F)
W = smooth_field(W, E, mask, 4, 0.5)
W[W < 0.004] = 0
W /= W.sum(1, keepdims=True)

order = np.argsort(-W, axis=1)[:, :4]
w4 = np.take_along_axis(W, order, axis=1)
w4 /= w4.sum(1, keepdims=True)
order[w4 == 0] = 0

names_out = all_names
parents_out = [bidx[bone_parent[n]] if bone_parent.get(n) else -1 for n in names_out]
rest_out = np.array([bone_pos[n] for n in names_out])
write_glb(
    dst,
    dict(
        positions=P,
        faces=F,
        joints=order,
        weights=w4,
        morphs=morphs,
        names=names_out,
        parents=parents_out,
        rest=rest_out,
        extras=body["extras"],
        material=body["material"],
        mesh_name=body["mesh_name"],
    ),
)
# 確認用: 局所の点（手・足のレンダー）
print("DONE", dst, "verts", len(P), "faces", len(F), "bones", NB)
