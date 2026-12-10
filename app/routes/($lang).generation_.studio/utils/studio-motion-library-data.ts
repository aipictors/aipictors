import type { Pose } from "~/routes/($lang).generation._index/utils/scene-3d"
import { studioMotionLibraryManifestUrl } from "~/routes/($lang).generation_.studio/utils/studio-motion-library-manifest-url"
import {
  decodeStudioPose,
  encodeStudioPose,
  normalizeStudioPoseText,
  type StudioPoseSource,
  studioPoseFlags,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"

/**
 * 3Dスタジオのモーション集（モーションキャプチャの動き）の読み込み・復号・検索。
 *
 * ポーズ集と同じく R2（assets.aipictors.com/generation/studio/motions/v1/）に置き、git にもバンドルにも入れない。
 * - manifest（カテゴリ・クリップの名前とコマ数・出典）: モーションのタブを開いたときに 1 回
 * - クリップ（1 コマ 36 バイト）: そのクリップを選んだときだけ。メモリに数本だけ持つ
 */

export type StudioMotionCategory = {
  id: string
  ja: string
  en: string
  count: number
}

export type StudioMotionClipEntry = {
  /** 「<カテゴリ>/<番号>」 */
  id: string
  cat: string
  ja: string
  en: string
  /** 見分けられる名前（動作・説明の言葉・長さ。同じなら番号）。古い manifest には無い */
  label?: string
  labelEn?: string
  /** 元の動きの説明（CMU の英語の説明。無いこともある） */
  desc?: string
  tags: string[]
  frames: number
  /** manifest の URL からの相対 */
  file: string
  bytes: number
  source: string
}

export type StudioMotionManifest = {
  version: number
  fps: number
  sources: StudioPoseSource[]
  categories: StudioMotionCategory[]
  clips: StudioMotionClipEntry[]
}

/** 復号したクリップ（コマは使うときに 1 つずつ復号する） */
export type StudioMotionClip = {
  id: string
  fps: number
  frameCount: number
  buffer: ArrayBuffer
}

/** 1 コマ（ポーズ集の 1 件と同じ形の数値） */
export type StudioMotionFrame = {
  pose: Pose
  /** 床から浮かせる高さ（m） */
  liftY: number
  isSeated: boolean
  isLying: boolean
  isFloor: boolean
  isFist: boolean
}

export const studioMotionFrameBytes = 36
const headerBytes = 8
const magic = "SMC1"

/** クリップ（"SMC1"・コマ数 u16・fps u8・0 u8、続いて 1 コマ 36 バイト）を読む */
export const decodeStudioMotionClip = (
  buffer: ArrayBuffer,
  id: string,
): StudioMotionClip => {
  const view = new DataView(buffer)
  for (let i = 0; i < 4; i++) {
    if (view.getUint8(i) !== magic.charCodeAt(i)) {
      throw new Error("motion library: bad file")
    }
  }
  const frameCount = view.getUint16(4, true)
  if (buffer.byteLength < headerBytes + frameCount * studioMotionFrameBytes) {
    throw new Error("motion library: short file")
  }
  return { id, fps: view.getUint8(6) || 15, frameCount, buffer }
}

/** クリップの 1 コマ（範囲の外は端のコマ） */
export const decodeStudioMotionFrame = (
  clip: StudioMotionClip,
  index: number,
): StudioMotionFrame => {
  const frame = clampStudioMotionFrame(index, clip.frameCount)
  const base = headerBytes + frame * studioMotionFrameBytes
  const view = new DataView(clip.buffer)
  const flags = view.getUint8(base + 34)
  return {
    pose: decodeStudioPose(new Int8Array(clip.buffer), base),
    liftY: view.getUint8(base + 33) / 100,
    isSeated: (flags & studioPoseFlags.seated) !== 0,
    isLying: (flags & studioPoseFlags.lying) !== 0,
    isFloor: (flags & studioPoseFlags.floor) !== 0,
    isFist: (flags & studioPoseFlags.fist) !== 0,
  }
}

/** コマ → クリップのバイト列（テストとデータを作る道具の確認用） */
export const encodeStudioMotionClip = (
  frames: StudioMotionFrame[],
  fps = 15,
): ArrayBuffer => {
  const buffer = new ArrayBuffer(
    headerBytes + frames.length * studioMotionFrameBytes,
  )
  const view = new DataView(buffer)
  const bytes = new Int8Array(buffer)
  for (let i = 0; i < 4; i++) view.setUint8(i, magic.charCodeAt(i))
  view.setUint16(4, frames.length, true)
  view.setUint8(6, fps)
  frames.forEach((frame, index) => {
    const base = headerBytes + index * studioMotionFrameBytes
    bytes.set(encodeStudioPose(frame.pose), base)
    view.setUint8(
      base + 33,
      Math.max(0, Math.min(255, Math.round(frame.liftY * 100))),
    )
    view.setUint8(
      base + 34,
      (frame.isSeated ? studioPoseFlags.seated : 0) |
        (frame.isLying ? studioPoseFlags.lying : 0) |
        (frame.isFloor ? studioPoseFlags.floor : 0) |
        (frame.isFist ? studioPoseFlags.fist : 0),
    )
  })
  return buffer
}

// ---------------------------------------------------------------- コマ選択

export const clampStudioMotionFrame = (index: number, frameCount: number) =>
  Math.max(0, Math.min(Math.max(0, frameCount - 1), Math.round(index)))

/** コマ送り（端で止まる） */
export const stepStudioMotionFrame = (
  index: number,
  delta: number,
  frameCount: number,
) => clampStudioMotionFrame(index + delta, frameCount)

/** 再生を始めてからの時間 → コマ（最後まで行ったら最初に戻る） */
export const findStudioMotionFrameAt = (props: {
  startFrame: number
  elapsedMs: number
  fps: number
  frameCount: number
}) => {
  if (props.frameCount <= 0) return 0
  const advanced = Math.floor((props.elapsedMs / 1000) * props.fps)
  return (props.startFrame + advanced) % props.frameCount
}

// ---------------------------------------------------------------- 検索

/**
 * 同じ名前のクリップが多い（立つ 78 本など）ので、見分けられる名前（動作・説明の言葉・長さ）を出す。
 * 古い manifest（名前が無い）はカテゴリ内の番号を付ける
 */
export const formatStudioMotionName = (
  clip: Pick<StudioMotionClipEntry, "ja" | "en" | "label" | "labelEn"> & {
    id?: string
  },
  locale: string,
) => {
  const label = locale === "ja" ? clip.label : clip.labelEn
  if (label !== undefined && label !== "") return label
  const name = locale === "ja" ? clip.ja : clip.en
  const index = Number(clip.id?.split("/")[1])
  return Number.isInteger(index) ? `${name} #${index + 1}` : name
}

/**
 * カテゴリ（null ですべて）と言葉でクリップを絞る（この端末で。空白で区切った言葉をすべて含むもの）。
 * 言葉は日本語名・英語名・タグ・カテゴリ名のどれかに入っていればよい
 */
export const filterStudioMotionClips = (
  manifest: StudioMotionManifest,
  props: { categoryId: string | null; query: string },
): StudioMotionClipEntry[] => {
  const words = normalizeStudioPoseText(props.query)
    .split(/\s+/)
    .filter(Boolean)
  const categories = new Map(
    manifest.categories.map((category) => [
      category.id,
      `${category.id} ${category.ja} ${category.en}`,
    ]),
  )
  return manifest.clips.filter((clip) => {
    if (props.categoryId !== null && clip.cat !== props.categoryId) {
      return false
    }
    if (words.length === 0) return true
    const hay = normalizeStudioPoseText(
      `${clip.ja} ${clip.en} ${clip.label ?? ""} ${clip.labelEn ?? ""} ${clip.tags.join(" ").replace(/_/g, " ")} ${categories.get(clip.cat) ?? ""}`,
    )
    return words.every((word) => hay.includes(word))
  })
}

// ---------------------------------------------------------------- 読み込み

const baseUrl = studioMotionLibraryManifestUrl.slice(
  0,
  studioMotionLibraryManifestUrl.lastIndexOf("/") + 1,
)

let manifestPromise: Promise<StudioMotionManifest> | null = null

export const loadStudioMotionManifest = () => {
  if (manifestPromise === null) {
    manifestPromise = fetch(studioMotionLibraryManifestUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`motion library: ${response.status}`)
        return response.json() as Promise<StudioMotionManifest>
      })
      .catch((error) => {
        manifestPromise = null
        throw error
      })
  }
  return manifestPromise
}

