export type VideoUploadPassType =
  | "LITE"
  | "STANDARD"
  | "PREMIUM"
  | "TWO_DAYS"
  | null
  | undefined

const isSubscribedVideoUploader = (
  passType: VideoUploadPassType,
) => {
  return passType === "LITE" || passType === "STANDARD" || passType === "PREMIUM"
}

/** 無料 3 分/本・1 日合計 6 分、サブスク 5 分/本・1 日合計 15 分（サーバーの video-upload-limits.ts と同じ） */
export const getVideoUploadLimits = (passType: VideoUploadPassType) => {
  const isSubscribed = isSubscribedVideoUploader(passType)
  const maxDurationSeconds = isSubscribed ? 300 : 180
  const dailyTotalDurationSeconds = isSubscribed ? 900 : 360

  return {
    isSubscribed,
    maxDurationSeconds,
    dailyTotalDurationSeconds,
    /** 表示用（上限はどれも分単位） */
    maxDurationMinutes: maxDurationSeconds / 60,
    dailyTotalDurationMinutes: dailyTotalDurationSeconds / 60,
  }
}

export const FREE_VIDEO_UPLOAD_LIMITS = getVideoUploadLimits(null)

export const SUBSCRIBED_VIDEO_UPLOAD_LIMITS = getVideoUploadLimits("LITE")
/**
 * 「30秒」で書き出した動画でもファイル上は 30.03 秒のように少し長くなることが多いので、上限と長さの数え方に 1 秒の余裕を持たせる
 */
export const VIDEO_DURATION_TOLERANCE_SECONDS = 1

export const isVideoDurationWithinLimit = (
  durationSeconds: number,
  maxDurationSeconds: number,
) => {
  return (
    durationSeconds <= maxDurationSeconds + VIDEO_DURATION_TOLERANCE_SECONDS
  )
}

/**
 * 1日の合計に数える秒数（1 秒未満は切り捨てる。30.03 秒 → 30 秒。1 秒未満の動画は 1 秒）
 */
export const toVideoDurationSeconds = (durationSeconds: number) => {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 0
  }

  return Math.max(1, Math.floor(durationSeconds))
}
