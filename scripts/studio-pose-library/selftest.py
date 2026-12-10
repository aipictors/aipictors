"""posekit の往復テスト: 人形のポーズ → 点と枠 → retarget → 同じポーズに戻るか"""

import sys

import numpy as np

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from posekit import JOINTS, LIMITS, PI, Frame, doll_points, pose_frames, retarget, retarget_error  # noqa: E402


def doll_frame(pose):
    pts = doll_points(pose, ground=False)
    m = pose_frames(pose)
    root = m["body"]
    torso = root @ m["torso"]
    head = torso @ m["head"]
    p = {
        "pelvis": pts[PI["pelvis"]],
        "lhip": pts[PI["lHip"]],
        "rhip": pts[PI["rHip"]],
        "lknee": pts[PI["lKnee"]],
        "rknee": pts[PI["rKnee"]],
        "lankle": pts[PI["lAnkle"]],
        "rankle": pts[PI["rAnkle"]],
        "ltoe": pts[PI["lToe"]],
        "rtoe": pts[PI["rToe"]],
        "neck": pts[PI["neck"]],
        "headTop": pts[PI["neck"]] + head @ np.array([0, 0.23, 0]),
        "lshoulder": pts[PI["lShoulder"]],
        "rshoulder": pts[PI["rShoulder"]],
        "lelbow": pts[PI["lElbow"]],
        "relbow": pts[PI["rElbow"]],
        "lwrist": pts[PI["lWrist"]],
        "rwrist": pts[PI["rWrist"]],
    }
    rot = {
        "body": root,
        "torso": torso,
        "head": head,
        "lupper": torso @ m["leftUpperArm"],
        "rupper": torso @ m["rightUpperArm"],
        "lthigh": root @ m["leftUpperLeg"],
        "rthigh": root @ m["rightUpperLeg"],
    }
    return Frame(pos=p, rot=rot, floor_gap=0)


rng = np.random.default_rng(1)
worst = 0
for _ in range(300):
    pose = np.zeros((11, 3))
    for i, j in enumerate(JOINTS):
        for k in range(3):
            lo, hi = LIMITS[j][k]
            if j.endswith("LowerArm") or j.endswith("LowerLeg"):
                if k > 0:
                    continue
            pose[i, k] = rng.uniform(max(lo, -120), min(hi, 120))
        if j == "body":
            pose[i] = rng.uniform(-60, 60, 3)
    back, _ = retarget(doll_frame(pose))
    err = retarget_error(doll_frame(pose), back)
    worst = max(worst, err)
print("worst bone error deg", round(worst, 3))
