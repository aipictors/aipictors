/** 動画生成の画面で使う純粋な関数（API の契約は graphql-contract に合わせる） */

export type VideoMode = "I2V" | "T2V"
export type VideoQuality = "NORMAL" | "PRO"
export type VideoAspect =
  | "LANDSCAPE"
  | "LANDSCAPE_3_2"
  | "LANDSCAPE_4_3"
  | "SQUARE"
  | "PORTRAIT_3_4"
  | "PORTRAIT_2_3"
  | "PORTRAIT"
export type VideoStatus = "WAIT" | "GENERATING" | "DONE" | "ERROR" | "CANCELED"

/** config を取れる前の長さの候補 */
export const DEFAULT_VIDEO_DURATIONS = [5, 10, 15]

/** 履歴を取り直す間隔。実行中の動画があるときだけ回す */
export const VIDEO_POLL_MS = 4000

export const VIDEO_HISTORY_LIMIT = 30

/** 「魔法をかける」演出の最短の長さ（ms）。生成の受付が早くても、ここまでは見せる */
export const VIDEO_CAST_MIN_MS = 1900

export const VIDEO_MODE_STORAGE_KEY = "aipictors.videoGeneration.mode"

export const VIDEO_HISTORY_COLUMNS_STORAGE_KEY =
  "aipictors.videoGeneration.historyColumns"

export const isActiveVideoStatus = (status: VideoStatus) =>
  status === "WAIT" || status === "GENERATING"

export const hasActiveVideoTask = (tasks: { status: VideoStatus }[]) =>
  tasks.some((task) => isActiveVideoStatus(task.status))

/** 選べる縦横（横長 → 縦長の順）。w / h は比 */
export const VIDEO_ASPECT_OPTIONS: {
  value: VideoAspect
  label: string
  w: number
  h: number
}[] = [
  { value: "LANDSCAPE", label: "16:9", w: 16, h: 9 },
  { value: "LANDSCAPE_3_2", label: "3:2", w: 3, h: 2 },
  { value: "LANDSCAPE_4_3", label: "4:3", w: 4, h: 3 },
  { value: "SQUARE", label: "1:1", w: 1, h: 1 },
  { value: "PORTRAIT_3_4", label: "3:4", w: 3, h: 4 },
  { value: "PORTRAIT_2_3", label: "2:3", w: 2, h: 3 },
  { value: "PORTRAIT", label: "9:16", w: 9, h: 16 },
]

/** 画像の縦横から、いちばん近い出力の縦横を選ぶ */
export const toVideoAspect = (width: number, height: number): VideoAspect => {
  if (width <= 0 || height <= 0) return "LANDSCAPE"
  const ratio = Math.log(width / height)
  let best = VIDEO_ASPECT_OPTIONS[0]
  for (const option of VIDEO_ASPECT_OPTIONS) {
    if (
      Math.abs(Math.log(option.w / option.h) - ratio) <
      Math.abs(Math.log(best.w / best.h) - ratio)
    ) {
      best = option
    }
  }
  return best.value
}

/** 縦横ごとの CSS の aspect-ratio（プレビュー・空の枠の形に使う） */
export const VIDEO_ASPECT_RATIOS = Object.fromEntries(
  VIDEO_ASPECT_OPTIONS.map((option) => [
    option.value,
    `${option.w} / ${option.h}`,
  ]),
) as Record<VideoAspect, string>

export const findVideoCost = (
  costs: { quality: VideoQuality; durationSec: number; coins: number }[],
  quality: VideoQuality,
  durationSec: number,
) =>
  costs.find(
    (cost) => cost.quality === quality && cost.durationSec === durationSec,
  )?.coins ?? null

/** その長さ・画質の組み合わせを選べるか（高画質は maxSecPro まで） */
export const isVideoDurationAllowed = (
  config: { maxSecPro: number },
  quality: VideoQuality,
  durationSec: number,
) => quality !== "PRO" || durationSec <= config.maxSecPro

export type VideoPricePlan = {
  /** 毎月の無料枠で作る（0 コイン） */
  isFree: boolean
  /** コインで払うときの値段（値段表にない組み合わせは null） */
  coins: number | null
  /** 無料枠を使えない理由（無料枠が残っていないときは "used-up"、対象の条件を満たすなら null） */
  notFreeReason: "quality" | "duration" | "used-up" | "none" | null
}

/**
 * 今の選択が無料枠・コイン払いのどちらになるか。
 * 無料枠は「標準・freeSlotMaxSec 秒まで」の 1 本分。使う・使わないは useFreeSlot で選べる
 */
