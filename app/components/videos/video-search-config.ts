import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/** 動画を探すページの 1 ページの本数 */
export const VIDEO_SEARCH_PER_PAGE = 30

/** 開ける最後のページ（0 始まり。深いページは API が遅くなるので、サイトの他の一覧と同じくらいにする） */
export const VIDEO_SEARCH_MAX_PAGE = 49

/** 検索語の長さの上限（API に長い文を渡さない） */
export const VIDEO_QUERY_MAX_LENGTH = 50

export type VideoSort = "popular" | "new" | "views" | "bookmarks"

export type VideoPeriod = "all" | "day" | "week" | "month" | "year"

export type VideoLength = "all" | "short" | "medium" | "long" | "xlong"

export const VIDEO_SORTS: { value: VideoSort; label: MessageDescriptor }[] = [
  {
    value: "popular",
    label: msg({ message: "人気順", context: "Most liked" }),
  },
  { value: "new", label: msg({ message: "新着順", context: "Latest" }) },
  { value: "views", label: msg`閲覧数順` },
  { value: "bookmarks", label: msg`ブックマーク順` },
]

export const VIDEO_PERIODS: { value: VideoPeriod; label: MessageDescriptor }[] =
  [
    { value: "all", label: msg`すべての期間` },
    { value: "day", label: msg`24時間` },
    { value: "week", label: msg`1週間` },
    { value: "month", label: msg`1か月` },
    { value: "year", label: msg`1年` },
  ]

export const VIDEO_LENGTHS: {
  value: VideoLength
  label: MessageDescriptor
  /** 秒（どちらも含む） */
  min: number | null
  max: number | null
}[] = [
  { value: "all", label: msg`すべての長さ`, min: null, max: null },
  { value: "short", label: msg`〜10秒`, min: null, max: 10 },
  { value: "medium", label: msg`11〜30秒`, min: 11, max: 30 },
  { value: "long", label: msg`31秒〜1分`, min: 31, max: 60 },
  { value: "xlong", label: msg`1分以上`, min: 61, max: null },
]

const PERIOD_DAYS: Record<Exclude<VideoPeriod, "all">, number> = {
  day: 1,
  week: 7,
  month: 30,
  year: 365,
}

/**
 * 動画をつくった AI（投稿のときに選ぶ「使用モデル」）のまとまり。
 * 同じ AI でも利用者が足した名前の揺れ（minimax / MiniMax H3 など）があるので、名前の形でまとめる。
 * ID は決め打ちにせず、モデルの一覧から名前で拾う（あとから足された名前も入る）
 */
export const VIDEO_TOOLS: {
  id: string
  label: string
  /** モデル名がこのまとまりに入るか */
  pattern: RegExp
  /** 検索欄にこの言葉だけを入れたら、この AI の絞り込みにする */
  aliases: string[]
}[] = [
  {
    id: "minimax",
    label: "MiniMax",
    pattern: /minimax|hailuo/i,
    aliases: ["minimax", "ミニマックス", "hailuo", "海螺", "minimaxh3"],
  },
  {
    id: "seedance",
    label: "Seedance",
    pattern: /seedance/i,
    aliases: ["seedance", "シーダンス"],
  },
  {
    id: "kling",
    label: "Kling",
    pattern: /kling/i,
    aliases: ["kling", "klingai", "クリング", "可灵"],
  },
  {
    id: "grok",
    label: "Grok",
    pattern: /^grok/i,
    aliases: ["grok", "グロック"],
  },
  {
    id: "veo",
    label: "Gemini / Veo",
    pattern: /^gemini$|veo/i,
    aliases: ["veo", "veo3", "gemini"],
  },
  { id: "vidu", label: "Vidu", pattern: /vidu/i, aliases: ["vidu"] },
  {
    id: "pixai",
    label: "PixAI",
    pattern: /pixai.*video|tsubaki.*video/i,
    aliases: ["pixai"],
  },
  { id: "sora", label: "Sora", pattern: /sora/i, aliases: ["sora", "ソラ"] },
  { id: "wan", label: "Wan", pattern: /^wan[\s\d.-]|^wan$/i, aliases: ["wan"] },
  { id: "runway", label: "Runway", pattern: /runway/i, aliases: ["runway"] },
  { id: "luma", label: "Luma", pattern: /luma/i, aliases: ["luma", "lumaai"] },
  {
    id: "pika",
    label: "Pika",
    pattern: /pika/i,
    aliases: ["pika", "pikalabs"],
  },
]

export type VideoTool = (typeof VIDEO_TOOLS)[number]

