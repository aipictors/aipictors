"""
3Dスタジオのデッサン人形（なめらかな一体の体）を、形の式（SDF）の足し合わせから作る。

形はすべてこのファイルの数字だけで決まる（市販の人形・スキャンは使わない）。
楕円体・先細りのカプセルをなめらかにつなぎ（smooth union）、マーチングキューブで面にする。
出力は面の点と三角形（npz）と、ボーンの位置（json）。続きは doll-build.py（Blender）。

座標は three.js と同じ: Y が上、+Z が正面、人物の左が +X。メートル。足元が y=0。
ボーンの位置は studio-doll-shape.ts の toDollDimensions（標準の体型・身長 1.6m）と同じにする。

使い方:
  uv venv .venv && uv pip install --python .venv/bin/python numpy scikit-image
  .venv/bin/python -I scripts/studio/doll-sdf.py <出力の dir>
"""

import json
import sys
from pathlib import Path

import numpy as np
from skimage.measure import marching_cubes

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
OUT.mkdir(parents=True, exist_ok=True)
# 面の細かさ（m）。指が 1.5cm くらいなので 1.6mm
H = 0.0016

# ---- ボーンの位置（toDollDimensions(標準, 1.6)） ----
D = dict(
    headRadius=0.104,
    neckRadius=0.0448,
    shoulderHalfWidth=0.1792,
    upperArm=0.288,
    lowerArm=0.248,
    hand=0.16,
    legHalfSpacing=0.088,
    ankleHeight=0.064,
    footLength=0.24,
    legY=0.816,
    hipsY=0.872,
    spineY=0.928,
    chestY=1.064,
    neckY=1.328,
    headY=1.41072,
    shoulderY=1.3088,
    upperLeg=0.384,
)
ARM_Y = D["shoulderY"]


def v(*a):
    return np.array(a, dtype=np.float64)


# ---- 指（手の大きさ 0.16m。手首から指の付け根まで 0.085） ----
# 指ごとに: 付け根の (x 方向の手首からの距離, z), 広がりの角度（度）, 3 節の長さ, 太さ
FINGERS = {
    "Index": dict(base=(0.083, 0.025), angle=8, lengths=(0.036, 0.022, 0.018), radius=0.0079),
    "Middle": dict(base=(0.086, 0.0075), angle=1, lengths=(0.040, 0.025, 0.019), radius=0.0081),
    "Ring": dict(base=(0.083, -0.0095), angle=-7, lengths=(0.036, 0.023, 0.018), radius=0.0076),
    "Little": dict(base=(0.076, -0.0255), angle=-15, lengths=(0.028, 0.018, 0.016), radius=0.0066),
}
# 親指は手首の前（+Z 側）から、前・外・少し下へ伸びる
THUMB = dict(
    base=(0.012, 0.016, -0.004),
    direction=(0.55, -0.12, 0.82),
    lengths=(0.036, 0.030, 0.024),
    radius=(0.0105, 0.0092, 0.0084),
)


def finger_joints(s):
    """指の関節の位置（手首から）。s=1 左、-1 右。{名前: [付け根, 2, 3, 先]}"""
    wrist = v(s * (D["shoulderHalfWidth"] + D["upperArm"] + D["lowerArm"]), ARM_Y, 0)
    joints = {}
    for name, f in FINGERS.items():
        a = np.radians(f["angle"])
        direction = v(s * np.cos(a), -0.02, np.sin(a))
        direction /= np.linalg.norm(direction)
        p = wrist + v(s * f["base"][0], -0.002, f["base"][1])
        points = [p]
        for length in f["lengths"]:
            p = p + direction * length
            points.append(p)
        joints[name] = points
    direction = v(s * THUMB["direction"][0], THUMB["direction"][1], THUMB["direction"][2])
    direction /= np.linalg.norm(direction)
    p = wrist + v(s * THUMB["base"][0], THUMB["base"][2], THUMB["base"][1])
    points = [p]
    for length in THUMB["lengths"]:
        p = p + direction * length
        # 先へ行くほど前へ曲がる（つまむ形の手前）
        direction = direction + v(s * 0.05, -0.02, 0.0)
        direction /= np.linalg.norm(direction)
        points.append(p)
    joints["Thumb"] = points
    return wrist, joints


# ---- 形の式 ----


class Prim:
    """1 つの形。f(p) が距離（中が負）。bbox で遠い所は計算しない"""

    def __init__(self, f, lo, hi):
        self.f = f
        self.lo = np.asarray(lo)
        self.hi = np.asarray(hi)


