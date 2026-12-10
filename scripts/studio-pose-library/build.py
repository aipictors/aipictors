"""
3Dスタジオのポーズ集を作る（モーションキャプチャ → 候補 → 分類・名前 → 破綻チェック → 間引き → R2 に置くファイル）

使い方（README.md）:
  python build.py extract --cmu allasfamc.zip --style 100STYLE.zip --out work/candidates.npz
  python build.py pack --candidates work/candidates.npz --out out/v1 [--target 7600]

出力（out/v1/）: manifest.<hash>.json、<カテゴリ>.<hash>.bin、search.<hash>.bin、
ランダム 100 個の確認用 sample.json、カテゴリ別の件数 stats.json
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import os
import re
import struct
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from posekit import (  # noqa: E402
    JOINTS,
    PI,
    Asf,
    Bvh,
    CmuBvhSkeleton,
    CmuSkeleton,
    StyleSkeleton,
    clamp_pose,
    doll_points,
    pose_frames,
    read_amc,
    remove_heading,
    retarget,
    retarget_error,
    unit,
)
from vocab import CATEGORIES, CATEGORY_INDEX, GEO_TERMS, MOD_IDS, MODS, STYLE_TERMS, TERMS  # noqa: E402

MAX_RETARGET_ERROR = 25.0  # 度。可動域に収めたあと、元の骨の向きからこれ以上ずれたら使わない
TEMPORAL_STEP = 0.045  # 同じ動きの中で、前に取ったフレームからこれだけ動いたら取る（m、点の RMS）
JUMP_WORDS = re.compile(r"jump|hop|leap|bound|flip|cartwheel|acrobat|star", re.I)

# ---------------------------------------------------------------- 取り出し


def feature(pose: np.ndarray) -> np.ndarray:
    pts = doll_points(pose, ground=True)
    pts[:, 0] -= pts[PI["pelvis"], 0]
    pts[:, 2] -= pts[PI["pelvis"], 2]
    return pts.reshape(-1)


def take_frames(make_frame, count: int, step: int, desc: str):
    """1 つの動きからフレームを取る（同じ動きの近いフレームは飛ばす）"""
    out = []
    last = None
    jumpish = bool(JUMP_WORDS.search(desc))
    for i in range(0, count, step):
        try:
            fr = make_frame(i)
            pose, gap = retarget(fr)
        except Exception:  # noqa: BLE001
            continue
        if not np.all(np.isfinite(pose)):
            continue
        clamped = clamp_pose(pose)
        if retarget_error(fr, clamped) > MAX_RETARGET_ERROR:
            continue
        clamped = remove_heading(clamped)
        f = feature(clamped)
        if last is not None and np.sqrt(np.mean((f - last) ** 2)) * math.sqrt(3) < TEMPORAL_STEP:
            continue
        last = f
        lift = min(1.2, max(0.0, gap - 0.03)) if jumpish else 0.0
        out.append((clamped.astype(np.float32), lift, i))
    return out


def extract_cmu_trial(args):
    zpath, asf_name, amc_name, desc = args
    with zipfile.ZipFile(zpath) as z:
        asf = Asf(z.read(asf_name).decode("latin-1"))
        frames = read_amc(z.read(amc_name).decode("latin-1"))
    if len(frames) < 2:
        return []
    try:
        sk = CmuSkeleton(asf)
    except Exception:  # noqa: BLE001
        return []
    lows = sorted(sk.lowest_y(frames[i]) for i in range(0, len(frames), 20))
    floor = lows[max(0, len(lows) // 50)]
    trial = os.path.basename(amc_name)[:-4]
    got = take_frames(lambda i: sk.frame(frames[i], floor), len(frames), 4, desc)
    return [("cmu", trial, desc, p, lift, i) for p, lift, i in got]


def extract_cmu_bvh_file(args):
    path, desc = args
    bvh = Bvh(open(path, encoding="latin-1").read())
    sk = CmuBvhSkeleton(bvh)
    lows = sorted(sk.lowest_y(i) for i in range(0, bvh.frame_count, 20))
    floor = lows[max(0, len(lows) // 50)]
    trial = os.path.basename(path)[:-4]
    # 1 フレーム目は T ポーズのことがあるので飛ばす
    got = take_frames(lambda i: sk.frame(1 + i, floor), bvh.frame_count - 1, 4, desc)
    return [("cmu", trial, desc, p, lift, 1 + i) for p, lift, i in got]


def extract_style_file(args):
    zpath, name, cuts = args
    with zipfile.ZipFile(zpath) as z:
        bvh = Bvh(z.read(name).decode("latin-1"))
    sk = StyleSkeleton(bvh)
    base = os.path.basename(name)[:-4]  # Style_XX
    start, end = cuts if cuts else (0, bvh.frame_count)
    end = min(end, bvh.frame_count)
    lows = sorted(sk.lowest_y(i) for i in range(start, end, 15))
    floor = lows[max(0, len(lows) // 50)]
    style, move = base.rsplit("_", 1)
    desc = f"{style} {move}"
    got = take_frames(lambda i: sk.frame(start + i, floor), end - start, 3, desc if style in ("LeftHop", "RightHop", "TwoFootJump", "Star") else "")
    return [("100style", base, desc, p, lift, start + i) for p, lift, i in got]


def cmd_extract(args):
    jobs = []
    sources = []
    if args.cmu:
        desc_map = json.load(open(args.cmu_desc)) if args.cmu_desc else {}
        with zipfile.ZipFile(args.cmu) as z:
            names = z.namelist()
        asfs = {}
        for n in names:
            m = re.search(r"subjects/(\d+)/(\d+)\.asf$", n)
            if m:
                asfs[m.group(1)] = n
        for n in names:
            m = re.search(r"subjects/(\d+)/((\d+)_(\d+))\.amc$", n)
            if m and m.group(1) in asfs:
                d = desc_map.get(m.group(2), {})
                desc = f"{d.get('desc', '')} | {d.get('subject', '')}"
                jobs.append((extract_cmu_trial, (args.cmu, asfs[m.group(1)], n, desc)))
        sources.append("cmu")
    if args.cmu_bvh:
        desc_map = json.load(open(args.cmu_desc)) if args.cmu_desc else {}
        for root, _, files in os.walk(args.cmu_bvh):
            for f in sorted(files):
                m = re.fullmatch(r"(\d+_\d+)\.bvh", f)
                if not m:
                    continue
                d = desc_map.get(m.group(1), {})
                desc = f"{d.get('desc', '')} | {d.get('subject', '')}"
                jobs.append((extract_cmu_bvh_file, (os.path.join(root, f), desc)))
        sources.append("cmu")
    if args.style:
        for n, cut in style_jobs(args.style):
            jobs.append((extract_style_file, (args.style, n, cut)))
        sources.append("100style")
    print(f"jobs {len(jobs)}", flush=True)
    run_extract(jobs, args)


def style_jobs(zpath: str):
    """100STYLE の zip の BVH と、Frame_Cuts.csv の使う区間（(名前, (開始, 終わり)|None) の一覧）"""
    out = []
    with zipfile.ZipFile(zpath) as z:
        names = z.namelist()
        cuts = {}
        cut_name = next((n for n in names if n.endswith("Frame_Cuts.csv")), None)
        if cut_name:
            rows = z.read(cut_name).decode("latin-1").splitlines()
            head = [h.strip() for h in rows[0].split(",")]
            for row in rows[1:]:
                cells = [c.strip() for c in row.split(",")]
                if len(cells) < 2:
                    continue
                style = cells[0]
                for k, h in enumerate(head[1:], 1):
                    if k < len(cells) and cells[k] not in ("", "N/A"):
                        # "<動き>_START" / "<動き>_STOP"
                        mv, kind = h.rsplit("_", 1) if "_" in h else (h, "")
                        cuts.setdefault((style, mv), [0, 10**9])
                        try:
                            v = int(float(cells[k]))
                        except ValueError:
                            continue
                        if kind.upper().startswith("START"):
                            cuts[(style, mv)][0] = v
                        elif kind.upper().startswith("ST"):
                            cuts[(style, mv)][1] = v
    for n in names:
        if not n.endswith(".bvh") or "__MACOSX" in n:
            continue
        base = os.path.basename(n)[:-4]
        if "_" not in base:
            continue
        style, mv = base.rsplit("_", 1)
        out.append((n, cuts.get((style, mv))))
    return out


def run_extract(jobs, args):
    results = []
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(fn, a) for fn, a in jobs]
        for k, fut in enumerate(futures):
            try:
                results.extend(fut.result())
            except Exception as error:  # noqa: BLE001
                print("skip", jobs[k][1][1:3], error, flush=True)
            if k % 100 == 0:
                print(f"{k}/{len(jobs)} candidates {len(results)}", flush=True)
    poses = np.stack([r[3] for r in results])
    np.savez_compressed(
        args.out,
        poses=poses,
        lift=np.array([r[4] for r in results], dtype=np.float32),
        source=np.array([r[0] for r in results]),
        clip=np.array([r[1] for r in results]),
        desc=np.array([r[2] for r in results]),
        frame=np.array([r[5] for r in results], dtype=np.int32),
    )
    print(f"candidates {len(results)} → {args.out}")


# ---------------------------------------------------------------- 形から分類・名前


def geometry(pose: np.ndarray):
    P = doll_points(pose, ground=True)
    m = pose_frames(pose)
    root = m["body"]
    torso = root @ m["torso"]
    head = torso @ m["head"]
    g = {"P": P}
    up = unit(P[PI["neck"]] - P[PI["pelvis"]])
    g["tilt"] = math.degrees(math.acos(max(-1, min(1, up[1]))))
    g["pelvis_h"] = P[PI["pelvis"], 1]
    g["torso_fwd"] = torso[:, 2]
    g["head_fwd"] = head[:, 2]
    g["torso"] = torso
    g["root"] = root
    return g


def classify(pose: np.ndarray, lift: float):
    """形のカテゴリ・言葉（座る・寝る・しゃがむ・空中・立つ）と、フラグ"""
    g = geometry(pose)
    P = g["P"]
    y = lambda name: P[PI[name], 1]  # noqa: E731
    tilt, ph = g["tilt"], g["pelvis_h"]
    knee_r, knee_l = pose[8, 0], pose[10, 0]
    thigh_r = unit(P[PI["rKnee"]] - P[PI["rHip"]])
    thigh_l = unit(P[PI["lKnee"]] - P[PI["lHip"]])
    if lift > 0.12:
        return "midair", 0
    if tilt > 55 and y("neck") < 0.5 and ph < 0.45:
        fy = g["torso_fwd"][1]
        if fy > 0.55:
            return "on-back", 2
        if fy < -0.55:
            return ("prop-up" if y("neck") > 0.28 else "on-stomach"), 2
        return "on-side", 2
    low_knees = (y("rKnee") < 0.13) + (y("lKnee") < 0.13)
    low_hands = (y("rWrist") < 0.16) + (y("lWrist") < 0.16)
    if tilt > 45 and low_knees >= 1 and low_hands >= 1:
        return "all-fours", 4
    if tilt < 50:
        if ph < 0.34:
            both_bent = knee_r < -135 and knee_l < -135
            if both_bent and thigh_r[2] > 0.5 and thigh_l[2] > 0.5:
                ankles_x = (P[PI["rAnkle"], 0], P[PI["lAnkle"], 0])
                if ankles_x[0] > 0.12 and ankles_x[1] > 0.12 or ankles_x[0] < -0.12 and ankles_x[1] < -0.12:
                    return "side-sit", 4
                return "seiza", 4
            if thigh_r[1] > 0.2 and thigh_l[1] > 0.2:
                return "knees-up", 4
            if pose[7, 1] > 30 and pose[9, 1] > 30 and knee_r < -70 and knee_l < -70:
                return "cross-legged", 4
            if knee_r > -35 and knee_l > -35:
                return "legs-out", 4
            return "floor-sit", 4
        if low_knees == 2 and ph > 0.4:
            return "kneel", 4
        if low_knees == 1 and ph < 0.7:
            return "one-knee", 4
        if ph < 0.66:
            horiz = (thigh_r[1] > -0.5) and (thigh_l[1] > -0.5)
            deep = knee_r < -105 and knee_l < -105
            if deep and ph < 0.5:
                return "squat", 4
            if horiz and knee_r < -45 and knee_l < -45:
                lean = g["tilt"] * (1 if g["torso_fwd"][1] < 0 else -1)
                if lean > 20:
                    return "chair-forward", 1
                if lean < -12:
                    return "chair-lean", 1
                return "chair", 1
            return "crouch", 4
    if ph < 0.55:
        # 骨盤が低いのに座る・しゃがむの形に入らないもの: 床に手をつくほど低くかがむ／逆立ち・側転・前転
        return ("upside-down", 4) if tilt >= 95 else ("bend-low", 4)
    return "stand", 0


def find_mods(pose: np.ndarray, geo_id: str, lift: float) -> list[str]:
    g = geometry(pose)
    P = g["P"]
    p = lambda name: P[PI[name]]  # noqa: E731
    mods = []
    standing = geo_id in ("stand", "midair")
    head_y = p("headCenter")[1]
    hip_y = (p("rHip")[1] + p("lHip")[1]) / 2
    # 体の前後・左右（胴の向きで見る）
    torso = g["torso"]
    to_body = lambda v: g["root"].T @ v  # noqa: E731
    rw, lw = p("rWrist"), p("lWrist")
    re_, le = p("rElbow"), p("lElbow")
    up_r = rw[1] > head_y + 0.02
    up_l = lw[1] > head_y + 0.02
    if up_r and up_l:
        mods.append("arms-up")
    if np.linalg.norm(rw - le) < 0.13 and np.linalg.norm(lw - re_) < 0.13:
        mods.append("crossed-arms")
    on_hip_r = np.linalg.norm(rw - p("rHip")) < 0.16 and abs(to_body(re_ - p("pelvis"))[0]) > 0.24
    on_hip_l = np.linalg.norm(lw - p("lHip")) < 0.16 and abs(to_body(le - p("pelvis"))[0]) > 0.24
    if on_hip_r and on_hip_l:
        mods.append("hands-hips")
    hc = p("headCenter")
    if min(np.linalg.norm(rw - hc), np.linalg.norm(lw - hc)) < 0.17 and "arms-up" not in mods:
        mods.append("hand-face")
    elif (np.linalg.norm((rw - hc)[[0, 2]]) < 0.15 and rw[1] > hc[1]) or (
        np.linalg.norm((lw - hc)[[0, 2]]) < 0.15 and lw[1] > hc[1]
    ):
        mods.append("hand-head")
    rb, lb = to_body(rw - p("pelvis")), to_body(lw - p("pelvis"))
    if rb[2] < -0.13 and lb[2] < -0.13 and abs(rw[1] - hip_y) < 0.25:
        mods.append("arms-behind")
    rs, ls = to_body(rw - p("neck")), to_body(lw - p("neck"))
    if rs[0] < -0.55 and ls[0] > 0.55:
        mods.append("spread-arms")
    if rs[2] > 0.38 and ls[2] > 0.38 and abs(rw[1] - p("rShoulder")[1]) < 0.3 and abs(lw[1] - p("lShoulder")[1]) < 0.3:
        mods.append("reach-both")
    if up_r and not up_l:
        mods.append("hand-up-r")
    if up_l and not up_r:
        mods.append("hand-up-l")
    if "reach-both" not in mods:
        if rs[2] > 0.4 and abs(rw[1] - p("rShoulder")[1]) < 0.25:
            mods.append("reach-r")
        elif ls[2] > 0.4 and abs(lw[1] - p("lShoulder")[1]) < 0.25:
            mods.append("reach-l")
    if standing:
        ra, la = p("rAnkle"), p("lAnkle")
        low = min(ra[1], la[1])
        high = max(ra[1], la[1])
        if high > hip_y - 0.15:
            mods.append("high-kick")
        elif high - low > 0.22 and lift < 0.12:
            knee_high = max(p("rKnee")[1], p("lKnee")[1]) > hip_y - 0.25
            mods.append("leg-up" if knee_high else "one-leg")
        ab = to_body(la - ra)
        if ab[0] > 0.55:
            mods.append("wide-stance")
        if ab[0] < -0.04:
            mods.append("crossed-legs")
        if abs(ab[2]) > 0.55:
            mods.append("stride")
    # 胴
    tp, troll, tyaw = pose[1]
    lean = g["tilt"] if g["torso_fwd"][1] < 0 else -g["tilt"]
    if standing or geo_id.startswith("chair"):
        if lean > 55:
            mods.append("bent-over")
        elif lean > 25:
            mods.append("lean-forward")
        elif lean < -14:
            mods.append("arched-back")
    if abs(tyaw) > 25:
        mods.append("twist")
    if abs(troll) > 15:
        mods.append("side-lean")
    hp, hroll, hyaw = pose[2]
    if hp < -22:
        mods.append("look-up")
    elif hp > 28:
        mods.append("look-down")
    if abs(hyaw) > 40:
        mods.append("look-side")
    if abs(hroll) > 18:
        mods.append("head-tilt")
    order = {m: i for i, m in enumerate(MOD_IDS)}
    return sorted(set(mods), key=lambda m: order[m])[:3]


def desc_term(source: str, desc: str):
    """説明 → (カテゴリ, 日本語, 英語, タグ, 別名) か None"""
    if source == "100style":
        style, move = desc.split()
        t = STYLE_TERMS.get(style)
        if t is None:
            return None
        cat, ja, en, tags, alias = t
        if move in ("FR", "BR", "SR") and ja.endswith("歩く"):
            ja = ja[:-2] + "走る"
            en = en.replace("walk", "run").replace("Walk", "Run")
            tags = ", ".join(x for x in [tags, "running"] if x)
            if cat == "walk":
                cat = "walk"
        elif move == "ID":
            if ja.endswith("て歩く") or ja.endswith("で歩く"):
                ja = ja[:-3]
            elif ja.endswith("歩く"):
                ja = ja[:-2] + "立つ"
            if cat == "walk":
                cat = "stand"
        elif move in ("BW",) and ja == "歩く":
            ja, en = "後ろ歩き", "Walking backwards"
        elif move in ("SW",) and ja == "歩く":
            ja, en = "横歩き", "Sidestepping"
        return (cat, ja, en, tags, alias)
    text = desc.lower()
    main = text.split("|")[0]
    for pattern, cat, ja, en, tags, alias in TERMS:
        if re.search(pattern, main):
            return (cat, ja, en, tags, alias)
    for pattern, cat, ja, en, tags, alias in TERMS:
        if re.search(pattern, text):
            return (cat, ja, en, tags, alias)
    return None


def mirror(pose: np.ndarray) -> np.ndarray:
    """左右反転（scene-3d の mirrorPose と同じ）"""
    out = pose.copy()
    for i in range(3):
        out[i] = (pose[i, 0], -pose[i, 1], -pose[i, 2])
    pairs = [(3, 5), (4, 6), (7, 9), (8, 10)]
    for a, b in pairs:
        out[a] = (pose[b, 0], pose[b, 1], -pose[b, 2])
        out[b] = (pose[a, 0], pose[a, 1], -pose[a, 2])
    return out


# ---------------------------------------------------------------- 破綻チェック（studio-pose-check.ts と同じ）


def seg_dist(a0, a1, b0, b1) -> float:
    d1, d2, r = a1 - a0, b1 - b0, a0 - b0
    a, e, f = d1 @ d1, d2 @ d2, d2 @ r
    c = d1 @ r
    b = d1 @ d2
    denom = a * e - b * b
    s = np.clip((b * f - c * e) / denom, 0, 1) if denom > 1e-9 else 0.0
    t = (b * s + f) / e if e > 1e-9 else 0.0
    if t < 0:
        t, s = 0.0, np.clip(-c / a, 0, 1) if a > 1e-9 else 0.0
    elif t > 1:
        t, s = 1.0, np.clip((b - c) / a, 0, 1) if a > 1e-9 else 0.0
    return float(np.linalg.norm((a0 + d1 * s) - (b0 + d2 * t)))


def lerp(a, b, t):
    return a + (b - a) * t


def find_breakage(pose: np.ndarray, lift: float = 0.0) -> str | None:
    """破綻（可動域の外・体の貫通・床の下）の理由。無ければ None"""
    from posekit import LIMITS

    for i, j in enumerate(JOINTS):
        for k in range(3):
            lo, hi = LIMITS[j][k]
            if not (lo - 0.8 <= pose[i, k] <= hi + 0.8):
                return f"limit {j}"
    P = doll_points(pose, ground=True)
    p = lambda n: P[PI[n]]  # noqa: E731
    if P[:, 1].min() < -1e-6 or lift < 0:
        return "floor"
    spine = (p("pelvis"), p("neck"))
    # 前腕・手が胴の中を通る
    for s in "rl":
        fa = (p(f"{s}Elbow"), p(f"{s}Hand"))
        if seg_dist(*fa, *spine) < 0.075:
            return f"arm-torso {s}"
        # 上腕が胴に食い込む（肩から 30% より先）
        ua = (lerp(p(f"{s}Shoulder"), p(f"{s}Elbow"), 0.35), p(f"{s}Elbow"))
        if seg_dist(*ua, *spine) < 0.07:
            return f"upperarm-torso {s}"
        # 腕が頭を通る
        hc = p("headCenter")
        for a, b in ((p(f"{s}Elbow"), p(f"{s}Wrist")), (lerp(p(f"{s}Shoulder"), p(f"{s}Elbow"), 0.4), p(f"{s}Elbow"))):
            if seg_dist(a, b, hc, hc) < 0.085:
                return f"arm-head {s}"
    # 脚どうし（付け根の近くは除く）
    th_r = (lerp(p("rHip"), p("rKnee"), 0.35), p("rKnee"))
    th_l = (lerp(p("lHip"), p("lKnee"), 0.35), p("lKnee"))
    sh_r = (p("rKnee"), p("rAnkle"))
    sh_l = (p("lKnee"), p("lAnkle"))
    if seg_dist(*th_r, *th_l) < 0.05:
        return "thigh-thigh"
    if seg_dist(*sh_r, *sh_l) < 0.055:
        return "shin-shin"
    if seg_dist(*sh_r, *th_l) < 0.04 or seg_dist(*sh_l, *th_r) < 0.04:
        return "shin-thigh"
    # 脚が胴を通る
    for s, th, sh in (("r", th_r, sh_r), ("l", th_l, sh_l)):
        if seg_dist(*sh, lerp(*spine, 0.25), spine[1]) < 0.08:
            return f"leg-torso {s}"
    # 頭が脚に埋まる
    hc = p("headCenter")
    for seg in (th_r, th_l, sh_r, sh_l):
        if seg_dist(*seg, hc, hc) < 0.1:
            return "head-leg"
    return None


# ---------------------------------------------------------------- まとめる


def analyze_batch(batch):
    poses, lifts, offset = batch
    out = []
    for j in range(len(poses)):
        for is_mirror in (False, True):
            pose = mirror(poses[j].astype(np.float64)) if is_mirror else poses[j].astype(np.float64)
            lift = float(lifts[j])
            reason = find_breakage(pose, lift)
            if reason:
                out.append(reason.split()[0])
                continue
            geo_id, flags = classify(pose, lift)
            out.append((offset + j, is_mirror, pose, lift, geo_id, flags, find_mods(pose, geo_id, lift), feature(pose)))
    return out


def cmd_pack(args):
    parts = [np.load(path) for path in args.candidates.split(",")]
    cat = lambda key: np.concatenate([part[key] for part in parts])  # noqa: E731
    poses = cat("poses").astype(np.float32)
    lifts = cat("lift").astype(np.float32)
    sources, clips, descs, frames = cat("source"), cat("clip"), cat("desc"), cat("frame")
    n = len(poses)
    print("candidates", n)
    rng = np.random.default_rng(7)

    # 破綻チェック・形の分類・形の言葉・間引き用の特徴を並列で（左右反転も足す）
    items = []
    broken = {}
    batches = [(poses[i : i + 4000], lifts[i : i + 4000], i) for i in range(0, n, 4000)]
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for done, out in enumerate(pool.map(analyze_batch, batches)):
            for row in out:
                if isinstance(row, str):
                    broken[row] = broken.get(row, 0) + 1
                else:
                    items.append(row)
            if done % 20 == 0:
                print(f"checked {min(n, (done + 1) * 4000)}/{n} ok {len(items)}", flush=True)
    print("broken", broken)

    terms: list[tuple] = []
    term_index: dict[tuple, int] = {}

    def term_id(t):
        key = (t[1], t[2])
        if key not in term_index:
            term_index[key] = len(terms)
            terms.append((t[1], t[2], t[3], t[4]))
        else:
            # タグ・別名は足す
            i = term_index[key]
            ja, en, tags, alias = terms[i]
            terms[i] = (ja, en, merge_tags(tags, t[3]), alias)
        return term_index[key]

    records = []
    for k, is_mirror, pose, lift, geo_id, flags, mods, feat in items:
        dt = desc_term(str(sources[k]), str(descs[k]))
        if geo_id in ("stand",):
            if dt is None:
                cat, term = "stand", ("stand",) + GEO_TERMS["stand"][1:]
            else:
                cat, term = dt[0], dt
                if cat in ("sit", "lie", "crouch"):
                    cat = "stand"
        elif geo_id == "midair":
            cat = "jump"
            term = dt if dt is not None and dt[0] in ("jump", "action", "dance", "sports") else ("jump",) + GEO_TERMS["midair"][1:]
        else:
            g = GEO_TERMS[geo_id]
            cat, term = g[0], g
        hands_fist = 1 if cat == "action" and term[1] in ("パンチ", "格闘", "キック", "空手チョップ") else 0
        records.append(
            dict(
                k=k,
                mirror=is_mirror,
                pose=pose,
                lift=lift if cat == "jump" else 0.0,
                cat=cat,
                term=term_id(term),
                mods=[MOD_IDS.index(m) for m in mods],
                flags=flags | (8 if hands_fist else 0),
                feat=feat,
            )
        )
    print("records", len(records))
    by_cat = {}
    for r in records:
        by_cat.setdefault(r["cat"], []).append(r)
    print({c: len(v) for c, v in by_cat.items()})

    # 間引き: 似たポーズ（点の RMS がしきい値未満）を 1 つにする。少ないカテゴリから先に取る
    from scipy.spatial import cKDTree

    feats = np.array([r["feat"] for r in records], dtype=np.float32) / math.sqrt(20)
    # 浮きは高さとして入れる（高いジャンプと低いジャンプを別にする）
    feats = np.concatenate([feats, np.array([[r["lift"] * 0.5] for r in records], dtype=np.float32)], axis=1)
    # kd-tree は主成分 16 次元で引き、近い候補は元の次元で距離を確かめる（PCA の距離 ≤ 元の距離なので漏れない）
    mean = feats.mean(axis=0)
    _, _, vt = np.linalg.svd(feats[rng.choice(len(feats), size=min(len(feats), 50000), replace=False)] - mean, full_matrices=False)
    reduced = (feats - mean) @ vt[:16].T
    tree = cKDTree(reduced)
    radius = args.radius
    order_cats = sorted(by_cat, key=lambda c: len(by_cat[c]))
    cat_of = np.array([CATEGORY_INDEX[r["cat"]] for r in records])
    perms = {c: rng.permutation(np.where(cat_of == CATEGORY_INDEX[c])[0]) for c in order_cats}
    def thin(radius):
        covered = np.zeros(len(records), dtype=bool)
        kept = []
        for c in order_cats:
            cap = args.cap.get(c) if args.cap else None
            taken = 0
            for i in perms[c]:
                if covered[i]:
                    continue
                kept.append(i)
                taken += 1
                near = np.array(tree.query_ball_point(reduced[i], radius), dtype=np.int64)
                if len(near):
                    d = np.sqrt(((feats[near] - feats[i]) ** 2).sum(axis=1))
                    covered[near[d < radius]] = True
                if cap and taken >= cap:
                    break
        print(f"radius {radius:.4f} kept {len(kept)}", flush=True)
        return kept

    # しきい値を二分探索して、target 以上・target×1.1 以下にする（できるだけ離れたポーズだけを残す）
    lo, hi = 0.02, 0.4
    best = None
    for _ in range(14):
        kept = thin(radius)
        if len(kept) >= args.target:
            best = (radius, kept)
            if len(kept) <= args.target * 1.1:
                break
            lo = radius
        else:
            hi = radius
        radius = (lo + hi) / 2
    radius, kept = best if best else (radius, kept)
    # 配る値（int8 に丸めた角度・cm の浮き）でもう一度確かめる（丸めで破綻・立ち姿の骨盤が低くなるものを落とす）
    def served_ok(r) -> bool:
        q = np.clip(np.round(r["pose"] / (180 / 127)), -127, 127) * (180 / 127)
        lift = min(255, int(round(r["lift"] * 100))) / 100
        if find_breakage(q, lift):
            return False
        return not (r["cat"] in ("stand", "walk") and doll_points(q, ground=True)[PI["pelvis"], 1] <= 0.56)

    dropped = [i for i in kept if not served_ok(records[i])]
    print("dropped after rounding", len(dropped), flush=True)
    kept = [i for i in kept if i not in set(dropped)]
    kept_set = sorted(kept, key=lambda i: (cat_of[i], records[i]["term"], i))

    os.makedirs(args.out, exist_ok=True)
    for f in os.listdir(args.out):
        os.remove(os.path.join(args.out, f))
    categories = []
    search = []
    stats = {}
    sample_pool = []
    for ci, (cid, ja, en, tags) in enumerate(CATEGORIES):
        rows = [records[i] for i in kept_set if cat_of[i] == ci]
        if not rows:
            continue
        buf = io.BytesIO()
        buf.write(b"SPL1")
        buf.write(struct.pack("<HBB", len(rows), 40, 0))
        for index, r in enumerate(rows):
            angles = np.clip(np.round(r["pose"].reshape(-1) / (180 / 127)), -127, 127).astype(np.int8)
            mods = (r["mods"] + [255, 255, 255])[:3]
            buf.write(angles.tobytes())
            buf.write(struct.pack("<BBH3B", min(255, int(round(r["lift"] * 100))), r["flags"], r["term"], *mods))
            search.append(struct.pack("<BHH3B", ci, index, r["term"], *mods))
            sample_pool.append((cid, index, r))
        body = buf.getvalue()
        name = f"{cid}.{hashlib.sha256(body).hexdigest()[:10]}.bin"
        open(os.path.join(args.out, name), "wb").write(body)
        categories.append(dict(id=cid, ja=ja, en=en, tags=tags, count=len(rows), file=name, bytes=len(body)))
        stats[cid] = len(rows)
    sbody = b"SPS1" + struct.pack("<I", len(search)) + b"".join(search)
    sname = f"search.{hashlib.sha256(sbody).hexdigest()[:10]}.bin"
    open(os.path.join(args.out, sname), "wb").write(sbody)
    manifest = dict(
        version=1,
        total=sum(stats.values()),
        categories=categories,
        terms=[list(t) for t in terms],
        mods=[list(MODS[m]) for m in MOD_IDS],
        search=dict(file=sname, bytes=len(sbody)),
        sources=SOURCES,
    )
    mbody = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode()
    mname = f"manifest.{hashlib.sha256(mbody).hexdigest()[:10]}.json"
    open(os.path.join(args.out, mname), "wb").write(mbody)
    # 確認用: ランダム 100 個（元の動き・フレームも）
    picks = rng.choice(len(sample_pool), size=min(100, len(sample_pool)), replace=False)
    sample = []
    for p in picks:
        cid, index, r = sample_pool[p]
        sample.append(
            dict(
                id=f"lib:{cid}/{index}",
                category=cid,
                term=terms[r["term"]][0],
                mods=[MODS[MOD_IDS[m]][0] for m in r["mods"]],
                lift=round(r["lift"], 2),
                flags=r["flags"],
                source=str(sources[r["k"]]),
                clip=str(clips[r["k"]]),
                frame=int(frames[r["k"]]),
                mirror=bool(r["mirror"]),
                pose=np.round(r["pose"], 1).tolist(),
            )
        )
    json.dump(sample, open(os.path.join(args.out, "..", "sample.json"), "w"), ensure_ascii=False)
    src_count = {}
    for i in kept_set:
        s = str(sources[records[i]["k"]])
        src_count[s] = src_count.get(s, 0) + 1
    json.dump(
        dict(
            total=manifest["total"],
            categories=stats,
            sources=src_count,
            terms=len(terms),
            radius=radius,
            broken=broken,
            manifest=mname,
            bytes=dict(manifest=len(mbody), search=len(sbody), chunks=sum(c["bytes"] for c in categories)),
        ),
        open(os.path.join(args.out, "..", "stats.json"), "w"),
        ensure_ascii=False,
        indent=1,
    )
    print(json.dumps(stats, ensure_ascii=False), "total", manifest["total"], "manifest", mname)


def merge_tags(a: str, b: str) -> str:
    seen = []
    for t in (a + "," + b).split(","):
        t = t.strip()
        if t and t not in seen:
            seen.append(t)
    return ", ".join(seen)


SOURCES = [
    dict(
        name="CMU Graphics Lab Motion Capture Database",
        url="http://mocap.cs.cmu.edu/",
        license="Free for all uses; may be included in commercially-sold products, but not resold directly (even converted)",
        licenseUrl="http://mocap.cs.cmu.edu/faqs.php",
        credit="The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.",
    ),
    dict(
        name="100STYLE Dataset (Ian Mason, Sebastian Starke, Taku Komura)",
        url="https://www.ianxmason.com/100style/",
        license="CC BY 4.0",
        licenseUrl="https://creativecommons.org/licenses/by/4.0/",
        credit="100STYLE by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0). Converted to Aipictors 3D Studio poses (retargeted, sampled, deduplicated).",
    ),
]


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    e = sub.add_parser("extract")
    e.add_argument("--cmu")
    e.add_argument("--cmu-desc")
    e.add_argument("--cmu-bvh", help="CMU の BVH 版（cgspeed）を展開したフォルダ")
    e.add_argument("--style")
    e.add_argument("--out", required=True)
    e.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 2))
    p = sub.add_parser("pack")
    p.add_argument("--candidates", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--target", type=int, default=7600)
    p.add_argument("--radius", type=float, default=0.08)
    p.add_argument("--cap", type=json.loads, default=None)
    p.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 2))
    args = ap.parse_args()
    {"extract": cmd_extract, "pack": cmd_pack}[args.cmd](args)


if __name__ == "__main__":
    main()
