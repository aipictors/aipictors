"""
3Dスタジオのポーズ集を作る道具（モーションキャプチャ → スタジオの 11 関節のポーズ）

- ASF/AMC（CMU）と BVH（100STYLE）を読み、各フレームの骨の向き（回転）と関節の位置を出す
- スタジオの人形（scene-3d.ts の computeSkeleton と同じ寸法・回し方）に当てはめる（リターゲット）
- 関節の可動域（studio-joint-limits.ts）に収め、人形の点を計算して元の動きとのずれを測る

座標はスタジオに合わせる: x が人形の左、y が上、z が前（人形は +Z を向く）
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass

import numpy as np

DEG = math.pi / 180

JOINTS = [
    "body",
    "torso",
    "head",
    "rightUpperArm",
    "rightLowerArm",
    "leftUpperArm",
    "leftLowerArm",
    "rightUpperLeg",
    "rightLowerLeg",
    "leftUpperLeg",
    "leftLowerLeg",
]

# studio-joint-limits.ts と同じ（pitch, roll, yaw の順）
LIMITS = {
    "body": ((-180, 180), (-180, 180), (-180, 180)),
    "torso": ((-40, 90), (-35, 35), (-50, 50)),
    "head": ((-50, 50), (-40, 40), (-80, 80)),
    "rightUpperArm": ((-70, 180), (-40, 180), (-90, 90)),
    "rightLowerArm": ((0, 150), (-20, 20), (-90, 90)),
    "leftUpperArm": ((-70, 180), (-40, 180), (-90, 90)),
    "leftLowerArm": ((0, 150), (-20, 20), (-90, 90)),
    "rightUpperLeg": ((-40, 140), (-15, 90), (-60, 60)),
    "rightLowerLeg": ((-155, 5), (-10, 10), (-20, 20)),
    "leftUpperLeg": ((-40, 140), (-15, 90), (-60, 60)),
    "leftLowerLeg": ((-155, 5), (-10, 10), (-20, 20)),
}


def rx(t: float) -> np.ndarray:
    c, s = math.cos(t), math.sin(t)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def ry(t: float) -> np.ndarray:
    c, s = math.cos(t), math.sin(t)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rz(t: float) -> np.ndarray:
    c, s = math.cos(t), math.sin(t)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler_sxyz(x: float, y: float, z: float) -> np.ndarray:
    """静止軸 x → y → z の順（R = Rz·Ry·Rx）。ASF/AMC の回転"""
    return rz(z) @ ry(y) @ rx(x)


def unit(v: np.ndarray) -> np.ndarray:
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v


# ---------------------------------------------------------------- スタジオの人形


def joint_matrix(pitch: float, roll: float, yaw: float, direction: str, side: int) -> np.ndarray:
    """scene-3d.ts の jointQuaternion と同じ（Ry(yaw)·Rx(±pitch)·Rz(±roll)）"""
    pitch_sign = -1 if direction == "down" else 1
    roll_sign = side if direction == "down" else -1
    return ry(yaw * DEG) @ rx(pitch_sign * pitch * DEG) @ rz(roll_sign * roll * DEG)


JOINT_KIND = {
    "body": ("up", 0),
    "torso": ("up", 0),
    "head": ("up", 0),
    "rightUpperArm": ("down", -1),
    "rightLowerArm": ("down", -1),
    "leftUpperArm": ("down", 1),
    "leftLowerArm": ("down", 1),
    "rightUpperLeg": ("down", -1),
    "rightLowerLeg": ("down", -1),
    "leftUpperLeg": ("down", 1),
    "leftLowerLeg": ("down", 1),
}

BODY = dict(
    pelvisHeight=0.86,
    spine=0.48,
    shoulderX=0.16,
    shoulderY=-0.04,
    upperArm=0.27,
    lowerArm=0.25,
    hand=0.08,
    hipX=0.09,
    upperLeg=0.4,
    lowerLeg=0.4,
    headCenter=0.12,
    headRadius=0.11,
)

# 人形の点の名前（feature と破綻チェックで使う）
POINTS = [
    "pelvis",
    "neck",
    "headCenter",
    "nose",
    "rShoulder",
    "rElbow",
    "rWrist",
    "rHand",
    "lShoulder",
    "lElbow",
    "lWrist",
    "lHand",
    "rHip",
    "rKnee",
    "rAnkle",
    "rToe",
    "lHip",
    "lKnee",
    "lAnkle",
    "lToe",
]
PI = {name: index for index, name in enumerate(POINTS)}


def pose_frames(pose: np.ndarray) -> dict[str, np.ndarray]:
    """pose: (11, 3) = 関節ごとの (pitch, roll, yaw) 度"""
    m = {}
    for index, joint in enumerate(JOINTS):
        direction, side = JOINT_KIND[joint]
        p, r, y = pose[index]
        m[joint] = joint_matrix(p, r, y, direction, side)
    return m


def doll_points(pose: np.ndarray, ground: bool = True) -> np.ndarray:
    """computeSkeleton と同じ人形の点（身長 1.6m、床に着ける）。(20, 3)"""
    m = pose_frames(pose)
    b = BODY
    root = m["body"]
    pelvis = np.array([0.0, b["pelvisHeight"], 0.0])
    torso = root @ m["torso"]
    neck = pelvis + torso @ np.array([0, b["spine"], 0])
    head = torso @ m["head"]
    head_center = neck + head @ np.array([0, b["headCenter"], 0])
    nose = neck + head @ np.array([0, 0.11, 0.105])
    head_top = neck + head @ np.array([0, b["headCenter"] + b["headRadius"], 0])

    def arm(side: int, upper: str, lower: str):
        shoulder = neck + torso @ np.array([side * b["shoulderX"], b["shoulderY"], 0])
        uq = torso @ m[upper]
        elbow = shoulder + uq @ np.array([0, -b["upperArm"], 0])
        lq = uq @ m[lower]
        wrist = elbow + lq @ np.array([0, -b["lowerArm"], 0])
        tip = wrist + lq @ np.array([0, -b["hand"], 0])
        return shoulder, elbow, wrist, tip

    def leg(side: int, upper: str, lower: str):
        hip = pelvis + root @ np.array([side * b["hipX"], 0, 0])
        uq = root @ m[upper]
        knee = hip + uq @ np.array([0, -b["upperLeg"], 0])
        lq = uq @ m[lower]
        ankle = knee + lq @ np.array([0, -b["lowerLeg"], 0])
        toe = ankle + lq @ np.array([0, -0.04, 0.12])
        return hip, knee, ankle, toe

    ra = arm(-1, "rightUpperArm", "rightLowerArm")
    la = arm(1, "leftUpperArm", "leftLowerArm")
    rl = leg(-1, "rightUpperLeg", "rightLowerLeg")
    ll = leg(1, "leftUpperLeg", "leftLowerLeg")
    pts = np.array([pelvis, neck, head_center, nose, *ra, *la, *rl, *ll])
    if ground:
        lowest = min(pts[:, 1].min(), head_top[1], head_center[1] - b["headRadius"])
        pts[:, 1] += 0.04 - lowest
    return pts


# ---------------------------------------------------------------- 回転 → 関節の角度


def decompose_yxz(m: np.ndarray) -> list[tuple[float, float, float]]:
    """M = Ry(a)·Rx(b)·Rz(c) の 2 通りの解 (a, b, c)（度）"""
    m23 = max(-1.0, min(1.0, m[1, 2]))
    b = math.asin(-m23)
    if abs(m23) < 0.9999999:
        a = math.atan2(m[0, 2], m[2, 2])
        c = math.atan2(m[1, 0], m[1, 1])
    else:
        a = math.atan2(-m[2, 0], m[0, 0])
        c = 0.0
    sols = [(a, b, c)]
    alt_b = (math.pi - b) if b >= 0 else (-math.pi - b)
    sols.append((a + math.pi, alt_b, c + math.pi))
    out = []
    for a, b, c in sols:
        out.append(tuple(((v / DEG + 180) % 360) - 180 for v in (a, b, c)))
    return out


def to_joint_angles(local: np.ndarray, joint: str) -> tuple[float, float, float]:
    """関節の局所回転を (pitch, roll, yaw) にする（可動域から外れにくい解を選ぶ）"""
    direction, side = JOINT_KIND[joint]
    best = None
    for a, b, c in decompose_yxz(local):
        if direction == "up":
            pitch, roll, yaw = b, -c, a
        else:
            pitch, roll, yaw = -b, c * side, a
        cost = limit_violation(joint, (pitch, roll, yaw)) * 10 + abs(yaw) * 0.01
        if best is None or cost < best[0]:
            best = (cost, (pitch, roll, yaw))
    return best[1]


def limit_violation(joint: str, angles) -> float:
    total = 0.0
    for value, (lo, hi) in zip(angles, LIMITS[joint]):
        if value < lo:
            total += lo - value
        elif value > hi:
            total += value - hi
    return total


def clamp_pose(pose: np.ndarray) -> np.ndarray:
    out = pose.copy()
    for index, joint in enumerate(JOINTS):
        for k in range(3):
            lo, hi = LIMITS[joint][k]
            out[index, k] = min(hi, max(lo, out[index, k]))
    return out


def min_rotation(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """a を b に向ける最小の回転"""
    a, b = unit(a), unit(b)
    v = np.cross(a, b)
    c = float(np.dot(a, b))
    if c < -0.999999:
        axis = unit(np.cross(a, [1, 0, 0] if abs(a[0]) < 0.9 else [0, 1, 0]))
        return rot_axis(axis, math.pi)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k * (1 / (1 + c))


def rot_axis(axis: np.ndarray, angle: float) -> np.ndarray:
    axis = unit(axis)
    k = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + math.sin(angle) * k + (1 - math.cos(angle)) * k @ k


@dataclass
class Frame:
    """1 フレームの体（スタジオの座標）。位置は身長 1.6m にそろえる"""

    pos: dict[str, np.ndarray]  # pelvis, lhip, rhip, lknee, rknee, lankle, rankle, ltoe, rtoe, neck, headTop, lshoulder, ...
    rot: dict[str, np.ndarray]  # body, torso, head, lupper, rupper, lthigh, rthigh（スタジオの向きにそろえた枠）
    floor_gap: float  # いちばん低い点の床からの高さ（m、1.6m 基準）


def limb_frame(frame_rot: np.ndarray, upper_dir: np.ndarray, lower_dir: np.ndarray, bend_sign: int) -> np.ndarray:
    """上の骨の枠: -Y が骨の向き。曲がっていれば曲げる面で、伸びていればモーキャプの回転でひねりを決める"""
    u = unit(upper_dir)
    y = -u
    perp = lower_dir - np.dot(lower_dir, u) * u
    bend = math.degrees(math.acos(max(-1, min(1, float(np.dot(unit(lower_dir), u))))))
    if bend > 20 and np.linalg.norm(perp) > 1e-6:
        z = unit(perp) * bend_sign
        x = np.cross(y, z)
        return np.column_stack([x, y, z])
    # 伸びている: モーキャプの枠の -Y を骨に合わせる
    aligned = min_rotation(frame_rot @ np.array([0, -1, 0]), u) @ frame_rot
    return aligned


def lower_angles(upper: np.ndarray, lower_dir: np.ndarray) -> tuple[float, float]:
    """下の骨（前腕・すね）の向きを上の骨の枠で見て (pitch, roll·side) にする（ひねりは 0）"""
    d = upper.T @ unit(lower_dir)
    roll = math.degrees(math.asin(max(-1, min(1, d[0]))))
    pitch = math.degrees(math.atan2(d[2], -d[1]))
    return pitch, roll


def retarget(fr: Frame) -> tuple[np.ndarray, float]:
    """モーキャプの 1 フレーム → (11, 3) のポーズと浮き（m）"""
    p = fr.pos
    pose = np.zeros((11, 3))
    body = fr.rot["body"]
    # 体の枠: x は左の腰へ、y はモーキャプの骨盤の上
    x = unit(p["lhip"] - p["rhip"])
    yb = body[:, 1] - np.dot(body[:, 1], x) * x
    yb = unit(yb)
    body = np.column_stack([x, yb, np.cross(x, yb)])
    # 胴: y は骨盤 → 首、x は胸の左
    yt = unit(p["neck"] - p["pelvis"])
    xt = fr.rot["torso"][:, 0]
    xt = unit(xt - np.dot(xt, yt) * yt)
    torso = np.column_stack([xt, yt, np.cross(xt, yt)])
    head = fr.rot["head"]
    yh = unit(p["headTop"] - p["neck"])
    head = min_rotation(head[:, 1], yh) @ head

    pose[0] = to_joint_angles(body, "body")
    pose[1] = to_joint_angles(body.T @ torso, "torso")
    pose[2] = to_joint_angles(torso.T @ head, "head")

    for side, s, ui, li in ((-1, "r", 3, 4), (1, "l", 5, 6)):
        ud = p[f"{s}elbow"] - p[f"{s}shoulder"]
        ld = p[f"{s}wrist"] - p[f"{s}elbow"]
        upper = limb_frame(fr.rot[f"{s}upper"], ud, ld, 1)
        pose[ui] = to_joint_angles(torso.T @ upper, JOINTS[ui])
        pitch, roll = lower_angles(upper, ld)
        pose[li] = (pitch, roll * side, 0.0)
    for side, s, ui, li in ((-1, "r", 7, 8), (1, "l", 9, 10)):
        ud = p[f"{s}knee"] - p[f"{s}hip"]
        ld = p[f"{s}ankle"] - p[f"{s}knee"]
        upper = limb_frame(fr.rot[f"{s}thigh"], ud, ld, -1)
        pose[ui] = to_joint_angles(body.T @ upper, JOINTS[ui])
        pitch, roll = lower_angles(upper, ld)
        pose[li] = (pitch, roll * side, 0.0)
    return pose, fr.floor_gap


def remove_heading(pose: np.ndarray) -> np.ndarray:
    """体全体の向き（床の上の回転）を消して、正面（+Z）を向かせる"""
    m = pose_frames(pose)["body"]
    x = m[:, 0]
    if abs(x[1]) < 0.85:
        heading = math.atan2(-x[2], x[0])
    else:
        yv = m[:, 1]
        zv = m[:, 2]
        v = yv if abs(yv[1]) < 0.85 else zv
        heading = math.atan2(v[0], v[2]) if v is zv else math.atan2(v[0], v[2]) - math.pi / 2
    fixed = ry(-heading) @ m
    out = pose.copy()
    out[0] = to_joint_angles(fixed, "body")
    return out


def bone_dirs(points: np.ndarray) -> np.ndarray:
    """比べるための骨の向き（単位ベクトル）"""
    pairs = [
        ("pelvis", "neck"),
        ("neck", "headCenter"),
        ("rShoulder", "rElbow"),
        ("rElbow", "rWrist"),
        ("lShoulder", "lElbow"),
        ("lElbow", "lWrist"),
        ("rHip", "rKnee"),
        ("rKnee", "rAnkle"),
        ("lHip", "lKnee"),
        ("lKnee", "lAnkle"),
        ("rHip", "lHip"),
        ("rShoulder", "lShoulder"),
    ]
    return np.array([unit(points[PI[b]] - points[PI[a]]) for a, b in pairs])


def frame_bone_dirs(fr: Frame) -> np.ndarray:
    p = fr.pos
    pairs = [
        ("pelvis", "neck"),
        ("neck", "headTop"),
        ("rshoulder", "relbow"),
        ("relbow", "rwrist"),
        ("lshoulder", "lelbow"),
        ("lelbow", "lwrist"),
        ("rhip", "rknee"),
        ("rknee", "rankle"),
        ("lhip", "lknee"),
        ("lknee", "lankle"),
        ("rhip", "lhip"),
        ("rshoulder", "lshoulder"),
    ]
    return np.array([unit(p[b] - p[a]) for a, b in pairs])


def retarget_error(fr: Frame, pose: np.ndarray) -> float:
    """元の骨の向きと人形の骨の向きのずれ（度、いちばん大きい骨）。向き（heading）は消す前のポーズで比べる"""
    a = frame_bone_dirs(fr)
    b = bone_dirs(doll_points(pose, ground=False))
    dots = np.clip(np.sum(a * b, axis=1), -1, 1)
    return float(np.degrees(np.arccos(dots)).max())


# ---------------------------------------------------------------- ASF/AMC（CMU）


class Asf:
    def __init__(self, text: str):
        self.bones: dict[str, dict] = {}
        self.children: dict[str, list[str]] = {}
        self.root_order: list[str] = []
        self.root_axis = "XYZ"
        self.length_scale = 1.0
        section = None
        current = None
        for raw in text.splitlines():
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith(":"):
                section = line.split()[0]
                if section == ":units":
                    pass
                if section == ":root":
                    current = {"name": "root", "direction": np.zeros(3), "length": 0.0, "axis": np.zeros(3), "dof": []}
                    self.bones["root"] = current
                continue
            words = line.split()
            if section == ":units":
                if words[0] == "length":
                    self.length_scale = float(words[1])
            elif section == ":root":
                if words[0] == "order":
                    self.root_order = [w.lower() for w in words[1:]]
                elif words[0] == "orientation":
                    current["axis"] = np.array([float(w) for w in words[1:4]])
            elif section == ":bonedata":
                if words[0] == "begin":
                    current = {"dof": [], "axis": np.zeros(3)}
                elif words[0] == "end":
                    self.bones[current["name"]] = current
                elif words[0] == "name":
                    current["name"] = words[1]
                elif words[0] == "direction":
                    current["direction"] = np.array([float(w) for w in words[1:4]])
                elif words[0] == "length":
                    current["length"] = float(words[1])
                elif words[0] == "axis":
                    current["axis"] = np.array([float(w) for w in words[1:4]])
                elif words[0] == "dof":
                    current["dof"] = words[1:]
            elif section == ":hierarchy":
                if words[0] in ("begin", "end"):
                    continue
                self.children.setdefault(words[0], []).extend(words[1:])
        for bone in self.bones.values():
            a = bone["axis"] * DEG
            bone["C"] = euler_sxyz(a[0], a[1], a[2])
            bone["Cinv"] = bone["C"].T
        self.parent = {c: p for p, cs in self.children.items() for c in cs}
        self.order = []
        stack = ["root"]
        while stack:
            name = stack.pop(0)
            self.order.append(name)
            stack.extend(self.children.get(name, []))

    def fk(self, motion: dict[str, list[float]]):
        """1 フレームの骨の回転（全体）と骨の先の位置"""
        mats: dict[str, np.ndarray] = {}
        ends: dict[str, np.ndarray] = {}
        for name in self.order:
            bone = self.bones[name]
            if name == "root":
                values = motion.get("root", [0] * 6)
                d = dict(zip(self.root_order, values))
                r = euler_sxyz(d.get("rx", 0) * DEG, d.get("ry", 0) * DEG, d.get("rz", 0) * DEG)
                mats[name] = bone["C"] @ r @ bone["Cinv"]
                ends[name] = np.array([d.get("tx", 0), d.get("ty", 0), d.get("tz", 0)])
                continue
            values = motion.get(name, [])
            d = dict(zip(bone["dof"], values))
            r = euler_sxyz(d.get("rx", 0) * DEG, d.get("ry", 0) * DEG, d.get("rz", 0) * DEG)
            parent = self.parent[name]
            mats[name] = mats[parent] @ bone["C"] @ r @ bone["Cinv"]
            ends[name] = ends[parent] + bone["length"] * (mats[name] @ bone["direction"])
        return mats, ends


def read_amc(text: str):
    frames = []
    current = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or line.startswith(":"):
            continue
        if re.fullmatch(r"\d+", line):
            current = {}
            frames.append(current)
            continue
        words = line.split()
        if current is not None:
            try:
                current[words[0]] = [float(w) for w in words[1:]]
            except ValueError:
                # 壊れた行（途中で切れたファイル）。そのフレームから後は使わない
                frames.pop()
                break
    return frames


class CmuSkeleton:
    """CMU の骨の名前 → スタジオの点・枠"""

    def __init__(self, asf: Asf):
        self.asf = asf
        mats, ends = asf.fk({})
        p = self._points(ends)
        left = unit(p["lhip"] - p["rhip"])
        up = np.array([0.0, 1.0, 0.0])
        left = unit(left - np.dot(left, up) * up)
        fwd = np.cross(left, up)
        # R0: スタジオの軸（列）をモーキャプの世界で表したもの
        self.R0 = np.column_stack([left, up, fwd])
        self.W = self.R0.T  # モーキャプの世界 → スタジオの世界
        # 腕の休みの形（T ポーズ）→ スタジオの下ろした腕
        self.arm_rest = {}
        for s in ("l", "r"):
            d = self.W @ (p[f"{s}elbow"] - p[f"{s}shoulder"])
            self.arm_rest[s] = min_rotation(np.array([0, -1.0, 0]), d)
        self.leg_rest = {}
        for s in ("l", "r"):
            d = self.W @ (p[f"{s}knee"] - p[f"{s}hip"])
            self.leg_rest[s] = min_rotation(np.array([0, -1.0, 0]), d)
        rest_height = p["headTop"][1] - min(p["ltoe"][1], p["rtoe"][1], p["lankle"][1], p["rankle"][1])
        self.scale = 1.6 / rest_height

    @staticmethod
    def _points(ends):
        return {
            "pelvis": ends["root"],
            "lhip": ends["lhipjoint"],
            "rhip": ends["rhipjoint"],
            "lknee": ends["lfemur"],
            "rknee": ends["rfemur"],
            "lankle": ends["ltibia"],
            "rankle": ends["rtibia"],
            "ltoe": ends["ltoes"] if "ltoes" in ends else ends["lfoot"],
            "rtoe": ends["rtoes"] if "rtoes" in ends else ends["rfoot"],
            "neck": ends["thorax"],
            "headTop": ends["head"],
            "lshoulder": ends["lclavicle"],
            "rshoulder": ends["rclavicle"],
            "lelbow": ends["lhumerus"],
            "relbow": ends["rhumerus"],
            "lwrist": ends["lradius"],
            "rwrist": ends["rradius"],
            "lhand": ends["lhand"],
            "rhand": ends["rhand"],
        }

    def frame(self, motion, floor_y: float) -> Frame:
        mats, ends = self.asf.fk(motion)
        p = self._points(ends)
        W = self.W
        pos = {k: W @ v * self.scale for k, v in p.items()}
        rot = {
            "body": W @ mats["root"] @ self.R0,
            "torso": W @ mats["thorax"] @ self.R0,
            "head": W @ mats["head"] @ self.R0,
            "lupper": W @ mats["lhumerus"] @ self.R0 @ self.arm_rest["l"],
            "rupper": W @ mats["rhumerus"] @ self.R0 @ self.arm_rest["r"],
            "lthigh": W @ mats["lfemur"] @ self.R0 @ self.leg_rest["l"],
            "rthigh": W @ mats["rfemur"] @ self.R0 @ self.leg_rest["r"],
        }
        lowest = min(v[1] for v in p.values())
        return Frame(pos=pos, rot=rot, floor_gap=(lowest - floor_y) * self.scale)

    def lowest_y(self, motion) -> float:
        _, ends = self.asf.fk(motion)
        return min(v[1] for v in self._points(ends).values())


# ---------------------------------------------------------------- BVH（100STYLE）


class Bvh:
    def __init__(self, text: str):
        self.names: list[str] = []
        self.parent: dict[str, str | None] = {}
        self.offset: dict[str, np.ndarray] = {}
        self.channels: dict[str, list[str]] = {}
        self.end_offset: dict[str, np.ndarray] = {}
        tokens = text.split()
        i = 0
        stack: list[str] = []
        last = None
        while i < len(tokens):
            t = tokens[i]
            if t in ("ROOT", "JOINT"):
                name = tokens[i + 1]
                self.names.append(name)
                self.parent[name] = stack[-1] if stack else None
                last = name
                i += 2
            elif t == "End":
                last = f"{stack[-1]}_end"
                i += 2
            elif t == "{":
                stack.append(last)
                i += 1
            elif t == "}":
                stack.pop()
                i += 1
            elif t == "OFFSET":
                v = np.array([float(x) for x in tokens[i + 1 : i + 4]])
                if last.endswith("_end") and last not in self.names:
                    self.end_offset[last[:-4]] = v
                else:
                    self.offset[last] = v
                i += 4
            elif t == "CHANNELS":
                n = int(tokens[i + 1])
                self.channels[last] = tokens[i + 2 : i + 2 + n]
                i += 2 + n
            elif t == "MOTION":
                i += 1
                break
            else:
                i += 1
        # Frames: n / Frame Time: t
        self.frame_count = int(tokens[i + 1])
        self.frame_time = float(tokens[i + 4])
        values = np.array([float(x) for x in tokens[i + 5 :]])
        width = sum(len(c) for c in self.channels.values())
        self.data = values[: self.frame_count * width].reshape(self.frame_count, width)

    def fk(self, row: np.ndarray):
        mats, pos = {}, {}
        k = 0
        for name in self.names:
            chans = self.channels.get(name, [])
            vals = row[k : k + len(chans)]
            k += len(chans)
            r = np.eye(3)
            t = self.offset[name].copy()
            for c, v in zip(chans, vals):
                if c == "Xposition":
                    t[0] = v
                elif c == "Yposition":
                    t[1] = v
                elif c == "Zposition":
                    t[2] = v
                elif c == "Xrotation":
                    r = r @ rx(v * DEG)
                elif c == "Yrotation":
                    r = r @ ry(v * DEG)
                elif c == "Zrotation":
                    r = r @ rz(v * DEG)
            parent = self.parent[name]
            if parent is None:
                mats[name] = r
                pos[name] = t
            else:
                mats[name] = mats[parent] @ r
                pos[name] = pos[parent] + mats[parent] @ self.offset[name]
            if name in self.end_offset:
                pos[f"{name}_end"] = pos[name] + mats[name] @ self.end_offset[name]
        return mats, pos


class BvhSkeleton:
    """BVH の骨の名前 → スタジオの点・枠（MAP: 点の名前 → 関節、ROT: 枠の名前 → 関節）"""

    MAP: dict[str, str] = {}
    ROT: dict[str, str] = {}

    def __init__(self, bvh: Bvh):
        self.bvh = bvh
        names = set(bvh.names) | {f"{n}_end" for n in bvh.end_offset}
        missing = [v for v in [*self.MAP.values(), *self.ROT.values()] if v not in names]
        if missing:
            raise ValueError(f"missing joints {missing}")
        # 休みの形（チャンネルの値は 0、オフセットだけ）
        _, pos = bvh.fk(np.zeros(bvh.data.shape[1]))
        rest = self._points(pos)
        left = unit(rest["lhip"] - rest["rhip"])
        up = np.array([0.0, 1.0, 0.0])
        left = unit(left - np.dot(left, up) * up)
        fwd = np.cross(left, up)
        self.R0 = np.column_stack([left, up, fwd])
        self.W = self.R0.T
        self.arm_rest = {
            s: min_rotation(np.array([0, -1.0, 0]), self.W @ (rest[f"{s}elbow"] - rest[f"{s}shoulder"])) for s in "lr"
        }
        self.leg_rest = {
            s: min_rotation(np.array([0, -1.0, 0]), self.W @ (rest[f"{s}knee"] - rest[f"{s}hip"])) for s in "lr"
        }
        rest_height = rest["headTop"][1] - min(rest["ltoe"][1], rest["rtoe"][1], rest["lankle"][1], rest["rankle"][1])
        self.scale = 1.6 / rest_height

    def _points(self, pos):
        return {k: pos[v] for k, v in self.MAP.items()}

    def frame(self, index: int, floor_y: float) -> Frame:
        mats, pos = self.bvh.fk(self.bvh.data[index])
        p = self._points(pos)
        W = self.W
        n = lambda key: W @ mats[self.ROT[key]] @ self.R0  # noqa: E731
        rot = {
            "body": n("body"),
            "torso": n("torso"),
            "head": n("head"),
            "lupper": n("lupper") @ self.arm_rest["l"],
            "rupper": n("rupper") @ self.arm_rest["r"],
            "lthigh": n("lthigh") @ self.leg_rest["l"],
            "rthigh": n("rthigh") @ self.leg_rest["r"],
        }
        lowest = min(v[1] for v in p.values())
        return Frame(pos={k: W @ v * self.scale for k, v in p.items()}, rot=rot, floor_gap=(lowest - floor_y) * self.scale)

    def lowest_y(self, index: int) -> float:
        _, pos = self.bvh.fk(self.bvh.data[index])
        return min(v[1] for v in self._points(pos).values())


class StyleSkeleton(BvhSkeleton):
    """100STYLE（Xsens 系の名前）"""

    MAP = {
        "pelvis": "Hips",
        "lhip": "LeftHip",
        "rhip": "RightHip",
        "lknee": "LeftKnee",
        "rknee": "RightKnee",
        "lankle": "LeftAnkle",
        "rankle": "RightAnkle",
        "ltoe": "LeftToe",
        "rtoe": "RightToe",
        "neck": "Neck",
        "headTop": "Head_end",
        "lshoulder": "LeftShoulder",
        "rshoulder": "RightShoulder",
        "lelbow": "LeftElbow",
        "relbow": "RightElbow",
        "lwrist": "LeftWrist",
        "rwrist": "RightWrist",
    }
    ROT = {
        "body": "Hips",
        "torso": "Chest4",
        "head": "Head",
        "lupper": "LeftShoulder",
        "rupper": "RightShoulder",
        "lthigh": "LeftHip",
        "rthigh": "RightHip",
    }


class CmuBvhSkeleton(BvhSkeleton):
    """CMU の BVH 版（cgspeed の変換。MotionBuilder 風の名前）"""

    MAP = {
        "pelvis": "Hips",
        "lhip": "LeftUpLeg",
        "rhip": "RightUpLeg",
        "lknee": "LeftLeg",
        "rknee": "RightLeg",
        "lankle": "LeftFoot",
        "rankle": "RightFoot",
        "ltoe": "LeftToeBase",
        "rtoe": "RightToeBase",
        "neck": "Neck",
        "headTop": "Head_end",
        "lshoulder": "LeftArm",
        "rshoulder": "RightArm",
        "lelbow": "LeftForeArm",
        "relbow": "RightForeArm",
        "lwrist": "LeftHand",
        "rwrist": "RightHand",
    }
    ROT = {
        "body": "Hips",
        "torso": "Spine1",
        "head": "Head",
        "lupper": "LeftArm",
        "rupper": "RightArm",
        "lthigh": "LeftUpLeg",
        "rthigh": "RightUpLeg",
    }