def ellipsoid(c, r):
    c = np.asarray(c, float)
    r = np.asarray(r, float)

    def f(p):
        q = (p - c) / r
        k0 = np.linalg.norm(q, axis=-1)
        k1 = np.linalg.norm(q / r, axis=-1)
        return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)

    return Prim(f, c - r, c + r)


def round_cone(a, b, ra, rb, squash=(1.0, 1.0, 1.0)):
    """a から b への先細りのカプセル（iq の round cone）。squash で断面をつぶす"""
    a = np.asarray(a, float)
    b = np.asarray(b, float)
    sq = np.asarray(squash, float)
    a2, b2 = a / sq, b / sq
    ba = b2 - a2
    l2 = ba @ ba
    rr = ra - rb
    a2c = l2 - rr * rr
    il2 = 1.0 / l2
    scale = sq.min()

    def f(p):
        p = p / sq
        pa = p - a2
        y = pa @ ba
        z = y - l2
        x = pa * l2 - y[..., None] * ba
        x2 = np.einsum("...i,...i->...", x, x)
        y2 = y * y * l2
        z2 = z * z * l2
        k = np.sign(rr) * rr * rr * x2
        out = np.empty_like(y)
        m1 = np.sign(z) * a2c * z2 > k
        m2 = np.sign(y) * a2c * y2 < k
        out[m1] = np.sqrt(x2[m1] + z2[m1]) * il2 - rb
        m2 = m2 & ~m1
        out[m2] = np.sqrt(x2[m2] + y2[m2]) * il2 - ra
        m3 = ~(m1 | m2)
        out[m3] = (np.sqrt(x2[m3] * a2c * il2) + y[m3] * rr) * il2 - ra
        return out * scale

    r = max(ra, rb)
    lo = np.minimum(a, b) - r
    hi = np.maximum(a, b) + r
    return Prim(f, lo, hi)


def round_box(c, half, radius):
    c = np.asarray(c, float)
    half = np.asarray(half, float)

    def f(p):
        q = np.abs(p - c) - (half - radius)
        return (
            np.linalg.norm(np.maximum(q, 0.0), axis=-1)
            + np.minimum(np.max(q, axis=-1), 0.0)
            - radius
        )

    return Prim(f, c - half, c + half)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


# ---- 体（グループごとに、つなぎのなめらかさ k を変える） ----


