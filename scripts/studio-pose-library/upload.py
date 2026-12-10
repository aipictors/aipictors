"""
作ったポーズ集（out/v1/ の manifest・カテゴリの塊・検索の索引）を R2（assets バケットの generation/studio/poses/v1/）に置き、
フロントの manifest の URL（utils/studio-pose-library-manifest-url.ts）を書き換える。
--kind motions はモーション（out/motions-v1/ → motions/v1/、utils/studio-motion-library-manifest-url.ts）、
--kind thumbs は公開ページ用のサムネ（out/thumbs/ → poses/v1/thumbs/<カテゴリ>/<番号>.webp）。

ファイル名にハッシュが付いているので Cache-Control は 1 年・immutable。前の版のファイルは消さない（古い画面が読めるように）。
必要: rclone、~/.config/aipictors/cloudflare.env（R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_ENDPOINT）

  python upload.py --dir out/v1 [--dry]
  python upload.py --kind motions --dir out/motions-v1
  python upload.py --kind thumbs --dir out/thumbs
"""

import argparse
import glob
import os
import re
import subprocess

BUCKET = "assets"
ORIGIN = "https://assets.aipictors.com"
UTILS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "app", "routes", "($lang).generation_.studio", "utils")
CACHE = "Cache-Control: public, max-age=31536000, immutable"
# 種類 → (R2 の場所, [(含める, Content-Type)], URL を書くファイル)
KINDS = {
    "poses": (
        "generation/studio/poses/v1",
        [("*.bin", "application/octet-stream"), ("manifest.*.json", "application/json; charset=utf-8")],
        "studio-pose-library-manifest-url.ts",
    ),
    "motions": (
        "generation/studio/motions/v1",
        [("clips/*.bin", "application/octet-stream"), ("manifest.*.json", "application/json; charset=utf-8")],
        "studio-motion-library-manifest-url.ts",
    ),
    # 番号の名前（ハッシュなし）。作り直すときは v2 にする
    "thumbs": ("generation/studio/poses/v1/thumbs", [("*/*.webp", "image/webp")], None),
}


def read_env(path: str) -> dict:
    env = {}
    for line in open(os.path.expanduser(path)):
        line = line.strip()
        if "=" in line and not line.startswith("#"):
            key, value = line.split("=", 1)
            env[key.replace("export ", "").strip()] = value.strip().strip('"').strip("'")
    return env


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kind", choices=sorted(KINDS), default="poses")
    ap.add_argument("--dir", required=True)
    ap.add_argument("--env", default="~/.config/aipictors/cloudflare.env")
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()
    prefix, patterns, url_name = KINDS[args.kind]
    manifest = [f for f in glob.glob(os.path.join(args.dir, "*")) if re.search(r"manifest\.[0-9a-f]{10}\.json$", f)]
    if url_name and len(manifest) != 1:
        raise SystemExit("manifest が 1 つではない")
    env = read_env(args.env)
    rc_env = dict(
        os.environ,
        RCLONE_CONFIG_R2_TYPE="s3",
        RCLONE_CONFIG_R2_PROVIDER="Cloudflare",
        RCLONE_CONFIG_R2_ACCESS_KEY_ID=env["R2_ACCESS_KEY_ID"],
        RCLONE_CONFIG_R2_SECRET_ACCESS_KEY=env["R2_SECRET_ACCESS_KEY"],
        RCLONE_CONFIG_R2_ENDPOINT=env["R2_ENDPOINT"],
    )
    rclone = os.path.expanduser("~/.local/bin/rclone")
    for pattern, content_type in patterns:
        cmd = [
            rclone,
            "copy",
            args.dir,
            f"r2:{BUCKET}/{prefix}",
            "--include",
            pattern,
            "--header-upload",
            CACHE,
            "--header-upload",
            f"Content-Type: {content_type}",
            "--transfers",
            "8",
            "--tpslimit",
            "40",
            "--retries",
            "5",
            "--low-level-retries",
            "20",
            "--stats-log-level",
            "NOTICE",
        ]
        if args.dry:
            cmd.append("--dry-run")
        subprocess.run(cmd, check=True, env=rc_env)
        print("uploaded", pattern)
    if not url_name:
        return
    url = f"{ORIGIN}/{prefix}/{os.path.basename(manifest[0])}"
    url_file = os.path.join(UTILS, url_name)
    source = open(url_file).read()
    source = re.sub(r'"https://assets\.aipictors\.com/' + re.escape(prefix) + r'/[^"]+"', f'"{url}"', source)
    if not args.dry:
        open(url_file, "w").write(source)
    print(url)


if __name__ == "__main__":
    main()
