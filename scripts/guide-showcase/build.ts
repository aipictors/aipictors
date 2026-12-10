/**
 * 解説記事の作例を WebP にして R2 に上げ、app/lib/guides/guide-showcase.json を書く
 *
 *   1. bun scripts/guide-showcase/make-plan.ts                       # plan.json（呪文・モデル・seed）
 *   2. bun scripts/guide-showcase/gen.ts --pod <podId> --out <dir>    # 候補の PNG（<id>_s<seed>.png）
 *   3. PNG を 1 枚ずつ目で見て、使う seed を picks.json に書く（全年齢・大人の顔立ち・崩れた手や顔がないもの）
 *   4. bun scripts/guide-showcase/build.ts --src <dir>             # WebP を作るだけ（/tmp/guide-showcase）
 *      bun scripts/guide-showcase/build.ts --src <dir> --upload    # R2 の assets/seo/guides/ に上げて JSON を書く
 *
 * - ファイル名に seed を入れる（選び直したら URL が変わる。1 年キャッシュするため）
 * - 幅は表示の大きさに合わせて 2 つ（1x と 2x）。カバーは SNS のカード用に 1200x630 の JPEG（{id}-og.jpg）も作る
 * - 比べる作例（group）は同じ seed を選ぶ（picks.json は group ごとに 1 つの seed）
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { PlanJob } from "./make-plan"
import picks from "./picks.json"
import plan from "./plan.json"

const WORK_DIR = "/tmp/guide-showcase"
const REPO = join(import.meta.dir, "..", "..")
const OUT_JSON = join(REPO, "app/lib/guides/guide-showcase.json")
const R2_PREFIX = "assets/seo/guides"

const upload = process.argv.includes("--upload")
const srcIndex = process.argv.indexOf("--src")
const srcDir = srcIndex >= 0 ? process.argv[srcIndex + 1] : null
if (!srcDir) {
  console.log("usage: bun scripts/guide-showcase/build.ts --src <dir> [--upload]")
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

const run = (command: string, args: string[]) => {
  const result = spawnSync(command, args, { cwd: REPO, env })
  if (result.status !== 0) {
    throw new Error(`${command} ${result.stderr.toString().slice(-300)}`)
  }
}

const put = (file: string, key: string, contentType: string) => {
  if (existsSync(`${file}.up`)) return
  run("npx", [
    "wrangler",
    "r2",
    "object",
    "put",
    `${R2_PREFIX}/${key}`,
    "--file",
    file,
    "--content-type",
    contentType,
    "--cache-control",
    "public, max-age=31536000, immutable",
    "--remote",
  ])
  writeFileSync(`${file}.up`, "")
}

/** 表示の幅（1x）。2x はこの倍（元の幅を超えない） */
const displayWidth = (job: PlanJob) =>
  job.id.endsWith("-cover") ? 640 : job.width > 768 ? 400 : 256

const images: Record<string, unknown> = {}
const seedOf = picks as Record<string, number>
for (const job of plan as PlanJob[]) {
  const seed = seedOf[job.group ?? job.id]
  if (seed === undefined) {
    console.log("skip (no pick)", job.id)
    continue
  }
  const src = join(srcDir, `${job.id}_s${seed}.png`)
  if (!existsSync(src)) {
    console.log("skip (no png)", job.id, seed)
    continue
  }
  const base = displayWidth(job)
  const widths = [base, Math.min(base * 2, job.width)]
  for (const width of widths) {
    const out = join(WORK_DIR, `${job.id}-${seed}-${width}.webp`)
    if (!existsSync(out)) {
      run("cwebp", ["-quiet", "-q", "80", "-resize", String(width), "0", src, "-o", out])
    }
    if (upload) put(out, `${job.id}-${seed}-${width}.webp`, "image/webp")
  }
  if (job.id.endsWith("-cover")) {
    const og = join(WORK_DIR, `${job.id}-${seed}-og.jpg`)
    if (!existsSync(og)) {
      run("ffmpeg", [
        "-v",
        "error",
        "-y",
        "-i",
        src,
        "-vf",
        "scale=1200:-2,crop=1200:630",
        "-q:v",
        "3",
        og,
      ])
    }
    if (upload) put(og, `${job.id}-${seed}-og.jpg`, "image/jpeg")
  }
  images[job.id] = {
    id: job.id,
    width: job.width,
    height: job.height,
    widths,
    modelId: job.modelId,
    model: job.model,
    prompt: job.prompt,
    negativePrompt: job.negativePrompt,
    seed,
  }
}

/**
 * features 記事の本番の画面写真（<src>/../feat/<ja|en>-<name>.png。撮り方は feat.mjs、ログインなし・ライト表示）。
 * id は日本語が ft-<name>、英語が ft-<name>-en（ほかの言語の版も英語の画面を使う）。seed の代わりに撮った日をファイル名に入れる
 */
const SCREENS = ["generation", "models", "studio", "train", "upload", "keywords", "video", "rankings"]
const SCREEN_DATE = 1210
const screenDir = join(srcDir, "..", "feat")
for (const lang of ["ja", "en"]) {
  for (const name of SCREENS) {
    const src = join(screenDir, `${lang}-${name}.png`)
    if (!existsSync(src)) {
      console.log("skip (no screen)", lang, name)
      continue
    }
    const id = lang === "ja" ? `ft-${name}` : `ft-${name}-en`
    const size = spawnSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", src]).stdout.toString()
    const width = Number(size.match(/pixelWidth: (\d+)/)?.[1])
    const height = Number(size.match(/pixelHeight: (\d+)/)?.[1])
    const widths = [480, Math.min(960, width)]
    for (const w of widths) {
      const out = join(WORK_DIR, `${id}-${SCREEN_DATE}-${w}.webp`)
      if (!existsSync(out)) {
        run("cwebp", ["-quiet", "-q", "82", "-resize", String(w), "0", src, "-o", out])
      }
      if (upload) put(out, `${id}-${SCREEN_DATE}-${w}.webp`, "image/webp")
    }
    images[id] = {
      id,
      width,
      height,
      widths,
      modelId: "",
      model: "",
      prompt: "",
      negativePrompt: "",
      seed: SCREEN_DATE,
    }
  }
}

if (upload) {
  writeFileSync(
    OUT_JSON,
    `${JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), images }, null, 2)}\n`,
  )
  console.log("wrote", OUT_JSON, Object.keys(images).length)
} else {
  console.log("dry run:", Object.keys(images).length, "images in", WORK_DIR)
}
