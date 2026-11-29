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

export const getVideoUploadLimits = (passType: VideoUploadPassType) => {
  const isSubscribed = isSubscribedVideoUploader(passType)

  return {
    isSubscribed,
    maxDurationSeconds: isSubscribed ? 60 : 30,
    dailyTotalDurationSeconds: isSubscribed ? 180 : 60,
  }
}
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