export const planVideoPrice = (
  config: {
    costs: { quality: VideoQuality; durationSec: number; coins: number }[]
    freeSlotMaxSec: number
    freePerMonth: number
    freeLeftThisMonth: number
  },
  quality: VideoQuality,
  durationSec: number,
  wantsFree = true,
): VideoPricePlan => {
  const coins = findVideoCost(config.costs, quality, durationSec)
  if (config.freePerMonth <= 0) {
    return { isFree: false, coins, notFreeReason: "none" }
  }
  if (quality !== "NORMAL") {
    return { isFree: false, coins, notFreeReason: "quality" }
  }
  if (durationSec > config.freeSlotMaxSec) {
    return { isFree: false, coins, notFreeReason: "duration" }
  }
  if (config.freeLeftThisMonth <= 0) {
    return { isFree: false, coins, notFreeReason: "used-up" }
  }
  return { isFree: wantsFree, coins, notFreeReason: null }
}

/** 進み具合を 0〜100 の整数にする（分からなければ null） */
export const toVideoProgressPercent = (progress: number | null | undefined) => {
  if (progress === null || progress === undefined) return null
  if (!Number.isFinite(progress)) return null
  return Math.round(Math.min(1, Math.max(0, progress)) * 100)
}

/** 投稿画面（動画）へ生成した動画の URL を渡す */
export const toVideoPostPath = (resultUrl: string, videoGen?: string) =>
  `/new/image?media=video&videoUrl=${encodeURIComponent(resultUrl)}${
    videoGen ? `&videoGen=${encodeURIComponent(videoGen)}` : ""
  }`

/** 生成履歴の画像から動画生成を開く URL */
export const toVideoFromImagePath = (imageUrl: string) =>
  `/video-generation?imageUrl=${encodeURIComponent(imageUrl)}`

/** API が受ける画像は aipictors.com のドメインだけ */
export const isAipictorsImageUrl = (value: string | null | undefined) => {
  if (!value) return false
  try {
    const url = new URL(value)
    return (
      url.protocol === "https:" &&
      (url.hostname === "aipictors.com" ||
        url.hostname.endsWith(".aipictors.com"))
    )
  } catch {
    return false
  }
}

/**
 * URL の ?mode=t2v / ?imageUrl=... を読む（imageUrl があれば画像から）。
 * 作品ページの参照生成からは ?prompt=・?sec=・?quality=normal|pro・?aspect=2:3 も来る
 */
export const parseVideoSearch = (search: string) => {
  const params = new URLSearchParams(search)
  const prompt = params.get("prompt")?.slice(0, 1000) ?? null
  const sec = Number(params.get("sec"))
  const durationSec = Number.isInteger(sec) && sec > 0 ? sec : null
  const rawQuality = params.get("quality")?.toLowerCase()
  const quality: VideoQuality | null =
    rawQuality === "pro" ? "PRO" : rawQuality === "normal" ? "NORMAL" : null
  const aspect =
    VIDEO_ASPECT_OPTIONS.find((option) => option.label === params.get("aspect"))
      ?.value ?? null
  const rawImageUrl = params.get("imageUrl")
  const imageUrl = isAipictorsImageUrl(rawImageUrl) ? rawImageUrl : null
  const rawMode = params.get("mode")?.toLowerCase()
  const mode: VideoMode | null = imageUrl
    ? "I2V"
    : rawMode === "t2v"
      ? "T2V"
      : rawMode === "i2v"
        ? "I2V"
        : null
  return { mode, imageUrl, prompt, durationSec, quality, aspect }
}

export const readStoredVideoMode = (): VideoMode | null => {
  try {
    const value = window.localStorage.getItem(VIDEO_MODE_STORAGE_KEY)
    return value === "I2V" || value === "T2V" ? value : null
  } catch {
    return null
  }
}

/** 履歴の列数（PC・スマホで別に覚える。1〜9） */
export const readStoredVideoHistoryColumns = (
  device: "pc" | "sp",
): number | null => {
  try {
    const value = Number(
      window.localStorage.getItem(
        `${VIDEO_HISTORY_COLUMNS_STORAGE_KEY}.${device}`,
      ),
    )
    return Number.isInteger(value) && value >= 1 && value <= 9 ? value : null
  } catch {
    return null
  }
}

export const writeStoredVideoHistoryColumns = (
  device: "pc" | "sp",
  columns: number,
) => {
  try {
    window.localStorage.setItem(
      `${VIDEO_HISTORY_COLUMNS_STORAGE_KEY}.${device}`,
      String(columns),
    )
  } catch {
    // 保存できない環境では覚えないだけ
  }
}

export const writeStoredVideoMode = (mode: VideoMode) => {
  try {
    window.localStorage.setItem(VIDEO_MODE_STORAGE_KEY, mode)
  } catch {
    // 保存できない環境（プライベートモードなど）では覚えないだけ
  }
}

/** サーバーが返す errors.extensions.code を画面の分類にする */
export type VideoErrorKind =
  | "disabled"
  | "plan"
  | "daily"
  | "pending"
  | "coin"
  | "suspended"
  | "prompt"
  | "image"
  | "unknown"

