import { useSyncExternalStore } from "react"

/**
 * 実写の写真にイラストのキャラを合成する（写真の一部だけを描き直す inpaint）。
 * 写真は生成サイズにそろえて送り、キャラを置く範囲（人型のマスク）だけ描く。マスクの外は写真のまま残る。
 * テキスト版と 3D の構図モードの両方から使う。
 */

/** 立ち位置。cx: 足元の横位置、cy: 足元の縦位置、h: 身長（どれも画像に対する 0〜1） */
export type PhotoPlacement = { cx: number; cy: number; h: number }

export const defaultPhotoPlacement: PhotoPlacement = {
  cx: 0.5,
  cy: 0.97,
  h: 0.78,
}

/** 生成ワーカーへ渡す inpaint の細かい指定（無ければ今の固定値: ぼかし 4・余白 0・範囲だけ描く） */
export type PhotoInpaintOptions = {
  maskBlur?: number
  padding?: number
}

/** 写真の描き直しの強さ（0.9 前後でキャラがはっきり描かれ、写真の光に馴染む） */
export const photoCompositeDenoise = 0.85

/** 塗りの初期値（"1" = もとの画像） */
export const photoCompositeFill = "1"

export const photoCompositeSizeTypes = [
  "SD3_1216_832",
  "SD3_832_1216",
  "SD3_1024_1024",
] as const

export type PhotoCompositeSizeType = (typeof photoCompositeSizeTypes)[number]

export const photoCompositeSizeOf = (sizeType: PhotoCompositeSizeType) => {
  if (sizeType === "SD3_1216_832") return { width: 1216, height: 832 }
  if (sizeType === "SD3_832_1216") return { width: 832, height: 1216 }
  return { width: 1024, height: 1024 }
}

/** 写真の縦横比に近い生成サイズ */
export const findPhotoCompositeSizeType = (
  width: number,
  height: number,
): PhotoCompositeSizeType => {
  const ratio = width / height
  if (ratio >= 1.2) return "SD3_1216_832"
  if (ratio <= 0.83) return "SD3_832_1216"
  return "SD3_1024_1024"
}

export const clampPlacement = (value: PhotoPlacement): PhotoPlacement => ({
  cx: Math.min(0.95, Math.max(0.05, value.cx)),
  cy: Math.min(1, Math.max(0.3, value.cy)),
  h: Math.min(0.95, Math.max(0.12, value.h)),
})

export type PhotoMaskShape = {
  /** 多角形（頂点は画像に対する 0〜1 ではなくピクセル） */
  polygon: [number, number][]
  /** 楕円: [中心x, 中心y, 半径x, 半径y] */
  ellipses: [number, number, number, number][]
}

/** 人型の範囲（頭・胴・スカートの広がり・腕のふくらみ）。ピクセル座標 */
export const toHumanMaskShape = (
  width: number,
  height: number,
  placement: PhotoPlacement,
): PhotoMaskShape => {
  const ph = placement.h * height
  const fx = placement.cx * width
  const top = placement.cy * height - ph
  const hr = ph * 0.064
  // 身長 ph に対する比率（7 頭身・肩幅 0.23・脚 0.17）。太い枠だとキャラがずんぐり描かれる
  const p = (dx: number, dy: number): [number, number] => [
    fx + dx * ph,
    top + dy * ph,
  ]
  return {
    polygon: [
      p(-0.04, 0.12),
      p(0.04, 0.12),
      p(0.115, 0.17),
      p(0.095, 0.4),
      p(0.14, 0.55),
      p(0.145, 0.62),
      p(0.09, 0.64),
      p(0.085, 1),
      p(-0.085, 1),
      p(-0.09, 0.64),
      p(-0.145, 0.62),
      p(-0.14, 0.55),
      p(-0.095, 0.4),
      p(-0.115, 0.17),
    ],
    ellipses: [
      // 頭
      [fx, top + hr * 1.1, hr * 1.15, hr * 1.1],
      // 腕
      [fx - 0.15 * ph, top + 0.33 * ph, 0.04 * ph, 0.15 * ph],
      [fx + 0.15 * ph, top + 0.33 * ph, 0.04 * ph, 0.15 * ph],
    ],
  }
}

