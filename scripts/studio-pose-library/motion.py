"""
3Dスタジオのモーション（再生・コマ送りしてどのコマでもポーズにできるクリップ）を作る

使い方（README.md）:
  python motion.py --cmu-bvh dl/cmu-bvh --cmu-desc dl/cmu_desc_all.json --style dl/100STYLE.zip --out out/motions-v1

ポーズ集と同じリターゲット（posekit）で動き全体を 15fps にして、破綻の少ない 2〜12 秒の区間をクリップにする。
出力（out/motions-v1/）: manifest.<hash>.json、clips/<カテゴリ>-<番号>.<hash>.bin、../motion-stats.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import struct
import sys
import zipfile
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import (  # noqa: E402
    JUMP_WORDS,
    MAX_RETARGET_ERROR,
    SOURCES,
    classify,
    desc_term,
    feature,
    find_breakage,
    style_jobs,
)
from posekit import Bvh, CmuBvhSkeleton, StyleSkeleton, clamp_pose, doll_points, remove_heading, retarget, retarget_error  # noqa: E402
from vocab import CATEGORIES, GEO_TERMS  # noqa: E402

FPS = 15
MIN_SECONDS, MAX_SECONDS = 2, 12
CHUNK_SECONDS = 8  # 長い区間はこの長さ前後に切る
MAX_GAP = 2  # これ以下の連続した破綻フレームは前後から補う（それより長いと区間を切る）
MAX_FIXED_RATIO = 0.08  # 補ったフレームがこれより多いクリップは捨てる
MIN_MOTION = 0.012  # 1 コマあたりの点の動き（m、RMS）の平均がこれ未満の止まったクリップは捨てる
SPIKE = 0.3  # 1 コマだけ前後のどちらからもこれ以上離れたコマ（m、一番動いた点）は破綻として補う
JUMP = 0.6  # 隣のコマからこれ以上動いたら（9m/s）振りの反転などの不連続として区間を切る
BREAK = "break"
FIST_TERMS = ("パンチ", "格闘", "キック", "空手チョップ")
GEO_CATS = ("sit", "lie", "crouch", "jump")


def frame_category(source: str, desc: str, pose: np.ndarray, lift: float):
    """build.py の pack と同じ決まりで、1 コマのカテゴリと言葉、フラグ"""
    geo_id, flags = classify(pose, lift)
    dt = desc_term(source, desc)
    if geo_id == "stand":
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
        cat, term = GEO_TERMS[geo_id][0], GEO_TERMS[geo_id]
    if cat == "action" and term[1] in FIST_TERMS:
        flags |= 8
    return cat, term, flags


def track(make_frame, count: int, step: int, desc: str, source: str):
    """動き全体を 15fps で取る。使えないコマは None"""
    jumpish = bool(JUMP_WORDS.search(desc))
    rows = []
    for i in range(0, count, step):
        try:
            fr = make_frame(i)
            pose, gap = retarget(fr)
            if not np.all(np.isfinite(pose)):
                raise ValueError
            pose = clamp_pose(pose)
            if retarget_error(fr, pose) > MAX_RETARGET_ERROR:
                raise ValueError
            pose = remove_heading(pose)
            lift = min(1.2, max(0.0, gap - 0.03)) if jumpish else 0.0
            if find_breakage(pose, lift):
                raise ValueError
            rows.append((pose.astype(np.float32), lift))
        except Exception:  # noqa: BLE001
            rows.append(None)
    return remove_pops(rows)


def remove_pops(rows):
    """リターゲットの振りの反転などで 1 コマだけ飛ぶコマを None に、大きな不連続には区切りを入れる"""
    pts = [doll_points(r[0].astype(np.float64)) if r is not None else None for r in rows]

    def dist(a, b):
        return float(np.sqrt(((pts[a] - pts[b]) ** 2).sum(axis=1)).max())

    for i in range(1, len(rows) - 1):
        if pts[i - 1] is None or pts[i] is None or pts[i + 1] is None:
            continue
        a, b, c = dist(i - 1, i), dist(i, i + 1), dist(i - 1, i + 1)
        if a > SPIKE and b > SPIKE and c < 0.5 * min(a, b):
            rows[i] = None
            pts[i] = None
    out = []
    prev = None
    for i, r in enumerate(rows):
        if r is not None:
            if prev is not None and dist(prev, i) > JUMP * (i - prev):
                out.append(BREAK)
            prev = i
        out.append(r)
    return out


def wrap(d):
    return (d + 180.0) % 360.0 - 180.0


def segments(rows):
    """破綻フレームの短い穴を前後から補い、長い穴で切る → [(poses, lifts, 補った数)]"""
    out = []
    cur: list = []
    fixed = 0
    gap: list[int] = []
    for k, row in enumerate(rows):
        if row is BREAK:
            if cur:
                out.append((cur, fixed))
            cur, fixed, gap = [], 0, []
            continue
        if row is None:
            gap.append(k)
            continue
        if gap:
            if cur and len(gap) <= MAX_GAP:
                a_pose, a_lift = cur[-1]
                b_pose, b_lift = row
                for j in range(1, len(gap) + 1):
                    t = j / (len(gap) + 1)
                    cur.append((a_pose + wrap(b_pose - a_pose) * t, a_lift + (b_lift - a_lift) * t))
                fixed += len(gap)
            else:
                if cur:
                    out.append((cur, fixed))
                cur, fixed = [], 0
            gap = []
        cur.append(row)
    if cur:
        out.append((cur, fixed))
    return out


def make_clips(rows, source: str, trial: str, desc: str):
    clips = []
    min_len, max_len, chunk = MIN_SECONDS * FPS, MAX_SECONDS * FPS, CHUNK_SECONDS * FPS
    for seg, _ in segments(rows):
        n = len(seg)
        if n < min_len:
            continue
        parts = max(1, round(n / chunk)) if n > max_len else 1
        size = n // parts
        for p in range(parts):
            part = seg[p * size : (p + 1) * size if p < parts - 1 else n]
            if len(part) > max_len:
                part = part[:max_len]
            poses = np.stack([x[0] for x in part])
            lifts = np.array([x[1] for x in part], dtype=np.float32)
            clips.append((poses, lifts))
    out = []
    for poses, lifts in clips:
        feats = np.stack([feature(p.astype(np.float64)) for p in poses])
        motion = float(np.mean(np.sqrt(np.mean((feats[1:] - feats[:-1]) ** 2, axis=1)) * math.sqrt(3)))
        cats = []
        flags = []
        terms = []
        for p, lift in zip(poses, lifts):
            c, t, f = frame_category(source, desc, p.astype(np.float64), float(lift))
            cats.append(c)
            terms.append(t)
            flags.append(f)
        count = Counter(cats)
        geo = [(count[c], c) for c in GEO_CATS if count[c] >= 0.4 * len(cats)]
        cat = max(geo)[1] if geo else count.most_common(1)[0][0]
        term = Counter(t for c, t in zip(cats, terms) if c == cat).most_common(1)[0][0]
        lifts = np.where(np.array([c == "jump" for c in cats]), lifts, 0.0)
        out.append(
            dict(
                source=source,
                trial=trial,
                desc=desc,
                cat=cat,
                term=term,
                has_desc=desc_term(source, desc) is not None,
                motion=motion,
                poses=poses,
                lifts=lifts,
                flags=np.array(flags, dtype=np.uint8),
            )
        )
    return out


# CMU の説明（英語）・100STYLE の動きの記号から、クリップを見分ける言葉を取る（名前に足す）
DESC_WORDS = [
    (r"slow", "ゆっくり", "slow"),
    (r"fast|quick|rapid|hurried", "速く", "fast"),
    (r"high", "高く", "high"),
    (r"\blow\b|crouch|stoop", "低く", "low"),
    (r"backward|backwards|\bback\b", "後ろへ", "backward"),
    (r"forward", "前へ", "forward"),
    (r"sideways|side step|sidestep", "横へ", "sideways"),
    (r"left", "左", "left"),
    (r"right", "右", "right"),
    (r"circle|circular|around", "円を描く", "circling"),
    (r"turn", "ターン", "turn"),
    (r"stop", "止まる", "stop"),
    (r"stairs|steps up|step up", "段差", "stairs"),
    (r"stretch", "のび", "stretch"),
    (r"twice|two times|2 times", "2回", "twice"),
    (r"\bwave\b|waving", "手を振る", "wave"),
    (r"one hand|single hand|one arm", "片手", "one hand"),
    (r"both hands|two hands|both arms", "両手", "both hands"),
    (r"drunk|stumble", "ふらふら", "wobbly"),
    (r"tired|exhaust", "疲れて", "tired"),
    (r"happy|joy|cheer", "うれしそう", "happy"),
    (r"angry|mad", "怒って", "angry"),
    (r"sad|depress", "悲しそう", "sad"),
    (r"proud|confident", "堂々と", "proud"),
    (r"sneak|tip ?toe|stealth", "忍び足", "sneaking"),
    (r"limp|injured", "足を引きずる", "limping"),
]
MOVE_WORDS = {
    "FW": ("前進", "forward"),
    "BW": ("後退", "backward"),
    "SW": ("横移動", "sideways"),
    "FR": ("前へ走る", "run forward"),
    "BR": ("後ろへ走る", "run backward"),
    "SR": ("横へ走る", "run sideways"),
    "ID": ("その場", "idle"),
    "TR1": ("ターン", "turn"),
    "TR2": ("ターン", "turn"),
    "TR3": ("ターン", "turn"),
}


def clip_words(c):
    """クリップの説明から (日本語の言葉, 英語の言葉) を最大 2 つずつ"""
    desc = c["desc"].lower().split("|")[0]
    ja, en = [], []
    if c["source"] == "100style":
        move = c["desc"].split()[-1]
        if move in MOVE_WORDS:
            ja.append(MOVE_WORDS[move][0])
            en.append(MOVE_WORDS[move][1])
    for pattern, wja, wen in DESC_WORDS:
        if re.search(pattern, desc) and wja not in ja:
            ja.append(wja)
            en.append(wen)
    return ja[:2], en[:2]


def dedupe_labels(entries):
    """同じ名前が残ったら、CMU の説明（英語）を足し、それでも同じなら番号を付ける。何度かけても同じ結果"""
    for e in entries:
        e["label"] = re.sub(r"・\d+）$", "）", re.sub(r"（([^（）]*)） \d+$", r"（\1）", e["label"]))
        e["labelEn"] = re.sub(r" #\d+$", "", e["labelEn"])
    seen = Counter(e["label"] for e in entries)
    for e in entries:
        hint = e.get("desc", "")
        if seen[e["label"]] > 1 and e["source"] == "cmu" and hint:
            hint = hint.replace("（", "(").replace("）", ")")[:28]
            e["label"] = e["label"][:-1] + f"・{hint}）"
            e["labelEn"] = e["labelEn"][:-1] + f", {hint})"
    seen = Counter(e["label"] for e in entries)
    used = Counter()
    for e in entries:
        if seen[e["label"]] > 1:
            used[e["label"]] += 1
            n = used[e["label"]]
            e["label"] = e["label"][:-1] + f"・{n}）"
            e["labelEn"] = f'{e["labelEn"]} #{n}'


def label_entries(picked, entries):
    """名前を見分けられるようにする: 動作 + 説明の言葉 + 長さ（+ 速さ）。それでも同じなら (2) (3)… を付ける"""
    motions = {}
    for c, e in zip(picked, entries):
        motions.setdefault(e["cat"], []).append(c["motion"])
    for c, e in zip(picked, entries):
        ja_words, en_words = clip_words(c)
        values = sorted(motions[e["cat"]])
        rank = values.index(c["motion"]) / max(1, len(values) - 1)
        speed = ("", "")
        if rank >= 0.8:
            speed = ("大きな動き", "big motion")
        elif rank <= 0.2:
            speed = ("小さな動き", "small motion")
        seconds = f"{len(c['poses']) / FPS:.1f}"
        ja = [e["ja"], *ja_words]
        en = [e["en"], *en_words]
        if speed[0] and not any(w in ja_words for w in ("ゆっくり", "速く")):
            ja.append(speed[0])
            en.append(speed[1])
        e["label"] = "・".join(ja) + f"（{seconds}秒）"
        e["labelEn"] = ", ".join(en) + f" ({seconds}s)"
        e["desc"] = c["desc"].split("|")[0].strip()[:80]
    dedupe_labels(entries)


def cmu_job(args):
    path, desc = args
    bvh = Bvh(open(path, encoding="latin-1").read())
    sk = CmuBvhSkeleton(bvh)
    lows = sorted(sk.lowest_y(i) for i in range(0, bvh.frame_count, 20))
    floor = lows[max(0, len(lows) // 50)]
    step = max(1, round(1 / FPS / bvh.frame_time))
    rows = track(lambda i: sk.frame(1 + i, floor), bvh.frame_count - 1, step, desc, "cmu")
    return clean(rows, "cmu", os.path.basename(path)[:-4], desc)


def style_job(args):
    zpath, name, cuts = args
    with zipfile.ZipFile(zpath) as z:
        bvh = Bvh(z.read(name).decode("latin-1"))
    sk = StyleSkeleton(bvh)
    base = os.path.basename(name)[:-4]
    start, end = cuts if cuts else (0, bvh.frame_count)
    end = min(end, bvh.frame_count)
    lows = sorted(sk.lowest_y(i) for i in range(start, end, 15))
    floor = lows[max(0, len(lows) // 50)]
    style, move = base.rsplit("_", 1)
    desc = f"{style} {move}"
    step = max(1, round(1 / FPS / bvh.frame_time))
    jump_desc = desc if style in ("LeftHop", "RightHop", "TwoFootJump", "Star") else ""
    rows = track(lambda i: sk.frame(start + i, floor), end - start, step, jump_desc, "100style")
    return clean(rows, "100style", base, desc)


def clean(rows, source, trial, desc):
    """補ったコマの多い区間を捨ててからクリップにする"""
    good = []
    for seg, fixed in segments(rows):
        if fixed / max(1, len(seg)) > MAX_FIXED_RATIO:
            continue
        good.extend(seg)
        good.append(None)
        good.extend([None] * MAX_GAP)  # 区間の境目を保つ
    clips = make_clips(good, source, trial, desc)
    return [c for c in clips if c["motion"] >= MIN_MOTION]


def select(clips, target: int, cap: int, per_trial: int, rng):
    """カテゴリが偏らないように選ぶ（説明つき優先、同じ動きからは少しだけ、カテゴリごとに上限）"""
    by_cat: dict[str, list] = {}
    for c in clips:
        by_cat.setdefault(c["cat"], []).append(c)
    picked = []
    for cat, items in by_cat.items():
        order = rng.permutation(len(items))
        items = [items[i] for i in order]
        items.sort(key=lambda c: (not c["has_desc"]))
        taken: Counter = Counter()
        chosen = []
        seen = set()
        for rnd in range(1, per_trial + 1):
            for c in items:
                if len(chosen) >= cap:
                    break
                if id(c) in seen or taken[c["trial"]] >= rnd:
                    continue
                seen.add(id(c))
                taken[c["trial"]] += 1
                chosen.append(c)
        picked.extend(chosen)
    if len(picked) > target:
        rng.shuffle(picked)
        picked = picked[:target]
    return picked


def encode(clip) -> bytes:
    poses, lifts, flags = clip["poses"], clip["lifts"], clip["flags"]
    out = bytearray(b"SMC1")
    out += struct.pack("<HBB", len(poses), FPS, 0)
    rows = []
    for p, lift, f in zip(poses, lifts, flags):
        angles = np.clip(np.round(wrap(p.reshape(-1).astype(np.float64)) / (180 / 127)), -127, 127).astype(np.int8)
        cm = min(255, int(round(float(lift) * 100)))
        # 補ったコマ・丸めで破綻するコマは、前のコマをそのまま使う（配る値で確かめる）
        if find_breakage(angles.astype(np.float64).reshape(11, 3) * (180 / 127), cm / 100) and rows:
            rows.append(rows[-1])
            continue
        rows.append(angles.tobytes() + struct.pack("<BBB", cm, int(f), 0))
    out += b"".join(rows)
    return bytes(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cmu-bvh")
    ap.add_argument("--cmu-desc")
    ap.add_argument("--style")
    ap.add_argument("--out", required=True)
    ap.add_argument("--target", type=int, default=900)
    ap.add_argument("--cap", type=int, default=90, help="1 カテゴリの上限")
    ap.add_argument("--per-trial", type=int, default=2, help="1 つの動きから取るクリップの上限")
    ap.add_argument("--limit", type=int, default=0, help="試し: 動きの数を減らす")
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 2))
    args = ap.parse_args()
    jobs = []
    if args.cmu_bvh:
        desc_map = json.load(open(args.cmu_desc)) if args.cmu_desc else {}
        for root, _, files in os.walk(args.cmu_bvh):
            for f in sorted(files):
                m = re.fullmatch(r"(\d+_\d+)\.bvh", f)
                if m:
                    d = desc_map.get(m.group(1), {})
                    jobs.append((cmu_job, (os.path.join(root, f), f"{d.get('desc', '')} | {d.get('subject', '')}")))
    if args.style:
        jobs += [(style_job, (args.style, n, cut)) for n, cut in style_jobs(args.style)]
    rng = np.random.default_rng(11)
    if args.limit:
        jobs = [jobs[i] for i in rng.choice(len(jobs), size=min(args.limit, len(jobs)), replace=False)]
    print("jobs", len(jobs), flush=True)
    clips = []
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(fn, a) for fn, a in jobs]
        for k, fut in enumerate(futures):
            try:
                clips.extend(fut.result())
            except Exception as error:  # noqa: BLE001
                print("skip", jobs[k][1][:2], error, flush=True)
            if k % 200 == 0:
                print(f"{k}/{len(jobs)} clips {len(clips)}", flush=True)
    print("candidates", len(clips), dict(Counter(c["cat"] for c in clips)), flush=True)
    picked = select(clips, args.target, args.cap, args.per_trial, rng)

    os.makedirs(os.path.join(args.out, "clips"), exist_ok=True)
    for f in os.listdir(os.path.join(args.out, "clips")):
        os.remove(os.path.join(args.out, "clips", f))
    for f in os.listdir(args.out):
        if f.endswith(".json"):
            os.remove(os.path.join(args.out, f))
    cat_order = [c[0] for c in CATEGORIES]
    picked.sort(key=lambda c: (cat_order.index(c["cat"]), c["term"][1], c["trial"]))
    categories, entries = [], []
    counter: Counter = Counter()
    sizes = []
    shortest = None
    for c in picked:
        n = counter[c["cat"]]
        counter[c["cat"]] += 1
        body = encode(c)
        name = f"clips/{c['cat']}-{n}.{hashlib.sha256(body).hexdigest()[:10]}.bin"
        open(os.path.join(args.out, name), "wb").write(body)
        sizes.append(len(body))
        cat_tags = CATEGORIES[cat_order.index(c["cat"])][3]
        tags = [t.strip() for t in f"{c['term'][3]},{cat_tags}".split(",") if t.strip()]
        entries.append(
            dict(
                id=f"{c['cat']}/{n}",
                cat=c["cat"],
                ja=c["term"][1],
                en=c["term"][2],
                tags=list(dict.fromkeys(tags)),
                frames=len(c["poses"]),
                file=name,
                bytes=len(body),
                source=c["source"],
            )
        )
        if shortest is None or len(body) < len(shortest[1]):
            shortest = (entries[-1]["id"], body)
    label_entries(picked, entries)
    for cid, ja, en, _ in CATEGORIES:
        if counter[cid]:
            categories.append(dict(id=cid, ja=ja, en=en, count=counter[cid]))
    manifest = dict(version=1, fps=FPS, sources=SOURCES, categories=categories, clips=entries)
    mbody = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode()
    mname = f"manifest.{hashlib.sha256(mbody).hexdigest()[:10]}.json"
    open(os.path.join(args.out, mname), "wb").write(mbody)
    open(os.path.join(args.out, "..", "motion-sample.bin"), "wb").write(shortest[1])
    import gzip

    stats = dict(
        clips=len(entries),
        categories=dict(counter),
        sources=dict(Counter(e["source"] for e in entries)),
        bytes=dict(avg=round(sum(sizes) / max(1, len(sizes))), max=max(sizes), total=sum(sizes)),
        seconds=dict(avg=round(sum(e["frames"] for e in entries) / max(1, len(entries)) / FPS, 1)),
        manifest=mname,
        manifest_bytes=len(mbody),
        manifest_gzip=len(gzip.compress(mbody)),
        sample=shortest[0],
    )
    json.dump(stats, open(os.path.join(args.out, "..", "motion-stats.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
