"""
ポーズ集の静的サムネ（公開のポーズ一覧ページ用）を描く

使い方（README.md）:
  python thumbs.py --dir out/v1 --out out/thumbs [--sheet out/thumb-sheet.png]

out/v1 の manifest とカテゴリのバイナリ（配るものと同じ数値）から、人形の 20 点を太めの棒人間で描き、
256×256 の WebP（品質 70）を out/thumbs/<カテゴリid>/<番号>.webp に書く（番号はカテゴリ内の 0 始まり = id `lib:<cat>/<index>`）。
"""

from __future__ import annotations

import argparse
import glob
import io
import json
import math
import os
import struct
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from posekit import PI, doll_points  # noqa: E402

SIZE = 256
SS = 3  # 描いてから縮める倍率（なめらかにする）
YAW = math.radians(-28)  # 正面やや斜め（体の左前から見る）
PITCH = math.radians(8)  # 少し上から
QUALITY = 70
BG = (255, 255, 255)
NEAR = (78, 96, 128)  # 手前の手足・体
FAR = (150, 163, 186)  # 奥の手足
HEAD = (96, 112, 142)
FLOOR = (214, 218, 226)
SEGMENTS = [
    ("rHip", "rKnee", "r", 0.12),
    ("rKnee", "rAnkle", "r", 0.1),
    ("rAnkle", "rToe", "r", 0.08),
    ("lHip", "lKnee", "l", 0.12),
    ("lKnee", "lAnkle", "l", 0.1),
    ("lAnkle", "lToe", "l", 0.08),
    ("rShoulder", "rElbow", "r", 0.09),
    ("rElbow", "rWrist", "r", 0.08),
    ("rWrist", "rHand", "r", 0.07),
    ("lShoulder", "lElbow", "l", 0.09),
    ("lElbow", "lWrist", "l", 0.08),
    ("lWrist", "lHand", "l", 0.07),
    ("neck", "headCenter", "c", 0.07),
]


def read_chunk(path: str):
    data = open(path, "rb").read()
    assert data[:4] == b"SPL1"
    count, stride, _ = struct.unpack("<HBB", data[4:8])
    out = []
    for i in range(count):
        row = data[8 + i * stride : 8 + (i + 1) * stride]
        angles = np.frombuffer(row[:33], dtype=np.int8).astype(np.float64) * (180 / 127)
        lift = row[33] / 100
        out.append((angles.reshape(11, 3), lift))
    return out


def view(points: np.ndarray) -> np.ndarray:
    """(x, y, 奥行き) に回す。+Z（体の正面）がカメラ側"""
    c, s = math.cos(YAW), math.sin(YAW)
    x = points[:, 0] * c + points[:, 2] * s
    z = -points[:, 0] * s + points[:, 2] * c
    cp, sp = math.cos(PITCH), math.sin(PITCH)
    y = points[:, 1] * cp - z * sp
    depth = z * cp + points[:, 1] * sp
    return np.stack([x, y, depth], axis=1)


