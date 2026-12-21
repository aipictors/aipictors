import { MAX_VIDEO_FILE_SIZE_BYTES } from "~/utils/file-size"
import {
  getHqVideoDailyLimit,
  HQ_VIDEO_MAX_BITRATE,
  HQ_VIDEO_MAX_LONG_SIDE,
  type HqVideoInfo,
  isHqVideoBitrateAllowed,
  isHqVideoSizeAllowed,
  toAverageBitrate,
} from "~/utils/video-hq"
import {
  getVideoUploadLimits,
  VIDEO_DURATION_TOLERANCE_SECONDS,
  type VideoUploadPassType,
} from "~/utils/video-upload-limit"

/**
 * 高画質の動画投稿（app/utils/video-hq.ts）の受け口。
 * 元のファイルを R2（files）の videos/hq/<ユーザー>/<日本時間の日付>/<id>.mp4 にマルチパートで置く
 * （Worker の 1 リクエストは 100MB までなので、ブラウザは 32MB ずつ送る）。
 * 送り終えたら Stream にその URL から取り込ませて軽い版を作らせ（/stream/copy）、作品の url はその Stream の URL にする
 * （今までどおり stream-mover が R2 の videos/<uid>.mp4 に移す。一覧・フィードはこちらで再生）。
 * 元のファイルの場所は videos/hq-index/<uid>.json に書き、作品ページが /api/hq-video で読む
 */

export const HQ_VIDEO_PART_SIZE = 32 * 1024 * 1024

export const HQ_VIDEO_PUBLIC_ORIGIN = "https://files.aipictors.com"

/** 日本時間の日付（20261222） */
export const toJstDateKey = (now = Date.now()) => {
  const jst = new Date(now + 9 * 3600 * 1000)
  const y = jst.getUTCFullYear()
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0")
  const d = String(jst.getUTCDate()).padStart(2, "0")
  return `${y}${m}${d}`
}

const toSafeUserId = (userId: string) => userId.replace(/[^0-9A-Za-z_-]/g, "")

/** その人の今日の置き場所（本数はこの下のファイルの数で数える） */
export const toHqVideoDayPrefix = (userId: string, now = Date.now()) =>
  `videos/hq/${toSafeUserId(userId)}/${toJstDateKey(now)}/`

export const toHqVideoKey = (props: {
  userId: string
  id: string
  now?: number
}) => `${toHqVideoDayPrefix(props.userId, props.now)}${props.id}.mp4`

/** その人の置き場所の key か（日付はどの日でもよい） */
export const isOwnHqVideoKey = (key: string, userId: string) => {
  const pattern = new RegExp(
    `^videos/hq/${toSafeUserId(userId)}/\\d{8}/[0-9a-f]{32}\\.mp4$`,
  )
  return pattern.test(key)
}

export const toHqVideoUrl = (key: string) => `${HQ_VIDEO_PUBLIC_ORIGIN}/${key}`

export type HqVideoCreateRequest = {
  sizeBytes: number
  durationSeconds: number
  width: number
  height: number
}

/** 送る前に分かる大きさ・長さ・解像度で止める */
export const validateHqVideoRequest = (
  request: HqVideoCreateRequest,
  passType: VideoUploadPassType,
): string | null => {
  if (!Number.isFinite(request.sizeBytes) || request.sizeBytes <= 0) {
    return "動画のファイルを読み取れませんでした"
  }
  if (request.sizeBytes > MAX_VIDEO_FILE_SIZE_BYTES) {
    return `動画のサイズは${Math.floor(MAX_VIDEO_FILE_SIZE_BYTES / 1024 / 1024)}MB以下にしてください`
  }
  const limits = getVideoUploadLimits(passType)
  if (
    !Number.isFinite(request.durationSeconds) ||
    request.durationSeconds <= 0
  ) {
    return "動画の長さを読み取れませんでした"
  }
  if (
    request.durationSeconds >
    limits.maxDurationSeconds + VIDEO_DURATION_TOLERANCE_SECONDS
  ) {
    return `動画は${limits.maxDurationMinutes}分以下にしてください`
  }
  if (!isHqVideoSizeAllowed(request.width, request.height)) {
    return `高画質で投稿できるのは長辺${HQ_VIDEO_MAX_LONG_SIDE}pxまでの動画です`
  }
  if (!isHqVideoBitrateAllowed(request.sizeBytes, request.durationSeconds)) {
    return `高画質で投稿できるのは平均${HQ_VIDEO_MAX_BITRATE / 1_000_000}Mbpsまでの動画です`
  }
  return null
}

export const getHqVideoLimitMessage = (passType: VideoUploadPassType) =>
  `本日の高画質での動画投稿は${getHqVideoDailyLimit(passType)}本までです（投稿しなかった動画も数えます）`

/** 何番目の部分か（1 から）と大きさが合っているか。最後以外は HQ_VIDEO_PART_SIZE ちょうど */
export const isValidHqVideoPart = (props: {
  partNumber: number
  partBytes: number
  totalBytes: number
}) => {
  const partCount = Math.ceil(props.totalBytes / HQ_VIDEO_PART_SIZE)
  if (
    !Number.isInteger(props.partNumber) ||
    props.partNumber < 1 ||
    props.partNumber > partCount
  ) {
    return false
  }
  const expected =
    props.partNumber < partCount
      ? HQ_VIDEO_PART_SIZE
      : props.totalBytes - HQ_VIDEO_PART_SIZE * (partCount - 1)
  return props.partBytes === expected
}

/** 先頭の部分が MP4（4〜8 バイト目が ftyp）か */
export const startsWithFtyp = (bytes: Uint8Array) =>
  bytes.length >= 8 &&
  bytes[4] === 0x66 &&
  bytes[5] === 0x74 &&
  bytes[6] === 0x79 &&
  bytes[7] === 0x70

export const toHqVideoIndexKey = (uid: string) => `videos/hq-index/${uid}.json`

export const toHqVideoInfo = (props: {
  key: string
  width: number
  height: number
  sizeBytes: number
  durationSeconds: number
}): HqVideoInfo => ({
  url: toHqVideoUrl(props.key),
  width: Math.round(props.width),
  height: Math.round(props.height),
  bitrate: toAverageBitrate(props.sizeBytes, props.durationSeconds),
})

/** Stream に元のファイルの URL から取り込ませるときの内容（direct_upload と同じ creator・長さの上限） */
export const toStreamCopyBody = (props: {
  url: string
  userId: string
  passType: VideoUploadPassType
}) => ({
  url: props.url,
  creator: `user:${props.userId}`,
  maxDurationSeconds:
    getVideoUploadLimits(props.passType).maxDurationSeconds + 2,
  meta: { name: `user-${props.userId}.mp4`, hq: "1" },
})
