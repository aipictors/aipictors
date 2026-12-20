import {
  getVideoUploadLimits,
  VIDEO_DURATION_TOLERANCE_SECONDS,
  type VideoUploadPassType,
} from "~/utils/video-upload-limit"
import { MAX_VIDEO_FILE_SIZE_BYTES } from "~/utils/file-size"

/**
 * ブラウザから Cloudflare Stream に直接送るための、1 回だけ使えるアップロード先を作る。
 * Worker を通すと 1 回 100MB までしか送れず、長い動画は画質を落とさないと上げられなかった。
 * 直接送れば 200MB まで上げられ、長さの上限は Stream 側でも止まる（maxDurationSeconds）。
 */

/** アップロード先を使える時間 */
export const DIRECT_UPLOAD_EXPIRY_MS = 60 * 60 * 1000

/**
 * 今日アップロードして、まだ投稿していない動画の本数の上限。
 * 投稿された動画は stream-mover が R2 に移して Stream から消すので数に入らない（投稿は 1 日の合計の長さで止まる）。
 * 投稿しないまま上げ続けると Stream の保存分数が増えるので、ここで止める
 */
export const getDailyPendingVideoUploadLimit = (
  passType: VideoUploadPassType,
) => {
  return getVideoUploadLimits(passType).isSubscribed ? 10 : 5
}

export const toStreamCreator = (userId: string) => `user:${userId}`

/** 日本時間の今日の 0 時（UTC の ISO 文字列） */
export const getJstDayStartIso = (now = Date.now()) => {
  const jst = new Date(now + 9 * 3600 * 1000)
  jst.setUTCHours(0, 0, 0, 0)
  return new Date(jst.getTime() - 9 * 3600 * 1000).toISOString()
}

export type StreamVideoSummary = {
  created?: string
  status?: { state?: string }
}

/**
 * まだ Stream に残っている今日の動画の本数（失敗したもの・期限切れで送られなかったものは数えない）
 */
export const countPendingStreamVideos = (
  videos: StreamVideoSummary[],
  now = Date.now(),
) => {
  return videos.filter((video) => {
    const state = video.status?.state
    if (state === "error") return false
    if (state === "pendingupload") {
      const created = Date.parse(video.created ?? "")
      return Number.isFinite(created) && now - created < DIRECT_UPLOAD_EXPIRY_MS
    }
    return true
  }).length
}

export type DirectUploadRequest = {
  sizeBytes: number
  durationSeconds: number
}

/** 送る前に分かる大きさ・長さで止める（長さは Stream でも止まる） */
export const validateDirectUploadRequest = (
  request: DirectUploadRequest,
  passType: VideoUploadPassType,
): string | null => {
  if (!Number.isFinite(request.sizeBytes) || request.sizeBytes <= 0) {
    return "動画のファイルを読み取れませんでした"
  }
  if (request.sizeBytes > MAX_VIDEO_FILE_SIZE_BYTES) {
    return `動画のサイズは${Math.floor(MAX_VIDEO_FILE_SIZE_BYTES / 1024 / 1024)}MB以下にしてください`
  }
  const limits = getVideoUploadLimits(passType)
  if (!Number.isFinite(request.durationSeconds) || request.durationSeconds <= 0) {
    return "動画の長さを読み取れませんでした"
  }
  if (
    request.durationSeconds >
    limits.maxDurationSeconds + VIDEO_DURATION_TOLERANCE_SECONDS
  ) {
    return `動画は${limits.maxDurationMinutes}分以下にしてください`
  }
  return null
}

/** Stream の direct_upload に送る内容 */
export const toDirectUploadBody = (props: {
  userId: string
  passType: VideoUploadPassType
  now?: number
}) => {
  const limits = getVideoUploadLimits(props.passType)
  return {
    // 端末で測った長さと少しずれることがあるので、余裕を 1 秒より少し多めに取る
    maxDurationSeconds: limits.maxDurationSeconds + 2,
    creator: toStreamCreator(props.userId),
    expiry: new Date(
      (props.now ?? Date.now()) + DIRECT_UPLOAD_EXPIRY_MS,
    ).toISOString(),
    meta: { name: `user-${props.userId}.mp4` },
  }
}
