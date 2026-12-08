/**
 * R18 の画像生成の紹介ページ（/generation/nsfw）に並べる作例を作る
 *
 *   bun scripts/nsfw-showcase/generate.ts --review   # 候補を選んで、モザイクの画像を作るだけ（/tmp/nsfw-showcase）
 *   bun scripts/nsfw-showcase/generate.ts --upload   # 確認済みの作品だけ R2 の assets/seo/nsfw-showcase/ へ上げて JSON を書く
 *
 * - 本番 API から、呪文を公開している R18 の人気作品を取る（未ログイン扱い）
 * - 呪文まとめ（/r/prompts）と同じ判定（isSafeHubWork）で、未成年を連想させるタグ・呪文の作品を外す。
 *   題名に未成年を連想させる語がある作品・タグが 2 つ未満の作品（判定できない）・版権キャラクター／作品名のタグがある作品も外す
 * - 1 人 1 作品。画風（イラスト・セミリアル・リアル）が偏らないように枠を分ける
 * - 画像は全体を粗いモザイクにした 480px の WebP だけを置く（元の画像の URL はページに出さない）
 *
 * 出力: app/lib/nsfw-showcase/nsfw-showcase.json（コミットしてデプロイ）。月に 1 回くらい作り直す
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import catalog from "../../app/lib/seo-hubs/seo-hub-catalog.json"
import { isSafeHubWork } from "../../app/lib/seo-hubs/seo-hub-safety"
import {
  hasMinorRelatedText,
  isFeaturableSensitiveTag,
} from "../../app/utils/sensitive-tag-filter"

const API = "https://api.aipictors.com/"
const WORK_DIR = "/tmp/nsfw-showcase"
const REPO = join(import.meta.dir, "..", "..")
const OUT_JSON = join(REPO, "app/lib/nsfw-showcase/nsfw-showcase.json")
const R2_PREFIX = "assets/seo/nsfw-showcase"
const PUBLIC_PREFIX = "https://assets.aipictors.com/seo/nsfw-showcase"

/**
 * 画風ごとの枠（足りない分はほかの画風で埋めない）。
 * 年齢確認なしで開ける公開ページなので、実写風（実在の人に見える）の作品は載せない
 */
const QUOTA: Record<string, number> = { ILLUSTRATION: 32, SEMI_REAL: 12 }
/** モザイクの粗さ: 横をこのマス数にしてから 480px に戻す */
const MOSAIC_CELLS = 24
const IMAGE_WIDTH = 480

const upload = process.argv.includes("--upload")

type Work = {
  id: string
  title: string | null
  tagNames: string[]
  prompt: string | null
  style: string | null
  likesCount: number
  isPromptPublic?: boolean
  promptAccessType: string | null
  largeThumbnailImageURL: string | null
  largeThumbnailImageWidth: number
  largeThumbnailImageHeight: number
  user: { id: string } | null
}

const QUERY = `query NsfwShowcase($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
  works(offset: $offset, limit: $limit, where: $where) {
    id title tagNames prompt style likesCount promptAccessType
    largeThumbnailImageURL largeThumbnailImageWidth largeThumbnailImageHeight
    user { id }
  }
}`

const fetchWorks = async (createdAtAfter: string, offset: number) => {
  const resp = await fetch(API, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      query: QUERY,
      variables: {
        offset,
        limit: 100,
        where: {
          ratings: ["R18"],
          isSensitive: true,
          hasPrompt: true,
          isPromptPublic: true,
          orderBy: "LIKES_COUNT",
          sort: "DESC",
          createdAtAfter,
        },
      },
    }),
  })
  const json = (await resp.json()) as { data?: { works?: Work[] } }
  return json.data?.works ?? []
}

/** 版権キャラクター・作品名のタグ（呪文まとめの索引で character / series としているもの） */
const IP_TAGS = new Set(
  (catalog.tags as { name: string; kind: string }[])
    .filter((tag) => tag.kind === "character" || tag.kind === "series")
    .map((tag) => tag.name.normalize("NFKC").toLowerCase()),
)