/** 人型を外へ広げる幅・上へ広げる幅（頭の上に余裕）・縁をぼかす幅（px。生成サイズは最大 1216px） */
const MASK_GROW = 16
const MASK_TOP_EXTRA = 28
const MASK_FEATHER = 10

/** マスク画像（白 = 描く範囲、黒 = 写真のまま）を PNG の data URL で返す */
export const renderPhotoCompositeMask = (
  width: number,
  height: number,
  placement: PhotoPlacement,
): string => {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas unavailable")
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = "#fff"
  ctx.strokeStyle = "#fff"
  // 輪郭の線で太らせて、人型より少し大きく塗る
  ctx.lineWidth = MASK_GROW * 2
  ctx.lineJoin = "round"
  const shape = toHumanMaskShape(width, height, placement)
  for (const dy of [0, -MASK_TOP_EXTRA]) {
    ctx.beginPath()
    shape.polygon.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y + dy)
      else ctx.lineTo(x, y + dy)
    })
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    for (const [x, y, rx, ry] of shape.ellipses) {
      ctx.beginPath()
      ctx.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }
  // 縁をぼかす（ぼかせないブラウザは、そのまま）
  if (!("filter" in ctx)) return canvas.toDataURL("image/png")
  const blurred = document.createElement("canvas")
  blurred.width = width
  blurred.height = height
  const blurCtx = blurred.getContext("2d")
  if (!blurCtx) return canvas.toDataURL("image/png")
  blurCtx.filter = `blur(${MASK_FEATHER}px)`
  blurCtx.drawImage(canvas, 0, 0)
  return blurred.toDataURL("image/png")
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("image load failed"))
    image.src = src
  })

/**
 * 写真（URL か data URL）を生成サイズにそろえる（はみ出しは中央で切る）。
 * 長辺は 1216px 以下に縮めるので、スマホの大きな写真もそのまま送れる
 */
export const fitPhotoToGenerationSize = async (src: string) => {
  const image = await loadImage(src)
  const sizeType = findPhotoCompositeSizeType(
    image.naturalWidth,
    image.naturalHeight,
  )
  const { width, height } = photoCompositeSizeOf(sizeType)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas unavailable")
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  )
  const dw = image.naturalWidth * scale
  const dh = image.naturalHeight * scale
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, (width - dw) / 2, (height - dh) / 2, dw, dh)
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    sizeType,
    width,
    height,
  }
}

/** 合成の状態。写真は設定の「画像から生成」と同じ場所（i2iImageBase64）に入れ、ここは位置などを持つ */
export type PhotoCompositeState = {
  enabled: boolean
  /** 設定の i2iImageBase64 と同じ値のとき、合成として扱う */
  photoDataUrl: string
  placement: PhotoPlacement
  sizeType: PhotoCompositeSizeType
  materialId: string | null
  presetId: string | null
  /** 3D の人物の輪郭など、人型の代わりに使うマスク（PNG の data URL）。無ければ null */
  maskDataUrl: string | null
  /** 塗りの種類（"1" = もとの画像、"2" = ノイズ） */
  fill: string
  /** 素材ごとの細かい指定。自分の写真は null（既定値） */
  options: PhotoInpaintOptions | null
  /** ダイアログが最後にプロンプトへ書いた文（そのあとに足された LoRA のタグ・トリガーワードを残すため） */
  composedPrompt: string
}

const initial: PhotoCompositeState = {
  enabled: false,
  photoDataUrl: "",
  placement: defaultPhotoPlacement,
  sizeType: "SD3_1216_832",
  materialId: null,
  presetId: null,
  maskDataUrl: null,
  fill: photoCompositeFill,
  options: null,
  composedPrompt: "",
}

let state = initial
const listeners = new Set<() => void>()

export const getPhotoComposite = () => state

export const setPhotoComposite = (patch: Partial<PhotoCompositeState>) => {
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}

export const clearPhotoComposite = () => setPhotoComposite({ ...initial })

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const usePhotoComposite = () =>
  useSyncExternalStore(subscribe, getPhotoComposite, () => initial)