/** 読んだクリップ（新しく使った順に数本だけ） */
const clipCache = new Map<string, StudioMotionClip>()
export const studioMotionClipCacheMax = 4

const rememberClip = (clip: StudioMotionClip) => {
  clipCache.delete(clip.id)
  clipCache.set(clip.id, clip)
  while (clipCache.size > studioMotionClipCacheMax) {
    const oldest = clipCache.keys().next().value
    if (oldest === undefined) break
    clipCache.delete(oldest)
  }
}

/** キャッシュにあるクリップ（使った順を新しくする） */
export const findCachedStudioMotionClip = (id: string) => {
  const clip = clipCache.get(id)
  if (clip) rememberClip(clip)
  return clip ?? null
}

/** テスト用 */
export const rememberStudioMotionClip = rememberClip
export const listCachedStudioMotionClipIds = () => [...clipCache.keys()]

/** クリップを 1 本だけ読む（signal で中断できる） */
export const loadStudioMotionClip = async (
  entry: Pick<StudioMotionClipEntry, "id" | "file">,
  signal?: AbortSignal,
) => {
  const cached = findCachedStudioMotionClip(entry.id)
  if (cached) return cached
  const response = await fetch(`${baseUrl}${entry.file}`, { signal })
  if (!response.ok) throw new Error(`motion library: ${response.status}`)
  const clip = decodeStudioMotionClip(await response.arrayBuffer(), entry.id)
  rememberClip(clip)
  return clip
}
