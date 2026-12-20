import {
  isAipictorsImageUrl,
  VIDEO_ASPECT_OPTIONS,
  type VideoAspect,
  type VideoMode,
  type VideoQuality,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

/**
 * 動画の生成情報（生成履歴 → 投稿画面 → 作品ページ → 参照生成で受け渡す）。
 * 作品にはプロンプトを prompt に、それ以外を otherGenerationParams の決まった書式の文字列で残す
 */
export type VideoGenerationInfo = {
  mode: VideoMode
  prompt: string
  durationSec: number
  aspect: VideoAspect
  quality: VideoQuality
  /** 画像から作ったときの元の画像（参照画像） */
  referenceImageUrl: string | null
}

const MODES: VideoMode[] = ["I2V", "T2V"]
const QUALITIES: VideoQuality[] = ["NORMAL", "PRO"]
const MAX_PROMPT = 1000

const isAspect = (value: unknown): value is VideoAspect =>
  VIDEO_ASPECT_OPTIONS.some((option) => option.value === value)

/** 外から来た値（URL・作品の文字列）を確かめて形をそろえる。おかしければ null */
export const toVideoGenerationInfo = (
  value: unknown,
): VideoGenerationInfo | null => {
  if (typeof value !== "object" || value === null) return null
  const v = value as Record<string, unknown>
  if (!MODES.includes(v.mode as VideoMode)) return null
  if (!QUALITIES.includes(v.quality as VideoQuality)) return null
  if (!isAspect(v.aspect)) return null
  const durationSec = Number(v.durationSec)
  if (!Number.isInteger(durationSec) || durationSec < 1 || durationSec > 60) {
    return null
  }
  const prompt =
    typeof v.prompt === "string" ? v.prompt.slice(0, MAX_PROMPT) : ""
  const referenceImageUrl =
    typeof v.referenceImageUrl === "string" &&
    isAipictorsImageUrl(v.referenceImageUrl)
      ? v.referenceImageUrl
      : null
  return {
    mode: v.mode as VideoMode,
    prompt,
    durationSec,
    aspect: v.aspect,
    quality: v.quality as VideoQuality,
    referenceImageUrl,
  }
}

/** 投稿画面の URL の ?videoGen= に入れる */
export const encodeVideoGenerationInfo = (info: VideoGenerationInfo) =>
  JSON.stringify(info)

export const decodeVideoGenerationInfo = (value: string | null) => {
  if (!value) return null
  try {
    return toVideoGenerationInfo(JSON.parse(value))
  } catch {
    return null
  }
}

const aspectLabel = (aspect: VideoAspect) =>
  VIDEO_ASPECT_OPTIONS.find((option) => option.value === aspect)?.label ??
  aspect

const QUALITY_LABEL: Record<VideoQuality, string> = {
  NORMAL: "標準",
  PRO: "高画質",
}

const MODE_LABEL: Record<VideoMode, string> = {
  I2V: "画像から",
  T2V: "文章から",
}

const HEAD = "Aipictors 動画生成"
const REFERENCE = "参照画像: "

/**
 * 作品の otherGenerationParams に入れる文字列。人が読める形のまま、作品ページで読み戻せる書式にする
 * 例: 「Aipictors 動画生成（画像から・5秒・2:3・標準）\n参照画像: https://…」
 */
export const formatVideoGenerationParams = (info: VideoGenerationInfo) => {
  const head = `${HEAD}（${MODE_LABEL[info.mode]}・${info.durationSec}秒・${aspectLabel(info.aspect)}・${QUALITY_LABEL[info.quality]}）`
  return info.referenceImageUrl
    ? `${head}\n${REFERENCE}${info.referenceImageUrl}`
    : head
}

/** 作品の prompt・otherGenerationParams から生成情報を読み戻す（動画生成で作った作品でなければ null） */
export const parseVideoGenerationParams = (
  otherGenerationParams: string | null | undefined,
  prompt: string | null | undefined,
): VideoGenerationInfo | null => {
  if (!otherGenerationParams) return null
  const head = otherGenerationParams.match(
    /Aipictors 動画生成（(画像から|文章から)・(\d+)秒・([0-9:]+)・(標準|高画質)）/,
  )
  if (!head) return null
  const reference = otherGenerationParams.match(/参照画像: (https:\/\/\S+)/)
  return toVideoGenerationInfo({
    mode: head[1] === "画像から" ? "I2V" : "T2V",
    durationSec: Number(head[2]),
    aspect: VIDEO_ASPECT_OPTIONS.find((option) => option.label === head[3])
      ?.value,
    quality: head[4] === "高画質" ? "PRO" : "NORMAL",
    prompt: prompt ?? "",
    referenceImageUrl: reference?.[1] ?? null,
  })
}

/** 参照生成: 動画生成を同じ画像・プロンプト・設定で開く URL */
export const toVideoReferencePath = (info: VideoGenerationInfo) => {
  const params = new URLSearchParams()
  if (info.mode === "I2V" && info.referenceImageUrl) {
    params.set("imageUrl", info.referenceImageUrl)
  } else {
    params.set("mode", info.mode === "I2V" ? "i2v" : "t2v")
  }
  if (info.prompt) params.set("prompt", info.prompt)
  params.set("sec", String(info.durationSec))
  params.set("quality", info.quality.toLowerCase())
  if (info.mode === "T2V") params.set("aspect", aspectLabel(info.aspect))
  return `/video-generation?${params.toString()}`
}