/** 今の設定が写真への合成か（写真が外されたり差し替えられたら合成ではない） */
export const isPhotoCompositeActive = (
  composite: PhotoCompositeState,
  i2iImageBase64: string,
) =>
  composite.enabled &&
  composite.photoDataUrl !== "" &&
  composite.photoDataUrl === i2iImageBase64

/**
 * 白黒（0 / 255）のマスクを radius ピクセルぶん広げる（縦横それぞれの最大値）。
 * 3D の人物の輪郭より少し大きく描き直して、縁に元の写真が残らないようにする
 */
export const dilateMask = (
  source: Uint8Array,
  width: number,
  height: number,
  radius: number,
) => {
  if (radius <= 0) return source
  const horizontal = new Uint8Array(source.length)
  for (let y = 0; y < height; y++) {
    const row = y * width
    let last = -Infinity
    // 右に向かって、直近の白い点からの距離を見る
    const nearest = new Float64Array(width)
    for (let x = 0; x < width; x++) {
      if (source[row + x] > 127) last = x
      nearest[x] = last
    }
    let next = Infinity
    for (let x = width - 1; x >= 0; x--) {
      if (source[row + x] > 127) next = x
      const near = Math.min(x - nearest[x], next - x)
      horizontal[row + x] = near <= radius ? 255 : 0
    }
  }
  const result = new Uint8Array(source.length)
  for (let x = 0; x < width; x++) {
    const nearest = new Float64Array(height)
    let last = -Infinity
    for (let y = 0; y < height; y++) {
      if (horizontal[y * width + x] > 127) last = y
      nearest[y] = last
    }
    let next = Infinity
    for (let y = height - 1; y >= 0; y--) {
      if (horizontal[y * width + x] > 127) next = y
      const near = Math.min(y - nearest[y], next - y)
      result[y * width + x] = near <= radius ? 255 : 0
    }
  }
  return result
}

/**
 * 3D の人物だけの絵（地は透明の PNG）から、描き直す範囲のマスク（PNG の data URL）を作る。
 * 輪郭を少し広げて、縁をぼかす
 */
export const renderSilhouetteMask = async (
  modelDataUrl: string,
  width: number,
  height: number,
) => {
  const image = await loadImage(modelDataUrl)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) throw new Error("canvas unavailable")
  ctx.drawImage(image, 0, 0, width, height)
  const pixels = ctx.getImageData(0, 0, width, height).data
  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = pixels[i * 4 + 3] > 24 ? 255 : 0
  }
  const grown = dilateMask(
    alpha,
    width,
    height,
    Math.round(Math.max(width, height) / 90),
  )
  const out = ctx.createImageData(width, height)
  for (let i = 0; i < grown.length; i++) {
    out.data[i * 4] = grown[i]
    out.data[i * 4 + 1] = grown[i]
    out.data[i * 4 + 2] = grown[i]
    out.data[i * 4 + 3] = 255
  }
  ctx.putImageData(out, 0, 0)
  // 縁をぼかす（ぼかせないブラウザは、そのまま）
  if (!("filter" in ctx)) return canvas.toDataURL("image/png")
  const blurred = document.createElement("canvas")
  blurred.width = width
  blurred.height = height
  const blurCtx = blurred.getContext("2d")
  if (!blurCtx) return canvas.toDataURL("image/png")
  blurCtx.filter = `blur(${Math.round(Math.max(width, height) / 100)}px)`
  blurCtx.drawImage(canvas, 0, 0)
  return blurred.toDataURL("image/png")
}

/** 写真（URL か data URL）を、3D の枠の大きさにそろえる（はみ出しは中央で切る） */
export const coverPhotoToSize = async (
  src: string,
  width: number,
  height: number,
) => {
  const image = await loadImage(src)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas unavailable")
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  )
  const dw = image.naturalWidth * scale
  const dh = image.naturalHeight * scale
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, (width - dw) / 2, (height - dh) / 2, dw, dh)
  return canvas.toDataURL("image/jpeg", 0.92)
}
