"""
作り済みのモーション（out/motions-vN）の名前だけを付け直す（クリップのファイルは変えない）。
  python relabel_motions.py --dir out/motions-v1b
manifest のハッシュが変わるので、そのあと upload.py --kind motions で置き直す。
"""

import argparse
import glob
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from motion import dedupe_labels  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dir", required=True)
    args = ap.parse_args()
    (path,) = glob.glob(os.path.join(args.dir, "manifest.*.json"))
    manifest = json.load(open(path))
    dedupe_labels(manifest["clips"])
    body = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode()
    name = f"manifest.{hashlib.sha256(body).hexdigest()[:10]}.json"
    open(os.path.join(args.dir, name), "wb").write(body)
    if os.path.join(args.dir, name) != path:
        os.remove(path)
    labels = [c["label"] for c in manifest["clips"]]
    print(name, "unique", len(set(labels)), "of", len(labels))


if __name__ == "__main__":
    main()
