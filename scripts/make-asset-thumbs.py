#!/usr/bin/env python3
"""assets.aipictors.com（R2 バケット assets）の webp の縮小版を作って _t/<幅>/<元のキー> に置く。

app/utils/resized-image-url.ts の toResizedImageUrl が assets の webp を _t/96・_t/240 に差し替える。
置いていないキーは 404 になり、head の RESIZED_IMAGE_FALLBACK_SCRIPT が元の画像に戻す（動くが遅い）ので、
assets に webp を足したらこれを流す（既にあるものは飛ばす）。

使い方: python3 -I scripts/make-asset-thumbs.py [--dry-run] [--force]
必要: cwebp（brew install webp）、rclone、~/.config/aipictors/cloudflare.env（CLOUDFLARE_API_TOKEN / ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_ENDPOINT）
動く webp（ANIM）は cwebp で縮めると 1 コマ目だけになるので、元のバイトをそのまま置く
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
import urllib.parse
import urllib.request

WIDTHS = [96, 240]
BUCKET = "assets"
ORIGIN = "https://assets.aipictors.com/"


def load_env():
    env = {}
    for line in open(os.path.expanduser("~/.config/aipictors/cloudflare.env")):
        line = line.strip()
        if "=" in line and not line.startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def list_keys(env):
    keys, cursor = [], None
    while True:
        url = (
            f"https://api.cloudflare.com/client/v4/accounts/{env['CLOUDFLARE_ACCOUNT_ID']}"
            f"/r2/buckets/{BUCKET}/objects?per_page=1000" + (f"&cursor={cursor}" if cursor else "")
        )
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + env["CLOUDFLARE_API_TOKEN"]})
        data = json.load(urllib.request.urlopen(req))
        keys += [o["key"] for o in data["result"]]
        cursor = (data.get("result_info") or {}).get("cursor")
        if not cursor or not data["result"]:
            return keys


def main():
    dry, force = "--dry-run" in sys.argv, "--force" in sys.argv
    env = load_env()
    keys = list_keys(env)
    have = set(keys)
    targets = [k for k in keys if k.endswith(".webp") and not k.startswith("_t/")]
    work = tempfile.mkdtemp(prefix="asset-thumbs-")
    jobs = [(k, w) for k in targets for w in WIDTHS if force or f"_t/{w}/{k}" not in have]
    skipped = len(targets) * len(WIDTHS) - len(jobs)
    made = anim = 0

    def make(job):
        key, w = job
        src = os.path.join(work, "src", str(w), key)
        out = os.path.join(work, str(w), key)
        for path in (src, out):
            os.makedirs(os.path.dirname(path), exist_ok=True)
        # 既定の Python の User-Agent は Cloudflare に 403 で弾かれる
        req = urllib.request.Request(ORIGIN + urllib.parse.quote(key), headers={"User-Agent": "aipictors-asset-thumbs/1"})
        with urllib.request.urlopen(req, timeout=30) as res, open(src, "wb") as f:
            shutil.copyfileobj(res, f)
        if b"ANIM" in open(src, "rb").read(65536):
            shutil.copy(src, out)
            return True
        # 元より小さくならない（もう小さい）ときは元のまま
        subprocess.run(["cwebp", "-quiet", "-q", "80", "-m", "5", "-resize", str(w), "0", src, "-o", out], check=True, timeout=60)
        if os.path.getsize(out) >= os.path.getsize(src):
            shutil.copy(src, out)
        return False

    if not dry:
        with ThreadPoolExecutor(max_workers=8) as pool:
            for was_anim in pool.map(make, jobs):
                made += 1
                anim += was_anim
    else:
        made = len(jobs)
    if not dry:
        rc_env = dict(os.environ,
            RCLONE_CONFIG_R2_TYPE="s3", RCLONE_CONFIG_R2_PROVIDER="Cloudflare",
            RCLONE_CONFIG_R2_ACCESS_KEY_ID=env["R2_ACCESS_KEY_ID"],
            RCLONE_CONFIG_R2_SECRET_ACCESS_KEY=env["R2_SECRET_ACCESS_KEY"],
            RCLONE_CONFIG_R2_ENDPOINT=env["R2_ENDPOINT"])
        for w in WIDTHS:
            d = os.path.join(work, str(w))
            if os.path.isdir(d):
                subprocess.run([os.path.expanduser("~/.local/bin/rclone"), "copy", d, f"r2:{BUCKET}/_t/{w}",
                    "--transfers", "16", "--header-upload", "Cache-Control: public, max-age=31536000",
                    "--header-upload", "Content-Type: image/webp"], check=True, env=rc_env)
    shutil.rmtree(work, ignore_errors=True)
    print(f"対象 {len(targets)} 枚、作成 {made}（動く画像はそのまま {anim}）、既にある {skipped}")


if __name__ == "__main__":
    main()
