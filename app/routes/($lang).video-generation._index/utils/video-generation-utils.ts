/** 動画生成の画面で使う純粋な関数（API の契約は graphql-contract に合わせる） */

export type VideoMode = "I2V" | "T2V"
export type VideoQuality = "NORMAL" | "PRO"
export type VideoAspect = "LANDSCAPE" | "PORTRAIT" | "SQUARE"
export type VideoStatus = "WAIT" | "GENERATING" | "DONE" | "ERROR" | "CANCELED"

export const VIDEO_DURATIONS = [5, 10] as const

/** 履歴を取り直す間隔。実行中の動画があるときだけ回す */
export const VIDEO_POLL_MS = 4000

export const VIDEO_HISTORY_LIMIT = 30

/** 画質ごとの出力サイズ（表示用。実際の値はサーバーが決める） */
export const VIDEO_SIZES: Record<
  VideoQuality,
  Record<VideoAspect, [number, number]>
> = {
  NORMAL: { LANDSCAPE: [704, 400], PORTRAIT: [400, 704], SQUARE: [544, 544] },
  PRO: { LANDSCAPE: [832, 480], PORTRAIT: [480, 832], SQUARE: [640, 640] },
}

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

export const findVideoCost = (
  costs: { quality: VideoQuality; durationSec: number; coins: number }[],
  quality: VideoQuality,
  durationSec: number,
) =>
  costs.find(
    (cost) => cost.quality === quality && cost.durationSec === durationSec,
  )?.coins ?? null

/** 進み具合を 0〜100 の整数にする（分からなければ null） */
export const toVideoProgressPercent = (progress: number | null | undefined) => {
  if (progress === null || progress === undefined) return null
  if (!Number.isFinite(progress)) return null
  return Math.round(Math.min(1, Math.max(0, progress)) * 100)
}

/** 投稿画面（動画）へ生成した動画の URL を渡す */
export const toVideoPostPath = (resultUrl: string) =>
  `/new/image?media=video&videoUrl=${encodeURIComponent(resultUrl)}`

/** サーバーが返す errors.extensions.code を画面の分類にする */
export type VideoErrorKind =
  | "disabled"
  | "plan"
  | "daily"
  | "pending"
  | "coin"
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