/**
 * モデルの一覧から、AI ごとの「投稿機能のモデル ID」（works.service）を集める。
 * 一致するモデルがない AI は外す（押しても 0 本の絞り込みを出さない）
 */
export const toVideoToolModelIds = (
  models: readonly { name: string; workModelId: string | null }[],
) => {
  const result: Record<string, string[]> = {}
  for (const tool of VIDEO_TOOLS) {
    const ids = models
      .filter((model) => model.workModelId && tool.pattern.test(model.name))
      .map((model) => model.workModelId as string)
    if (ids.length > 0) result[tool.id] = [...new Set(ids)]
  }
  return result
}

const normalizeAlias = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s_\-・.]/g, "")

/**
 * 検索欄に AI の名前だけが入っていたら、その AI（「minimax」→ MiniMax）
 */
export const findVideoToolByQuery = (query: string) => {
  const normalized = normalizeAlias(query)
  if (normalized === "") return null
  return (
    VIDEO_TOOLS.find((tool) =>
      tool.aliases.some((alias) => normalizeAlias(alias) === normalized),
    ) ?? null
  )
}

export const parseVideoSort = (value: string | null): VideoSort =>
  value === "new" || value === "views" || value === "bookmarks"
    ? value
    : "popular"

export const parseVideoPeriod = (value: string | null): VideoPeriod =>
  value === "day" || value === "week" || value === "month" || value === "year"
    ? value
    : "all"

export const parseVideoLength = (value: string | null): VideoLength =>
  value === "short" ||
  value === "medium" ||
  value === "long" ||
  value === "xlong"
    ? value
    : "all"

export const parseVideoTool = (value: string | null) =>
  VIDEO_TOOLS.find((tool) => tool.id === value)?.id ?? null

/** URL の ?page=（0 始まり） */
export const parseVideoPage = (value: string | null) => {
  if (value === null || !/^\d+$/.test(value)) return 0
  const page = Number.parseInt(value, 10)
  return Number.isSafeInteger(page) ? Math.min(page, VIDEO_SEARCH_MAX_PAGE) : 0
}

