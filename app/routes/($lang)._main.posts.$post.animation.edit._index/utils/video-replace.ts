import {
  getVideoUploadLimits,
  type VideoUploadPassType,
} from "~/utils/video-upload-limit"

export type VideoReplaceQuota = {
  remainingForWork: number
  remainingForMonth: number
  limitPerWork: number
  limitPerMonth: number
}

export type VideoReplaceAvailability =
  /** プランなし（押せない。プランへの案内を出す） */
  | { status: "need-plan" }
  /** 1 作品あたりの上限に達した */
  | { status: "limit-work" }
  /** 今月の上限に達した */
  | { status: "limit-month" }
  | { status: "ok"; remainingForWork: number; remainingForMonth: number }

/**
 * 動画を差し替えられるか（有料プランのみ・1 作品の回数と 1 か月の回数の上限）。
 * 画面で押せないようにするためのもので、同じ条件はサーバーでも止めている。
 * 残り回数が分からないとき（読み込み中）は、プランだけで判断して上限は数えない
 */
export const getVideoReplaceAvailability = (props: {
  passType: VideoUploadPassType
  quota: VideoReplaceQuota | null | undefined
}): VideoReplaceAvailability => {
  if (!getVideoUploadLimits(props.passType).isSubscribed) {
    return { status: "need-plan" }
  }
  const quota = props.quota
  if (!quota) {
    return { status: "ok", remainingForWork: 0, remainingForMonth: 0 }
  }
  if (quota.remainingForWork <= 0) {
    return { status: "limit-work" }
  }
  if (quota.remainingForMonth <= 0) {
    return { status: "limit-month" }
  }
  return {
    status: "ok",
    remainingForWork: quota.remainingForWork,
    remainingForMonth: quota.remainingForMonth,
  }
}

/**
 * 更新で送る動画の項目。差し替えるときは新しい動画、そのままのときは今の動画を送る
 * （動画の長さは差し替えるときだけ送る。送らないと今の長さのまま）
 */
export const toVideoUpdateFields = (props: {
  work: { url?: string | null; streamUid?: string | null }
  uploaded: { url: string; uid: string | null } | null
  durationSeconds: number | null
}) => {
  if (props.uploaded === null) {
    return {
      videoUrl: props.work.url ?? "",
      streamUid: props.work.streamUid ?? null,
    }
  }
  return {
    videoUrl: props.uploaded.url,
    streamUid: props.uploaded.uid,
    ...(props.durationSeconds !== null
      ? { videoDurationSeconds: props.durationSeconds }
      : {}),
  }
}