/**
 * 性行為・体液・暴力的な内容（タグは部分一致、呪文は英単語の境目）。
 * 公開ページの作例は 1 人のピンナップ（裸・下着・水着など）に絞る
 */
const ACT_JA_TERMS = [
  "セックス", "性行為", "挿入", "中出し", "フェラ", "パイズリ", "手コキ", "足コキ", "騎乗位", "正常位", "後背位",
  "バック", "種付け", "射精", "ぶっかけ", "精液", "ザーメン", "輪姦", "乱交", "3p", "痴漢", "レイプ", "凌辱",
  "陵辱", "強姦", "睡姦", "催眠", "触手", "獣姦", "異種姦", "おしっこ", "放尿", "潮吹き", "オナニー", "自慰",
  "クンニ", "アナル", "素股", "精飲", "口内", "イラマ", "拘束", "緊縛", "調教", "奴隷", "おじさん", "オジサン",
  "ntr", "寝取", "百合", "レズ", "ふたなり", "男の娘", "近親", "竿役",
]
const ACT_PROMPT_PATTERN =
  /\b(?:sex\w*|blowjob|fellatio|paizuri|handjob|footjob|cum\w*|penis|vaginal|anal|rape\w*|tentacles?|ejaculation|semen|penetration|missionary|doggystyle|cowgirl position|1boy|2boys|multiple boys|bondage|bdsm|masturbation|fingering|futanari|yuri|hetero|group sex|oral|fucked|insertion|vibrator|dildo)\b/i

const hasActContent = (work: Work) => {
  const tags = (work.tagNames ?? []).map((tag) => tag.normalize("NFKC").toLowerCase())
  if (tags.some((tag) => ACT_JA_TERMS.some((term) => tag.includes(term)))) return true
  const title = (work.title ?? "").normalize("NFKC").toLowerCase()
  if (ACT_JA_TERMS.some((term) => title.includes(term))) return true
  return ACT_PROMPT_PATTERN.test((work.prompt ?? "").replace(/_/g, " "))
}

/**
 * 目で見て外した作品（タグ・呪文の判定をすり抜けた二人以上・行為の構図、モザイクにすると何か分からないもの、
 * 年齢が判断しにくいもの）。作り直すときは /tmp/nsfw-showcase の PNG を並べて見て足す
 */
const EXCLUDED_WORK_IDS = new Set([
  "740486", "837035", "820395", "531498", "835724", "827922", "742292", "824359", "767649", "741660",
  "739783", "534084", "820134", "836260", "714921", "825510", "741546", "534064", "532548", "630100",
  // タグで見て外した作品（子どものキャラクター・版権キャラクター・「うちの娘」・拘束）
  "740928", "837116", "741111", "832856", "742811", "725666", "841528",
  // 何の固有名か分からないタグがある作品
  "739043", "691942", "826681", "739977",
  // 学校を連想させるタグ（図書室）
  "825929",
])

/**
 * 目で見て、タグも 1 つずつ読んで載せてよいと確かめた作品（版権キャラクターのタグは IP_TAGS に無いものも多いので、
 * タグは必ず人が読む。子どもの登場するアニメ・漫画のキャラクターは絶対に載せない）。--review を付けると、この一覧を使わずに候補を選んで /tmp/nsfw-showcase に
 * PNG を作るだけにする（並べて見て、よいものをここへ、だめなものを EXCLUDED_WORK_IDS へ足してから --upload）
 */
const REVIEWED_WORK_IDS = new Set([
  "828881", "737496", "738650", "830818", "827275", "531097", "742108", "733373",
  "727443", "743143", "841468", "822477", "734479", "721183", "533253", "838519",
  "745730", "721044", "843849", "631920",
])
const review = process.argv.includes("--review")

