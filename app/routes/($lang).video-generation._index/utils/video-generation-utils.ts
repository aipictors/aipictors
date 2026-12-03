/** 動画生成の画面で使う純粋な関数（API の契約は graphql-contract に合わせる） */

export type VideoMode = "I2V" | "T2V"
export type VideoQuality = "NORMAL" | "PRO"
export type VideoAspect = "LANDSCAPE" | "PORTRAIT" | "SQUARE"
export type VideoStatus = "WAIT" | "GENERATING" | "DONE" | "ERROR" | "CANCELED"

/** config を取れる前の長さの候補 */
export const DEFAULT_VIDEO_DURATIONS = [5, 10, 15]

/** 履歴を取り直す間隔。実行中の動画があるときだけ回す */
export const VIDEO_POLL_MS = 4000

export const VIDEO_HISTORY_LIMIT = 30

/** 「魔法をかける」演出の最短の長さ（ms）。生成の受付が早くても、ここまでは見せる */
export const VIDEO_CAST_MIN_MS = 1900

export const VIDEO_MODE_STORAGE_KEY = "aipictors.videoGeneration.mode"

export const isActiveVideoStatus = (status: VideoStatus) =>
  status === "WAIT" || status === "GENERATING"

export const hasActiveVideoTask = (tasks: { status: VideoStatus }[]) =>
  tasks.some((task) => isActiveVideoStatus(task.status))

/** 画像の縦横から出力の向きを選ぶ */
export const toVideoAspect = (width: number, height: number): VideoAspect => {
  if (width <= 0 || height <= 0) return "LANDSCAPE"
  const ratio = width / height
  if (ratio > 1.15) return "LANDSCAPE"
  if (ratio < 0.87) return "PORTRAIT"
  return "SQUARE"
}

/** 向きごとの縦横比（プレビュー・空の枠の形に使う） */
export const VIDEO_ASPECT_RATIOS: Record<VideoAspect, string> = {
  LANDSCAPE: "16 / 9",
  PORTRAIT: "9 / 16",
  SQUARE: "1 / 1",
}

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
export const toVideoPostPath = (resultUrl: string) =>
  `/new/image?media=video&videoUrl=${encodeURIComponent(resultUrl)}`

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

/** URL の ?mode=t2v / ?imageUrl=... を読む（imageUrl があれば画像から） */
export const parseVideoSearch = (search: string) => {
  const params = new URLSearchParams(search)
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
  return { mode, imageUrl }
}

export const readStoredVideoMode = (): VideoMode | null => {
  try {
    const value = window.localStorage.getItem(VIDEO_MODE_STORAGE_KEY)
    return value === "I2V" || value === "T2V" ? value : null
  } catch {
    return null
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
