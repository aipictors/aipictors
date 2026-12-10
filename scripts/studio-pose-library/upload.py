"""
作ったポーズ集（out/v1/ の manifest・カテゴリの塊・検索の索引）を R2（assets バケットの generation/studio/poses/v1/）に置き、
フロントの manifest の URL（utils/studio-pose-library-manifest-url.ts）を書き換える。

ファイル名にハッシュが付いているので Cache-Control は 1 年・immutable。前の版のファイルは消さない（古い画面が読めるように）。
必要: rclone、~/.config/aipictors/cloudflare.env（R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_ENDPOINT）

  python upload.py --dir out/v1 [--dry]
"""

import argparse
import glob
import os
import re
import subprocess

BUCKET = "assets"
PREFIX = "generation/studio/poses/v1"
ORIGIN = "https://assets.aipictors.com"
URL_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..",
    "..",
    "app",
    "routes",
    "($lang).generation_.studio",
    "utils",
    "studio-pose-library-manifest-url.ts",
)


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
    ap.add_argument("--dir", required=True)
    ap.add_argument("--env", default="~/.config/aipictors/cloudflare.env")
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()
    files = sorted(glob.glob(os.path.join(args.dir, "*")))
    manifest = [f for f in files if re.search(r"manifest\.[0-9a-f]{10}\.json$", f)]
    if len(manifest) != 1:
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
    for kind, pattern, content_type in (
        ("bin", "*.bin", "application/octet-stream"),
        ("json", "manifest.*.json", "application/json; charset=utf-8"),
    ):
        cmd = [
            rclone,
            "copy",
            args.dir,
            f"r2:{BUCKET}/{PREFIX}",
            "--include",
            pattern,
            "--header-upload",
            "Cache-Control: public, max-age=31536000, immutable",
            "--header-upload",
            f"Content-Type: {content_type}",
            "--transfers",
            "8",
        ]
        if args.dry:
            cmd.append("--dry-run")
        subprocess.run(cmd, check=True, env=rc_env)
        print("uploaded", kind)
    url = f"{ORIGIN}/{PREFIX}/{os.path.basename(manifest[0])}"
    source = open(URL_FILE).read()
    source = re.sub(r'"https://assets\.aipictors\.com/generation/studio/poses/v1/[^"]+"', f'"{url}"', source)
    if not args.dry:
        open(URL_FILE, "w").write(source)
    print(url)


if __name__ == "__main__":
    main()