export const toVideoErrorKind = (code: unknown): VideoErrorKind => {
  switch (code) {
    case "VIDEO_GENERATION_DISABLED":
      return "disabled"
    case "VIDEO_PLAN_NOT_ALLOWED":
      return "plan"
    case "VIDEO_DAILY_LIMIT":
      return "daily"
    case "VIDEO_PENDING_LIMIT":
      return "pending"
    case "VIDEO_COIN_SHORTAGE":
      return "coin"
    case "VIDEO_SUSPENDED":
      return "suspended"
    case "PROMPT_NOT_ALLOWED":
      return "prompt"
    case "INVALID_IMAGE":
      return "image"
    default:
      return "unknown"
  }
}

/** 投稿画面で取得を許す動画の URL（https のみ） */
export const isSafeVideoUrl = (value: string | null) => {
  if (!value) return false
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

/** 停止の期限（unix 秒）がまだ先なら期限を返す */
export const activeSuspendedUntil = (
  suspendedUntil: number | null | undefined,
  nowMs: number,
) =>
  suspendedUntil !== null &&
  suspendedUntil !== undefined &&
  suspendedUntil * 1000 > nowMs
    ? suspendedUntil
    : null

/** 履歴の絞り込み */
export type VideoHistoryFilter = "ALL" | VideoMode

export const filterVideoTasks = <T extends { mode: VideoMode }>(
  tasks: T[],
  filter: VideoHistoryFilter,
) => (filter === "ALL" ? tasks : tasks.filter((task) => task.mode === filter))

/** 履歴の 1 件から、フォームに入れ直す内容（参照して作る）。withImage のときだけ元画像も入れる */
export const toVideoReuse = (
  task: {
    mode: VideoMode
    prompt: string
    durationSec: number
    quality: VideoQuality
    aspect: VideoAspect
    startImageUrl?: string | null
  },
  options: { withImage: boolean },
) => {
  const imageUrl =
    options.withImage &&
    task.mode === "I2V" &&
    isAipictorsImageUrl(task.startImageUrl)
      ? (task.startImageUrl ?? null)
      : null
  return {
    mode: task.mode,
    prompt: task.prompt,
    durationSec: task.durationSec,
    quality: task.quality,
    aspect: task.aspect,
    imageUrl,
  }
}

/** 履歴に出す日時（今日は時刻だけ、今年は月日と時刻） */
export const formatVideoTaskTime = (
  createdAtSec: number,
  nowMs: number,
  locale: string,
) => {
  if (!createdAtSec) return ""
  const date = new Date(createdAtSec * 1000)
  const now = new Date(nowMs)
  const sameDay = date.toDateString() === now.toDateString()
  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleString(locale, {
    ...(sameDay
      ? {}
      : sameYear
        ? { month: "numeric", day: "numeric" }
        : { year: "numeric", month: "numeric", day: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
  })
}

/**
 * 全年齢向けの確認で止まったが、NSFW（18 歳以上）モードなら作れる画像のエラー文の先頭
 * （aipictors-api の VIDEO_NSFW_RETRY_ERROR。文言を変えるときは両方直す）
 */
export const NSFW_RETRY_ERROR_MARK = "R18の画像のため"

export const isNsfwRetryTask = (task: {
  status: string
  error: string | null
}) =>
  task.status === "ERROR" &&
  (task.error ?? "").startsWith(NSFW_RETRY_ERROR_MARK)

/**
 * 水着など、Studio の全年齢向けなら作れる画像が、この設定では断られたときのエラー文の先頭
 * （aipictors-api の VIDEO_ALLAGES_RETRY_ERROR。文言を変えるときは両方直す）
 */
export const ALLAGES_RETRY_ERROR_MARK = "際どい画像のため"

export const isAllAgesRetryTask = (task: {
  status: string
  error: string | null
}) =>
  task.status === "ERROR" &&
  (task.error ?? "").startsWith(ALLAGES_RETRY_ERROR_MARK)

/** テイスト（絵柄・質感）。none = 指定しない */
export type VideoTaste = "none" | "anime" | "semireal" | "real"

const TASTE_TEXT: Record<Exclude<VideoTaste, "none">, string> = {
  anime: "アニメ調（2Dアニメのような絵柄）",
  semireal: "セミリアル調（アニメとリアルの中間の質感）",
  real: "実写のようなリアルな質感",
}

/** テイストをプロンプトの終わりに足す（指定しないときはそのまま）。履歴の内容は足した形のまま残る */
export const applyVideoTaste = (prompt: string, taste: VideoTaste) => {
  const text = prompt.trim()
  if (taste === "none") return text
  return text === "" ? TASTE_TEXT[taste] : `${text}。${TASTE_TEXT[taste]}`
}

/** applyVideoTaste で足した形から、プロンプトとテイストに戻す（履歴の内容を入れ直すとき、二重に足さないため） */
export const splitVideoTaste = (
  prompt: string,
): { prompt: string; taste: VideoTaste } => {
  for (const taste of Object.keys(TASTE_TEXT) as Exclude<
    VideoTaste,
    "none"
  >[]) {
    const text = TASTE_TEXT[taste]
    if (prompt === text) return { prompt: "", taste }
    if (prompt.endsWith(`。${text}`)) {
      return { prompt: prompt.slice(0, -(text.length + 1)), taste }
    }
  }
  return { prompt, taste: "none" }
}