export const toVideoLastPage = (count: number) => {
  const last = Math.ceil(count / VIDEO_SEARCH_PER_PAGE) - 1
  return Math.min(Math.max(last, 0), VIDEO_SEARCH_MAX_PAGE)
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 期間の始まり（ISO 8601）。秒まで渡すとキャッシュのたびに条件が変わるので、24 時間は 1 時間、それ以外は 1 日単位に丸める
 */
export const toPeriodStartIso = (period: VideoPeriod, now = Date.now()) => {
  if (period === "all") return null
  const unit = period === "day" ? DAY_MS / 24 : DAY_MS
  return new Date(
    Math.floor(now / unit) * unit - PERIOD_DAYS[period] * DAY_MS,
  ).toISOString()
}

export type VideoSearchState = {
  q: string
  tag: string
  tool: string | null
  sort: VideoSort
  period: VideoPeriod
  length: VideoLength
  page: number
}

/**
 * 動画を探すページの URL のクエリ（既定の値は URL に残さない）
 */
export const toVideoSearchQuery = (
  state: Partial<VideoSearchState> & {
    /** AI の名前もキーワードとして探す（自動の絞り込みをしない） */
    exact?: boolean
  },
) => {
  const search = new URLSearchParams()
  if (state.q) search.set("q", state.q)
  if (state.tag) search.set("tag", state.tag)
  if (state.tool) search.set("tool", state.tool)
  if (state.sort && state.sort !== "popular") search.set("sort", state.sort)
  if (state.period && state.period !== "all") search.set("period", state.period)
  if (state.length && state.length !== "all") search.set("length", state.length)
  if (state.page) search.set("page", String(state.page))
  if (state.exact) search.set("exact", "1")
  const text = search.toString()
  return text === "" ? "" : `?${text}`
}

const ORDER_BY: Record<
  VideoSort,
  "LIKES_COUNT" | "DATE_CREATED" | "VIEWS_COUNT" | "BOOKMARKS_COUNT"
> = {
  popular: "LIKES_COUNT",
  new: "DATE_CREATED",
  views: "VIEWS_COUNT",
  bookmarks: "BOOKMARKS_COUNT",
}

/**
 * 動画の一覧の取得条件（サーバーの loader と画面での取り直しで同じものを使う）
 */
export const toVideoWorksWhere = (props: {
  q: string
  tag: string
  modelIds: string[] | null
  sort: VideoSort
  period: VideoPeriod
  /** 省略は「すべての長さ」 */
  length?: VideoLength
  ratings: ("G" | "R15" | "R18" | "R18G")[]
  now?: number
}) => {
  const createdAtAfter = toPeriodStartIso(props.period, props.now)
  const length = VIDEO_LENGTHS.find((item) => item.value === props.length)
  return {
    workType: "VIDEO" as const,
    ratings: props.ratings,
    orderBy: ORDER_BY[props.sort],
    sort: "DESC" as const,
    // 検索と同じく投稿したばかりの動画も出す（isNowCreatedAt がないと 1 日以内の作品を返さない）
    isNowCreatedAt: true,
    ...(props.q === ""
      ? {}
      : { search: props.q, searchInTags: true, searchInDescription: true }),
    ...(props.tag === "" ? {} : { tagNames: [props.tag] }),
    ...(props.modelIds && props.modelIds.length > 0
      ? { modelPostedIds: props.modelIds }
      : {}),
    ...(createdAtAfter ? { createdAtAfter } : {}),
    ...(length?.min ? { videoDurationSecondsMin: length.min } : {}),
    ...(length?.max ? { videoDurationSecondsMax: length.max } : {}),
  }
}

/**
 * 入口のタグの候補からランダムに選ぶ（選んでいるタグは先頭に残す）
 */
export const pickRandomTags = (
  pool: readonly string[],
  count: number,
  options: { selected?: string; random?: () => number } = {},
) => {
  const random = options.random ?? Math.random
  const rest = pool.filter((tag) => tag !== options.selected)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  const picked = rest.slice(0, options.selected ? count - 1 : count)
  return options.selected ? [options.selected, ...picked] : picked
}

/** 自動で付く英語の分かち書きのタグ（hair・long など）や、動画なら当たり前のタグは入口に出さない */
const IGNORED_TAGS = new Set(["動画", "ai動画", "aiイラスト", "ai", "video"])

/**
 * 全年齢の入口に並べないタグの語（部分一致）。全年齢の動画に付いていても、入口に名前だけ並ぶと目立つきわどい語
 */
const ALL_AGES_ENTRY_EXCLUDED_TERMS = [
  "乳",
  "胸",
  "おっぱい",
  "尻",
  "パンツ",
  "パンチラ",
  "下着",
  "ランジェリー",
  "エロ",
  "えっち",
  "エッチ",
  "セクシー",
  "谷間",
  "透け",
  "フェチ",
  "太もも",
  "ふともも",
  "足裏",
  "ビキニ",
  "水着",
  "nsfw",
  "sexy",
]

/** 全年齢の入口に並べてよいタグか */
export const isAllAgesEntryTag = (tag: string) => {
  const normalized = tag.normalize("NFKC").toLowerCase()
  return !ALL_AGES_ENTRY_EXCLUDED_TERMS.some((term) =>
    normalized.includes(term),
  )
}

/**
 * 人気の動画に多いタグ（入口のタグの候補）
 */
export const collectVideoTags = (
  works: readonly { tagNames?: readonly string[] | null }[],
  limit = 16,
) => {
  const counts = new Map<string, { name: string; count: number }>()
  for (const work of works) {
    const seen = new Set<string>()
    for (const raw of work.tagNames ?? []) {
      const name = raw.trim()
      const key = name.toLowerCase()
      if (
        name === "" ||
        seen.has(key) ||
        IGNORED_TAGS.has(key) ||
        // 小文字の英字だけのタグは自動の分かち書きが多い
        /^[a-z0-9\s-]+$/.test(name) ||
        // 「Christmas-6f631206」のような重複よけの番号つき
        /-[0-9a-f]{6,}$/i.test(name)
      ) {
        continue
      }
      seen.add(key)
      const current = counts.get(key)
      if (current) current.count += 1
      else counts.set(key, { name, count: 1 })
    }
  }
  return [...counts.values()]
    .filter((tag) => tag.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
    .map((tag) => tag.name)
}

/** 動画の長さ（秒）を「0:08」「1:02:03」の形にする */
export const formatVideoDuration = (seconds: number | null | undefined) => {
  if (!seconds || seconds <= 0) return null
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, "0")
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`
}

/**
 * プレビューに使える動画ファイルか（Cloudflare Stream の再生ページなどは一覧では流さない）
 */
export const toPreviewVideoUrl = (url: string | null | undefined) => {
  if (!url) return null
  return /^https:\/\/[^?#]+\.(?:mp4|webm|mov)(?:[?#]|$)/i.test(url) ? url : null
}