def body_groups():
    groups = []  # [(k, [Prim...])]
    torso = [
        # 骨盤・お尻
        ellipsoid((0, 0.868, -0.006), (0.128, 0.092, 0.095)),
        ellipsoid((0.058, 0.832, -0.04), (0.07, 0.078, 0.072)),
        ellipsoid((-0.058, 0.832, -0.04), (0.07, 0.078, 0.072)),
        # おなか・ウエスト
        ellipsoid((0, 0.985, 0.006), (0.098, 0.105, 0.082)),
        # 肋骨（上が広い）
        ellipsoid((0, 1.13, 0.0), (0.112, 0.135, 0.1)),
        ellipsoid((0, 1.225, -0.01), (0.128, 0.075, 0.088)),
        # 首
        round_cone((0, 1.27, -0.012), (0, 1.455, 0.004), 0.05, 0.039),
    ]
    for s in (1, -1):
        # 首の付け根から肩へ下がる（僧帽筋）と、肩の丸み（三角筋）
        torso.append(round_cone((s * 0.035, 1.325, -0.02), (s * 0.15, 1.3, -0.008), 0.042, 0.044))
        torso.append(ellipsoid((s * 0.172, 1.29, -0.002), (0.052, 0.055, 0.05)))
        # 太もも（付け根は骨盤に溶けこむ）
        lx = s * D["legHalfSpacing"]
        torso.append(round_cone((lx * 0.96, 0.8, -0.004), (lx, 0.47, 0.0), 0.074, 0.048, squash=(1, 1, 1.12)))
    groups.append((0.045, torso))

    head = [
        # 頭（髪の殻は頭の真ん中 y=1.496・半径 0.104 に合わせる）
        ellipsoid((0, 1.503, -0.006), (0.087, 0.098, 0.096)),
        # 顔（下へ細く、前へ）
        ellipsoid((0, 1.462, 0.022), (0.068, 0.072, 0.074)),
        ellipsoid((0, 1.418, 0.05), (0.03, 0.026, 0.028)),
        # 鼻（顔の向きが分かるように）
        ellipsoid((0, 1.488, 0.094), (0.011, 0.019, 0.014)),
    ]
    for s in (1, -1):
        head.append(ellipsoid((s * 0.085, 1.483, -0.006), (0.011, 0.024, 0.016)))
    groups.append((0.025, head))

    for s in (1, -1):
        x0 = s * D["shoulderHalfWidth"]
        elbow = x0 + s * D["upperArm"]
        wrist = elbow + s * D["lowerArm"]
        arm = [
            round_cone((x0, ARM_Y - 0.004, -0.002), (elbow, ARM_Y, 0), 0.043, 0.031),
            # 力こぶ・前腕のふくらみ
            ellipsoid((x0 + s * 0.12, ARM_Y + 0.003, 0.004), (0.085, 0.037, 0.038)),
            round_cone((elbow, ARM_Y, 0), (wrist - s * 0.01, ARM_Y, 0), 0.031, 0.02, squash=(1, 0.82, 1.08)),
            ellipsoid((elbow + s * 0.07, ARM_Y + 0.002, 0.0), (0.075, 0.03, 0.034)),
        ]
        groups.append((0.03, arm))

        lx = s * D["legHalfSpacing"]
        knee_y = D["legY"] - D["upperLeg"]
        ankle_y = D["ankleHeight"]
        leg = [
            ellipsoid((lx, knee_y + 0.005, 0.006), (0.043, 0.05, 0.044)),
            round_cone((lx, knee_y, 0), (lx, ankle_y + 0.012, -0.004), 0.043, 0.024),
            # ふくらはぎ
            ellipsoid((lx * 1.02, knee_y - 0.1, -0.014), (0.042, 0.1, 0.042)),
            ellipsoid((lx, ankle_y + 0.002, -0.004), (0.026, 0.03, 0.028)),
            # 足（かかと・甲・つま先）
            ellipsoid((lx, 0.036, -0.022), (0.03, 0.036, 0.036)),
            ellipsoid((lx * 1.03, 0.03, 0.055), (0.04, 0.032, 0.085)),
            ellipsoid((lx * 1.06, 0.017, 0.148), (0.042, 0.017, 0.045)),
        ]
        groups.append((0.03, leg))

        # 手（手のひら・指は細かく、指どうしはくっつけない）
        wristp, joints = finger_joints(s)
        palm = [
            round_box(wristp + v(s * 0.047, -0.002, 0.0), (0.04, 0.0115, 0.036), 0.0105),
            ellipsoid(wristp + v(s * 0.008, -0.002, 0.0), (0.02, 0.016, 0.03)),
            # 親指の付け根のふくらみ
            ellipsoid(wristp + v(s * 0.03, -0.007, 0.022), (0.03, 0.012, 0.016)),
        ]
        groups.append((0.012, palm))
        fingers = []
        for name, points in joints.items():
            if name == "Thumb":
                radii = list(THUMB["radius"]) + [THUMB["radius"][-1] * 0.9]
            else:
                r = FINGERS[name]["radius"]
                radii = [r * 1.05, r * 0.98, r * 0.9, r * 0.82]
            segs = []
            for i in range(3):
                segs.append(round_cone(points[i], points[i + 1], radii[i], radii[i + 1]))
            fingers.append(segs)
        groups.append(("fingers", fingers, palm))
    return groups


def evaluate(points, groups):
    """点の距離。グループの中はなめらかに、グループどうしは k=0.02 でつなぐ"""
    total = np.full(points.shape[0], 1e3)
    lo_p = points.min(axis=0)
    hi_p = points.max(axis=0)
    margin = 0.06

    def eval_prim(prim):
        if np.any(prim.lo - margin > hi_p) or np.any(prim.hi + margin < lo_p):
            return None
        return prim.f(points)

    def union(prims, k):
        acc = None
        for prim in prims:
            d = eval_prim(prim)
            if d is None:
                continue
            acc = d if acc is None else smin(acc, d, k)
        return acc

    body = None
    for group in groups:
        if group[0] == "fingers":
            _, fingers, palm = group
            hand = union(palm, 0.012)
            # 指どうしは普通に重ねる（なめらかにつなぐと、指の間に膜ができて指ごとに曲げられない）
            all_fingers = None
            for segs in fingers:
                finger = union(segs, 0.004)
                if finger is None:
                    continue
                all_fingers = finger if all_fingers is None else np.minimum(all_fingers, finger)
            if all_fingers is not None:
                hand = all_fingers if hand is None else smin(hand, all_fingers, 0.006)
            d = hand
            k = 0.012
        else:
            k, prims = group
            d = union(prims, k)
            k = 0.022
        if d is None:
            continue
        body = d if body is None else smin(body, d, k)
    if body is None:
        return total
    # 足の裏を平らに（床 y=0）
    return np.maximum(body, -points[:, 1])


