/**
 * R18 の画像生成の紹介ページ（/generation/nsfw）に並べる作例を作る
 *
 * 作例は投稿作品ではなく、Aipictors の生成機の R18 向け公式モデルで作った画像（イラスト調とリアル調の両方）。
 *
 *   1. 生成: 本番の生成ポッドの A1111 互換 API（https://<pod>-8000.proxy.runpod.net/sdapi/v1/txt2img）で、
 *      samples.json の呪文・モデル・seed を使って 832x1216 の PNG を作り、<src>/<id>.png に置く
 *      （ポッドの /sdapi/v1/progress が job_count 0 のときに 1 件ずつ投げる。利用者の生成を待たせないため）
 *   2. 確認: PNG を 1 枚ずつ目で見る。大人の女性 1 人のピンナップだけ（未成年に見えるもの・二人以上・行為・崩れた絵は外す）
 *   3. bun scripts/nsfw-showcase/generate.ts --src <dir>            # モザイクの WebP を作るだけ（/tmp/nsfw-showcase）
 *      bun scripts/nsfw-showcase/generate.ts --src <dir> --upload   # R2 の assets/seo/nsfw-showcase/ へ上げて JSON を書く
 *
 * - 年齢確認なしで開けるページなので、画像は全体を粗いモザイクにした 480px の WebP だけを置く（元の PNG は出さない）
 * - 呪文には必ず adult / mature を入れ、ネガティブに child・loli・teen などを入れる
 *
 * 出力: app/lib/nsfw-showcase/nsfw-showcase.json（コミットしてデプロイ）
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import samples from "./samples.json"

const WORK_DIR = "/tmp/nsfw-showcase"
const REPO = join(import.meta.dir, "..", "..")
const OUT_JSON = join(REPO, "app/lib/nsfw-showcase/nsfw-showcase.json")
const R2_PREFIX = "assets/seo/nsfw-showcase"
const PUBLIC_PREFIX = "https://assets.aipictors.com/seo/nsfw-showcase"

/** モザイクの粗さ: 横をこのマス数にしてから 480px に戻す */
const MOSAIC_CELLS = 24
const IMAGE_WIDTH = 480

type Sample = {
  id: string
  style: "ILLUSTRATION" | "REAL"
  modelId: string
  model: string
  prompt: string
  negativePrompt: string
  seed: number
  tags: string[]
}

const upload = process.argv.includes("--upload")
const srcIndex = process.argv.indexOf("--src")
const srcDir = srcIndex >= 0 ? process.argv[srcIndex + 1] : null
if (!srcDir) {
  console.log(
    "usage: bun scripts/nsfw-showcase/generate.ts --src <dir> [--upload]",
  )
  process.exit(1)
}

mkdirSync(WORK_DIR, { recursive: true })
const env = { ...process.env }
for (const line of readFileSync(
  `${process.env.HOME}/.config/aipictors/cloudflare.env`,
  "utf8",
).split("\n")) {
  const m = line.replace(/^export /, "").match(/^([A-Z_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].replace(/^"|"$/g, "")
}

const items = []
for (const sample of samples as Sample[]) {
  const src = join(srcDir, `${sample.id}.png`)
  const png = join(WORK_DIR, `${sample.id}.png`)
  const out = join(WORK_DIR, `${sample.id}.webp`)
  if (!existsSync(src)) {
    console.log("skip (no png)", sample.id)
    continue
  }
  if (!existsSync(out)) {
    // ffmpeg で粗いモザイクの PNG にしてから cwebp で WebP に（Homebrew の ffmpeg は WebP を書けない）
    const ff = spawnSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-i",
      src,
      "-vf",
      `scale=${MOSAIC_CELLS}:-2:flags=area,scale=${IMAGE_WIDTH}:-2:flags=neighbor`,
      "-frames:v",
      "1",
      png,
    ])
    const cw =
      ff.status === 0
        ? spawnSync("cwebp", ["-quiet", "-q", "80", png, "-o", out])
        : ff
    if (cw.status !== 0) {
      console.log("skip (convert)", sample.id, cw.stderr.toString().slice(-200))
      continue
    }
  }
  if (upload && !existsSync(`${out}.up`)) {
    const put = spawnSync(
      "npx",
      [
        "wrangler",
        "r2",
        "object",
        "put",
        `${R2_PREFIX}/${sample.id}.webp`,
        "--file",
        out,
        "--content-type",
        "image/webp",
        "--cache-control",
        "public, max-age=31536000",
        "--remote",
      ],
      { cwd: REPO, env },
    )
    if (put.status !== 0) {
      console.log("skip (upload)", sample.id, put.stderr.toString().slice(-200))
      continue
    }
    writeFileSync(`${out}.up`, "")
  }
  // 832x1216 → 480 幅
  const height = Math.round((IMAGE_WIDTH * 1216) / 832)
  items.push({
    id: sample.id,
    style: sample.style,
    modelId: sample.modelId,
    model: sample.model,
    prompt: sample.prompt,
    negativePrompt: sample.negativePrompt,
    tags: sample.tags,
    image: `${PUBLIC_PREFIX}/${sample.id}.webp`,
    width: IMAGE_WIDTH,
    height: height % 2 === 0 ? height : height + 1,
  })
}

if (upload) {
  mkdirSync(join(REPO, "app/lib/nsfw-showcase"), { recursive: true })
  writeFileSync(
    OUT_JSON,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), items }, null, 2)}\n`,
  )
  console.log("wrote", OUT_JSON, items.length)
} else {
  console.log("dry run:", items.length, "items in", WORK_DIR)
}
