import type { VideoUploadPassType } from "~/utils/video-upload-limit"

/**
 * 高画質の動画投稿。元のファイルをそのまま R2 に置き、作品ページで端末と回線が足りるときだけ元の画質で再生する。
 * 一覧・フィード・足りない端末は、そのファイルから Stream が作る軽い版（最大 1080p）を使う。
 * ブラウザでそのまま再生できる MP4（H.264 の 8bit・音声は AAC かなし）・長辺 2560px・15Mbps まで。本数は 1 日の上限つき
 */

/** 1 日に高画質で上げられる本数（投稿しなかった分も数える） */
export const getHqVideoDailyLimit = (passType: VideoUploadPassType) => {
  return passType === "LITE" ||
    passType === "STANDARD" ||
    passType === "PREMIUM"
    ? 3
    : 1
}

/** 高画質で上げられる大きさ（長辺 2560px まで。2K・1440p。4K は古い端末でカクつくので変換に回す） */
export const HQ_VIDEO_MAX_LONG_SIDE = 2560

export const isHqVideoSizeAllowed = (width: number, height: number) => {
  if (!(width > 0 && height > 0)) return false
  return Math.max(width, height) <= HQ_VIDEO_MAX_LONG_SIDE
}

/** 平均のビットレートの上限（15Mbps。これより重いと回線が遅いときに止まりやすい） */
export const HQ_VIDEO_MAX_BITRATE = 15_000_000

export const toAverageBitrate = (sizeBytes: number, durationSeconds: number) =>
  durationSeconds > 0 ? Math.round((sizeBytes * 8) / durationSeconds) : 0

export const isHqVideoBitrateAllowed = (
  sizeBytes: number,
  durationSeconds: number,
) => {
  const bitrate = toAverageBitrate(sizeBytes, durationSeconds)
  return bitrate > 0 && bitrate <= HQ_VIDEO_MAX_BITRATE
}

const HQ_VIDEO_PREFERENCE_KEY = "post-video-hq"

/** 「高画質で投稿」を選んでいるか（既定はオン。端末に覚える） */
export const readHqVideoPreference = () => {
  try {
    return window.localStorage.getItem(HQ_VIDEO_PREFERENCE_KEY) !== "0"
  } catch {
    return true
  }
}

export const writeHqVideoPreference = (value: boolean) => {
  try {
    window.localStorage.setItem(HQ_VIDEO_PREFERENCE_KEY, value ? "1" : "0")
  } catch {
    // 保存できない端末では毎回オン
  }
}

export type HqVideoInspection =
  | { ok: true }
  | {
      ok: false
      reason: "not-mp4" | "codec" | "high-bit-depth" | "audio" | "unreadable"
    }

type BlobLike = Pick<Blob, "size" | "slice">

const readBytes = async (blob: BlobLike, start: number, end: number) => {
  return new Uint8Array(await blob.slice(start, end).arrayBuffer())
}

const fourcc = (bytes: Uint8Array, offset: number) =>
  String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3],
  )

const indexOfFourcc = (bytes: Uint8Array, name: string, from = 0) => {
  const a = name.charCodeAt(0)
  const b = name.charCodeAt(1)
  const c = name.charCodeAt(2)
  const d = name.charCodeAt(3)
  for (let i = from; i + 3 < bytes.length; i++) {
    if (
      bytes[i] === a &&
      bytes[i + 1] === b &&
      bytes[i + 2] === c &&
      bytes[i + 3] === d
    ) {
      return i
    }
  }
  return -1
}

/** moov の上限（これより大きい moov は読まずに高画質を使わない） */
const MAX_MOOV_BYTES = 64 * 1024 * 1024

/** 先頭から箱をたどって moov の中身を返す */
const readMoov = async (blob: BlobLike): Promise<Uint8Array | null> => {
  let offset = 0
  let isFirst = true
  while (offset + 8 <= blob.size) {
    const header = await readBytes(blob, offset, offset + 16)
    const view = new DataView(header.buffer)
    let size = view.getUint32(0)
    const type = fourcc(header, 4)
    let headerSize = 8
    if (isFirst && type !== "ftyp") return null
    isFirst = false
    if (size === 1) {
      if (header.length < 16) return null
      size = Number(view.getBigUint64(8))
      headerSize = 16
    } else if (size === 0) {
      size = blob.size - offset
    }
    if (size < headerSize) return null
    if (type === "moov") {
      if (size > MAX_MOOV_BYTES) return null
      return readBytes(blob, offset + headerSize, offset + size)
    }
    offset += size
  }
  return null
}

