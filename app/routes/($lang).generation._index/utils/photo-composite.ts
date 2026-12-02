import { useSyncExternalStore } from "react"

/**
 * 実写の写真にイラストのキャラを合成する（写真の一部だけを描き直す inpaint）。
 * 写真は生成サイズにそろえて送り、キャラを置く範囲（人型のマスク）だけ描く。マスクの外は写真のまま残る。
 * テキスト版と 3D の構図モードの両方から使う。
 */

/** 立ち位置。cx: 足元の横位置、cy: 足元の縦位置、h: 身長（どれも画像に対する 0〜1） */
export type PhotoPlacement = { cx: number; cy: number; h: number }

export const defaultPhotoPlacement: PhotoPlacement = { cx: 0.5, cy: 0.97, h: 0.78 }

/** 写真の描き直しの強さ（0.9 前後でキャラがはっきり描かれ、写真の光に馴染む） */
export const photoCompositeDenoise = 0.92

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
  const fy = placement.cy * height
  const top = fy - ph
  const hr = ph * 0.075
  const bw = (ph * 0.34) / 2
  return {
    polygon: [
      [fx - bw * 0.55, top + hr * 2],
      [fx + bw * 0.55, top + hr * 2],
      [fx + bw, top + ph * 0.5],
      [fx + bw * 0.75, fy],
      [fx - bw * 0.75, fy],
      [fx - bw, top + ph * 0.5],
    ],
    ellipses: [
      // 頭
      [fx, top + hr * 1.1, hr * 1.15, hr * 1.1],
      // 腕のふくらみ
      [fx - bw * 1.15, top + ph * 0.375, bw * 0.45, ph * 0.175],
      [fx + bw * 1.15, top + ph * 0.375, bw * 0.45, ph * 0.175],
    ],
  }
}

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
  const shape = toHumanMaskShape(width, height, placement)
  ctx.beginPath()
  shape.polygon.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fill()
  for (const [x, y, rx, ry] of shape.ellipses) {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas.toDataURL("image/png")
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
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const dw = image.naturalWidth * scale
  const dh = image.naturalHeight * scale
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(image, (width - dw) / 2, (height - dh) / 2, dw, dh)
  return { dataUrl: canvas.toDataURL("image/jpeg", 0.92), sizeType, width, height }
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
}

const initial: PhotoCompositeState = {
  enabled: false,
  photoDataUrl: "",
  placement: defaultPhotoPlacement,
  sizeType: "SD3_1216_832",
  materialId: null,
  presetId: null,
  maskDataUrl: null,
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