const isShowcaseWork = (work: Work) => {
  const tags = work.tagNames ?? []
  if (EXCLUDED_WORK_IDS.has(work.id)) return false
  if (!review && !REVIEWED_WORK_IDS.has(work.id)) return false
  if (hasActContent(work)) return false
  if (tags.length < 2) return false
  if (!work.largeThumbnailImageURL) return false
  if (work.promptAccessType !== "PUBLIC") return false
  if (hasMinorRelatedText(work.title ?? "")) return false
  if (tags.some((tag) => IP_TAGS.has(tag.normalize("NFKC").toLowerCase()))) {
    return false
  }
  return isSafeHubWork(
    { tagNames: tags, prompt: work.prompt },
    { isSensitive: true },
  )
}

const since = new Date(Date.now() - 730 * 24 * 3600 * 1000)
  .toISOString()
  .slice(0, 10)
const all: Work[] = []
let offset = 0
while (offset < 3000) {
  const works = await fetchWorks(since, offset)
  all.push(...works)
  if (works.length === 0) break
  offset += works.length
}
console.log("fetched", all.length)

const seenUsers = new Set<string>()
const counts: Record<string, number> = {}
const picked: Work[] = []
for (const work of all.sort((a, b) => b.likesCount - a.likesCount)) {
  if (!isShowcaseWork(work)) continue
  const userId = work.user?.id ?? work.id
  if (seenUsers.has(userId)) continue
  if (!work.style || !(work.style in QUOTA)) continue
  const style = work.style
  if ((counts[style] ?? 0) >= QUOTA[style]) continue
  seenUsers.add(userId)
  counts[style] = (counts[style] ?? 0) + 1
  picked.push(work)
}
console.log("picked", picked.length, counts)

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
for (const work of picked) {
  const src = join(WORK_DIR, `${work.id}.src`)
  const out = join(WORK_DIR, `${work.id}.webp`)
  if (!existsSync(out)) {
    const resp = await fetch(work.largeThumbnailImageURL ?? "")
    if (!resp.ok) {
      console.log("skip (download)", work.id, resp.status)
      continue
    }
    writeFileSync(src, Buffer.from(await resp.arrayBuffer()))
    // ffmpeg で粗いモザイクの PNG にしてから cwebp で WebP に（Homebrew の ffmpeg は WebP を書けない）
    const png = join(WORK_DIR, `${work.id}.png`)
    const ff = spawnSync("ffmpeg", [
      "-v", "error", "-y", "-i", src,
      "-vf", `scale=${MOSAIC_CELLS}:-2:flags=area,scale=${IMAGE_WIDTH}:-2:flags=neighbor`,
      "-frames:v", "1", png,
    ])
    const cw =
      ff.status === 0
        ? spawnSync("cwebp", ["-quiet", "-q", "80", png, "-o", out])
        : ff
    if (cw.status !== 0) {
      console.log("skip (convert)", work.id, cw.stderr.toString().slice(-200))
      continue
    }
  }
  if (upload && !existsSync(`${out}.up`)) {
    const put = spawnSync(
      "npx",
      [
        "wrangler", "r2", "object", "put", `${R2_PREFIX}/${work.id}.webp`,
        "--file", out, "--content-type", "image/webp",
        "--cache-control", "public, max-age=31536000", "--remote",
      ],
      { cwd: REPO, env },
    )
    if (put.status !== 0) {
      console.log("skip (upload)", work.id, put.stderr.toString().slice(-200))
      continue
    }
    writeFileSync(`${out}.up`, "")
  }
  const height = Math.round(
    (IMAGE_WIDTH * work.largeThumbnailImageHeight) /
      Math.max(1, work.largeThumbnailImageWidth),
  )
  items.push({
    workId: work.id,
    style: work.style ?? "ILLUSTRATION",
    tags: work.tagNames.filter(isFeaturableSensitiveTag).slice(0, 3),
    image: `${PUBLIC_PREFIX}/${work.id}.webp`,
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
  writeFileSync(join(WORK_DIR, "items.json"), JSON.stringify(items, null, 2))
  console.log("dry run:", items.length, "items in", WORK_DIR)
}