def main():
    groups = body_groups()
    lo = np.array([-0.92, -0.004, -0.16])
    hi = np.array([0.92, 1.625, 0.25])
    n = np.ceil((hi - lo) / H).astype(int) + 1
    B = 48
    nb = np.ceil((n - 1) / B).astype(int)
    print("grid", n.tolist(), "blocks", nb.tolist())
    verts_all = []
    faces_all = []
    offset = 0
    used = 0
    for bx in range(nb[0]):
        for by in range(nb[1]):
            for bz in range(nb[2]):
                i0 = np.array([bx, by, bz]) * B
                i1 = np.minimum(i0 + B, n - 1)
                # 塊の真ん中で荒く調べて、面から遠ければ飛ばす
                c = lo + (i0 + i1) / 2 * H
                half = (i1 - i0) / 2 * H
                corners = c + half * np.array(
                    [[x, y, z] for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
                )
                dc = evaluate(corners, groups)
                if np.min(np.abs(dc)) > np.linalg.norm(half) * 1.5 and (
                    np.all(dc > 0) or np.all(dc < 0)
                ):
                    continue
                gx = lo[0] + np.arange(i0[0], i1[0] + 1) * H
                gy = lo[1] + np.arange(i0[1], i1[1] + 1) * H
                gz = lo[2] + np.arange(i0[2], i1[2] + 1) * H
                P = np.stack(np.meshgrid(gx, gy, gz, indexing="ij"), -1).reshape(-1, 3)
                vol = evaluate(P, groups).reshape(len(gx), len(gy), len(gz))
                if vol.min() > 0 or vol.max() < 0:
                    continue
                used += 1
                verts, faces, _, _ = marching_cubes(vol.astype(np.float32), 0.0, spacing=(H, H, H))
                verts = verts + lo + i0 * H
                verts_all.append(verts)
                faces_all.append(faces + offset)
                offset += len(verts)
    verts = np.concatenate(verts_all)
    faces = np.concatenate(faces_all)
    # 塊の境の同じ点をまとめる
    key = np.round(verts / (H * 1e-3)).astype(np.int64)
    _, index, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    verts = verts[index]
    faces = inverse.reshape(-1)[faces]
    ok = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    faces = faces[ok]
    # marching_cubes の面は外向きが逆なので裏返す
    faces = faces[:, ::-1]
    print("blocks used", used, "verts", len(verts), "faces", len(faces))
    np.savez_compressed(OUT / "doll-raw.npz", verts=verts.astype(np.float32), faces=faces.astype(np.int32))

    # ボーン（three.js の座標）
    bones = {}
    parents = {}

    def bone(name, parent, p):
        bones[name] = [float(x) for x in p]
        parents[name] = parent

    bone("hips", None, (0, D["hipsY"], 0))
    bone("spine", "hips", (0, D["spineY"], 0))
    bone("chest", "spine", (0, D["chestY"], 0))
    bone("upperChest", "chest", (0, D["chestY"] + 0.14, 0))
    bone("neck", "upperChest", (0, D["neckY"], 0))
    bone("head", "neck", (0, D["headY"], 0))
    for s, side in ((1, "left"), (-1, "right")):
        x0 = s * D["shoulderHalfWidth"]
        bone(f"{side}Shoulder", "upperChest", (s * 0.03, ARM_Y, 0))
        bone(f"{side}UpperArm", f"{side}Shoulder", (x0, ARM_Y, 0))
        bone(f"{side}LowerArm", f"{side}UpperArm", (x0 + s * D["upperArm"], ARM_Y, 0))
        wrist, joints = finger_joints(s)
        bone(f"{side}Hand", f"{side}LowerArm", wrist)
        for name, points in joints.items():
            names = (
                ["Metacarpal", "Proximal", "Distal"]
                if name == "Thumb"
                else ["Proximal", "Intermediate", "Distal"]
            )
            parent = f"{side}Hand"
            for i, part in enumerate(names):
                bone(f"{side}{name}{part}", parent, points[i])
                parent = f"{side}{name}{part}"
            # 指先（骨格の手の点に使う。体は動かさない）
            bone(f"{side}{name}Tip", parent, points[3])
        lx = s * D["legHalfSpacing"]
        bone(f"{side}UpperLeg", "hips", (lx, D["legY"], 0))
        bone(f"{side}LowerLeg", f"{side}UpperLeg", (lx, D["legY"] - D["upperLeg"], 0))
        bone(f"{side}Foot", f"{side}LowerLeg", (lx, D["ankleHeight"], 0))
        bone(f"{side}Toes", f"{side}Foot", (lx, D["ankleHeight"] * 0.35, D["footLength"] * 0.72))
        bone(f"{side}ToesTip", f"{side}Toes", (lx * 1.06, 0.015, 0.19))
    bone("headTop", "head", (0, 1.6, 0))
    (OUT / "doll-bones.json").write_text(json.dumps({"bones": bones, "parents": parents}, indent=1))


main()