/** avcC の AVCProfileIndication。ブラウザが再生できるのは Baseline(66)・Main(77)・Extended(88)・High(100) */
const PLAYABLE_AVC_PROFILES = new Set([66, 77, 88, 100])

/**
 * ブラウザでそのまま再生できる MP4 か（元のまま配信してよいか）を調べる。
 * 映像は H.264 の 8bit だけ（HEVC・AV1・10bit の H.264 は再生できない環境がある）、音声は AAC かなし
 */
export const inspectHqVideo = async (
  blob: BlobLike,
): Promise<HqVideoInspection> => {
  let moov: Uint8Array | null
  try {
    moov = await readMoov(blob)
  } catch {
    return { ok: false, reason: "unreadable" }
  }
  if (moov === null) return { ok: false, reason: "not-mp4" }

  for (const other of ["hvc1", "hev1", "av01", "vp09", "dvh1", "dvhe"]) {
    if (indexOfFourcc(moov, other) !== -1) {
      return { ok: false, reason: "codec" }
    }
  }
  const avcC = indexOfFourcc(moov, "avcC")
  if (
    indexOfFourcc(moov, "avc1") === -1 &&
    indexOfFourcc(moov, "avc3") === -1
  ) {
    return { ok: false, reason: "codec" }
  }
  if (avcC === -1 || avcC + 6 > moov.length) {
    return { ok: false, reason: "codec" }
  }
  // avcC の中身: configurationVersion(1) の次が AVCProfileIndication
  let next = avcC
  while (next !== -1) {
    const profile = moov[next + 5]
    if (!PLAYABLE_AVC_PROFILES.has(profile)) {
      return { ok: false, reason: "high-bit-depth" }
    }
    next = indexOfFourcc(moov, "avcC", next + 4)
  }

  // 音声の箱があるなら AAC（mp4a）だけ
  if (indexOfFourcc(moov, "soun") !== -1) {
    for (const audio of [
      "ac-3",
      "ec-3",
      "Opus",
      "fLaC",
      "alac",
      "lpcm",
      "sowt",
      "twos",
    ]) {
      if (indexOfFourcc(moov, audio) !== -1) {
        return { ok: false, reason: "audio" }
      }
    }
    if (indexOfFourcc(moov, "mp4a") === -1) {
      return { ok: false, reason: "audio" }
    }
  }
  return { ok: true }
}

/** 作品ページが受け取る高画質の情報（R2 の videos/hq-index/<Stream の uid>.json） */
export type HqVideoInfo = {
  url: string
  width: number
  height: number
  bitrate: number
  /** 軽い版（videos/<uid>.mp4）のビットレート。/api/hq-video がファイルの大きさの比から出す（分からなければ無し） */
  standardBitrate?: number
  /** 元のファイルの moov が mdat より前にあるか（無いと末尾を読むまで再生が始まらず、遅い回線で 20 秒近く待つ） */
  isFastStart?: boolean
}

/**
 * MP4 の先頭の箱を順に見て、moov が mdat より前にあるか（faststart）。
 * 先頭の数 KB だけで決まる。分からなければ undefined
 */
export const isMp4FastStart = (head: Uint8Array): boolean | undefined => {
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
  let offset = 0
  while (offset + 8 <= head.byteLength) {
    const type = String.fromCharCode(...head.subarray(offset + 4, offset + 8))
    if (type === "moov") return true
    if (type === "mdat") return false
    let size = view.getUint32(offset)
    if (size === 1) {
      if (offset + 16 > head.byteLength) return undefined
      size = Number(view.getBigUint64(offset + 8))
    }
    if (size < 8) return undefined
    offset += size
  }
  return undefined
}