def render(pose: np.ndarray, lift: float) -> Image.Image:
    pts = doll_points(pose, ground=True)
    pts[:, 1] += lift
    v = view(pts)
    floor = view(np.array([[pts[:, 0].mean(), 0.0, pts[:, 2].mean()]]))[0]
    head_r = 0.12
    xs = np.concatenate([v[:, 0], [v[PI["headCenter"], 0] - head_r, v[PI["headCenter"], 0] + head_r]])
    ys = np.concatenate([v[:, 1], [v[PI["headCenter"], 1] + head_r, floor[1]]])
    w, h = xs.max() - xs.min() + 0.25, ys.max() - ys.min() + 0.25
    scale = min(SIZE * 0.95 / 1.85, SIZE * 0.92 / max(w, h)) * SS
    cx = (xs.max() + xs.min()) / 2
    cy = (ys.max() + ys.min()) / 2
    full = SIZE * SS

    def px(x, y):
        return (full / 2 + (x - cx) * scale, full / 2 - (y - cy) * scale)

    img = Image.new("RGB", (full, full), BG)
    d = ImageDraw.Draw(img)
    # 床の線（足もとの楕円）
    fx, fy = px(floor[0], floor[1])
    rx, ry = 0.55 * scale, 0.55 * scale * math.sin(PITCH) * 1.6
    d.ellipse([fx - rx, fy - ry, fx + rx, fy + ry], outline=FLOOR, width=int(2.2 * SS))
    # 奥から順に描く
    items = []
    for a, b, side, width in SEGMENTS:
        A, B = v[PI[a]], v[PI[b]]
        items.append(((A[2] + B[2]) / 2, "seg", (A, B, side, width)))
    items.append((v[PI["headCenter"], 2], "head", None))
    torso = [v[PI[n]] for n in ("rShoulder", "lShoulder", "lHip", "rHip")]
    items.append((float(np.mean([t[2] for t in torso])), "torso", torso))
    near_side = "l" if v[PI["lShoulder"], 2] + v[PI["lHip"], 2] > v[PI["rShoulder"], 2] + v[PI["rHip"], 2] else "r"
    for _, kind, item in sorted(items, key=lambda t: t[0]):
        if kind == "torso":
            poly = [px(t[0], t[1]) for t in item]
            d.polygon(poly, fill=NEAR)
            lw = int(0.1 * scale)
            d.line(poly + [poly[0]], fill=NEAR, width=lw, joint="curve")
            for x, y in poly:
                d.ellipse([x - lw / 2, y - lw / 2, x + lw / 2, y + lw / 2], fill=NEAR)
            continue
        if kind == "head":
            hx, hy = px(v[PI["headCenter"], 0], v[PI["headCenter"], 1])
            r = head_r * scale
            d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=HEAD)
            continue
        A, B, side, width = item
        color = NEAR if side in ("c", near_side) else FAR
        p, q = px(A[0], A[1]), px(B[0], B[1])
        lw = max(2, int(width * scale))
        ow = lw + int(0.035 * scale)  # 手前の手足と胴の境目が見えるように、白い縁を先に描く
        d.line([p, q], fill=BG, width=ow)
        for x, y in (p, q):
            d.ellipse([x - ow / 2, y - ow / 2, x + ow / 2, y + ow / 2], fill=BG)
        d.line([p, q], fill=color, width=lw)
        for x, y in (p, q):
            d.ellipse([x - lw / 2, y - lw / 2, x + lw / 2, y + lw / 2], fill=color)
    return img.resize((SIZE, SIZE), Image.LANCZOS)


def work(job):
    path, cid, start, rows, out = job
    sizes = []
    os.makedirs(os.path.join(out, cid), exist_ok=True)
    for k, (pose, lift) in enumerate(rows):
        buf = io.BytesIO()
        render(pose, lift).save(buf, "WEBP", quality=QUALITY, method=6)
        body = buf.getvalue()
        open(os.path.join(out, cid, f"{start + k}.webp"), "wb").write(body)
        sizes.append(len(body))
    return sizes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--sheet")
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 2))
    args = ap.parse_args()
    manifest = json.load(open(glob.glob(os.path.join(args.dir, "manifest.*.json"))[0]))
    jobs = []
    for c in manifest["categories"]:
        rows = read_chunk(os.path.join(args.dir, c["file"]))
        for s in range(0, len(rows), 200):
            jobs.append((c["file"], c["id"], s, rows[s : s + 200], args.out))
    sizes = []
    with ProcessPoolExecutor(max_workers=args.workers) as pool:
        for got in pool.map(work, jobs):
            sizes.extend(got)
    stats = dict(count=len(sizes), bytes=sum(sizes), avg=round(sum(sizes) / len(sizes)), max=max(sizes), min=min(sizes))
    json.dump(stats, open(os.path.join(args.out, "..", "thumb-stats.json"), "w"), indent=1)
    print(json.dumps(stats))
    if args.sheet:
        rng = np.random.default_rng(3)
        files = sorted(glob.glob(os.path.join(args.out, "*", "*.webp")))
        picks = [files[i] for i in rng.choice(len(files), size=min(30, len(files)), replace=False)]
        sheet = Image.new("RGB", (6 * SIZE, 5 * (SIZE + 22)), (240, 240, 240))
        d = ImageDraw.Draw(sheet)
        for i, f in enumerate(picks):
            x, y = (i % 6) * SIZE, (i // 6) * (SIZE + 22)
            sheet.paste(Image.open(f).convert("RGB"), (x, y))
            label = f"{os.path.basename(os.path.dirname(f))}/{os.path.basename(f)[:-5]}"
            d.text((x + 6, y + SIZE + 4), label, fill=(60, 60, 60))
        sheet.save(args.sheet)
        print("sheet", args.sheet)


if __name__ == "__main__":
    main()
