"""見本画像（PNG）を 512px の WebP にして R2 の assets へ上げ、見本の一覧（style-gallery-images.ts）を作り直す。
使い方: python3 -I build.py <png の作業ディレクトリ> [--upload]
PNG は <dir>/png/<model>/<slug>.png。WebP は <dir>/webp/<model>/<slug>.webp"""
import os, subprocess, sys
from PIL import Image

base = sys.argv[1]
upload = "--upload" in sys.argv
repo = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
env = dict(os.environ)
for line in open(os.path.expanduser("~/.config/aipictors/cloudflare.env")):
    line = line.strip()
    if "=" in line and not line.startswith("#"):
        k, v = line.replace("export ", "").split("=", 1)
        env[k] = v.strip('"')
manifest = {}
for model in sorted(os.listdir(f"{base}/png")):
    slugs = []
    for f in sorted(os.listdir(f"{base}/png/{model}")):
        slug = f[:-4]
        out = f"{base}/webp/{model}/{slug}.webp"
        if not os.path.exists(out):
            os.makedirs(os.path.dirname(out), exist_ok=True)
            im = Image.open(f"{base}/png/{model}/{f}").convert("RGB")
            im = im.resize((512, round(im.height * 512 / im.width)), Image.LANCZOS)
            im.save(out, "WEBP", quality=80, method=6)
        if upload and not os.path.exists(out + ".up"):
            r = subprocess.run(["npx", "wrangler", "r2", "object", "put", f"assets/style-gallery/{model}/{slug}.webp", "--file", out,
                                "--content-type", "image/webp", "--cache-control", "public, max-age=31536000", "--remote"],
                               cwd=repo, env=env, capture_output=True, text=True)
            if r.returncode != 0:
                print("UPFAIL", model, slug, r.stderr[-200:]); continue
            open(out + ".up", "w").close()
        if not upload or os.path.exists(out + ".up"):
            slugs.append(slug)
    manifest[model] = slugs
lines = ["/**", " * 見本画像がある (モデル id → スタイルの slug) の一覧", " * 画像を足したら scripts/style-gallery/build.py で作り直す", " */",
         "export const STYLE_GALLERY_IMAGES: Record<string, string[]> = {"]
for model, slugs in manifest.items():
    lines.append(f'  {model}: [')
    lines += [f'    "{s}",' for s in slugs]
    lines.append("  ],")
lines.append("}")
open(f"{repo}/app/lib/style-presets/style-gallery-images.ts", "w").write("\n".join(lines) + "\n")
print("DONE", {k: len(v) for k, v in manifest.items()})