/** 軽い版のビットレート。長さは同じなので、元のファイル（ビットレートが分かっている）との大きさの比から出す */
export const toStandardBitrate = (
  hqBitrate: number,
  hqSize: number,
  standardSize: number,
) =>
  hqBitrate > 0 && hqSize > 0 && standardSize > 0
    ? Math.round((hqBitrate * standardSize) / hqSize)
    : undefined

/**
 * 元のファイルの方が軽い版より軽いか。
 * Stream が作る軽い版は 1080p で 4〜7Mbps になることがあり、元のファイル（3.5Mbps など）より重い。
 * そのときは元のファイルを使う方が読み込みが速く、画質も良い（moov が先頭にあるものだけ。末尾だと始まるまで遅い）
 */
export const isHqVideoLighter = (info: HqVideoInfo) =>
  info.isFastStart === true &&
  typeof info.standardBitrate === "number" &&
  info.standardBitrate > 0 &&
  info.bitrate > 0 &&
  info.bitrate <= info.standardBitrate

/** 作品の url（Stream か、R2 に移したあと）から Stream の uid を取る */
export const getVideoUidFromWorkUrl = (url: string | null | undefined) => {
  if (!url) return null
  const match =
    /^https:\/\/files\.aipictors\.com\/videos\/([0-9a-f]{32})\.mp4$/i.exec(
      url.trim(),
    ) ??
    /^https:\/\/(?:iframe\.)?videodelivery\.net\/([0-9a-f]{32})(?:[/?#].*)?$/i.exec(
      url.trim(),
    )
  return match ? match[1].toLowerCase() : null
}

const HQ_VIDEO_STALLED_KEY = "video-hq-stalled"

/** この端末で高画質が止まったことがあるか（このタブの間は軽い版にする） */
export const readHqVideoStalled = () => {
  try {
    return window.sessionStorage.getItem(HQ_VIDEO_STALLED_KEY) === "1"
  } catch {
    return false
  }
}

export const writeHqVideoStalled = () => {
  try {
    window.sessionStorage.setItem(HQ_VIDEO_STALLED_KEY, "1")
  } catch {
    // 保存できなくても切り替えはする
  }
}

type NetworkInformationLike = {
  saveData?: boolean
  effectiveType?: string
  downlink?: number
}

/**
 * 作品ページで高画質を自動で選ぶか。カクつかないように、次をすべて満たすときだけ:
 * - 端末が滑らかに再生できる（Media Capabilities の smooth）
 * - 通信量を減らす設定でない・回線が 4G 相当以上で、測れる速さがビットレートの 1.5 倍以上
 * - このタブで高画質が止まったことがない
 */
export const shouldAutoPlayHqVideo = async (
  info: HqVideoInfo,
  env: { navigator?: Navigator } = typeof window === "undefined" ? {} : window,
) => {
  const nav = env.navigator
  if (!nav) return false
  // 元のファイルの方が軽いときは、回線が細くても（細いほど）そちらが良いので、端末で再生できるかだけ確かめる
  const isLighter = isHqVideoLighter(info)
  if (!isLighter && readHqVideoStalled()) return false

  const connection = (
    nav as Navigator & { connection?: NetworkInformationLike }
  ).connection
  if (!isLighter && connection?.saveData === true) return false
  if (
    !isLighter &&
    connection?.effectiveType !== undefined &&
    connection.effectiveType !== "4g"
  ) {
    return false
  }
  // Chrome の downlink は 10Mbps で頭打ちなので、10 なら足りるとみなす
  if (
    !isLighter &&
    typeof connection?.downlink === "number" &&
    connection.downlink < 10 &&
    connection.downlink * 1_000_000 < info.bitrate * 1.5
  ) {
    return false
  }

  const capabilities = (
    nav as Navigator & {
      mediaCapabilities?: {
        decodingInfo(config: unknown): Promise<{
          supported: boolean
          smooth: boolean
        }>
      }
    }
  ).mediaCapabilities
  if (!capabilities) return false
  try {
    const result = await capabilities.decodingInfo({
      type: "file",
      video: {
        contentType: 'video/mp4; codecs="avc1.640033"',
        width: info.width,
        height: info.height,
        bitrate: info.bitrate,
        // fps は調べていないので、重いほう（60fps）で確かめる
        framerate: 60,
      },
    })
    return result.supported && result.smooth
  } catch {
    return false
  }
}
