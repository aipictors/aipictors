import {
  drawDrawingImages,
  drawStrokes,
  preloadDrawingImages,
} from "~/routes/($lang).generation_.studio/utils/studio-drawing"
import type {
  StudioDrawingLayer,
  StudioLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 「描く」レイヤー（手描きの線・挿入した写真）を生成にどう使うか
 * - img2img: 見本（3D + 描画）を元画像にして画像から生成（ライト以上。骨格・奥行きの ControlNet はそのまま）
 * - lineart: 描画を線の画像にして ControlNet の scribble を 1 本使う（無料。奥行きの代わりに入れる）
 * - none: 描画が無い、またはこのモデルでは反映できない
 */
export type StudioDrawMode = "img2img" | "lineart" | "none"

export type StudioDrawStrength = "weak" | "normal" | "strong"

/**
 * 描画の影響の強さ → 画像から生成の変更度（小さいほど元画像に近い＝描画の影響が強い）。
 * 元画像は灰色の人形の見本なので、0.6 以下では人形のまま残る。0.8 で人の絵になり、線・写真の形と色も残った（本番の試験で確認）
 */
export const studioDrawDenoise: Record<StudioDrawStrength, number> = {
  weak: 0.9,
  normal: 0.8,
  strong: 0.7,
}

export const studioDrawStrengths: StudioDrawStrength[] = [
  "weak",
  "normal",
  "strong",
]

/** 線か写真が入っている（見えている）描画レイヤーがあるか */
export const hasStudioDrawing = (layers: StudioLayer[]): boolean =>
  layers.some(
    (layer) =>
      layer.kind === "drawing" &&
      layer.isVisible &&
      (layer.strokes.some((stroke) => stroke.tool !== "eraser") ||
        (layer.images?.length ?? 0) > 0),
  )

/** 画像から生成（img2img）を使えるモデルの種類（GEMINI は参照画像の仕組み、FLUX は終了、DiT は ControlNet も img2img も使わない） */
const isI2iModelType = (modelType: string | null | undefined) =>
  modelType !== "GEMINI" && modelType !== "FLUX"

/**
 * 描画をどの方式で反映するか
 * @param isPaid ライト以上のプラン（img2img を使える）
 * @param isControlNetAvailable ControlNet を使えるモデル（SD2・DiT は不可）
 */
export const findStudioDrawMode = (props: {
  hasDrawing: boolean
  isPaid: boolean
  modelType: string | null | undefined
  isDit: boolean
  isControlNetAvailable: boolean
}): StudioDrawMode => {
  if (!props.hasDrawing) return "none"
  if (props.isPaid && isI2iModelType(props.modelType) && !props.isDit) {
    return "img2img"
  }
  if (
    props.isControlNetAvailable &&
    props.modelType !== "GEMINI" &&
    props.modelType !== "FLUX"
  ) {
    return "lineart"
  }
  return "none"
}

/** 線の ControlNet（サーバーにあるモデルだけ） */
export const findStudioLineControlNet = (
  modelType: string | null | undefined,
): { model: string; weight: number; guidanceEnd: number } =>
  modelType === "SDXL"
    ? {
        model: "kohya_controllllite_xl_scribble_anime [d39b679a]",
        weight: 0.8,
        guidanceEnd: 0.6,
      }
    : {
        model: "control_v11p_sd15_scribble [d4ba51ff]",
        weight: 0.8,
        guidanceEnd: 0.6,
      }

const toCanvas = (width: number, height: number, fill: string | null) => {
  const element = document.createElement("canvas")
  element.width = width
  element.height = height
  const ctx = element.getContext("2d", { willReadFrequently: true })
  if (ctx && fill !== null) {
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, width, height)
  }
  return { element, ctx }
}

/**
 * 写真のエッジを白で抜き出す（Sobel）。入力は黒背景に写真を描いた canvas
 */
const drawEdges = (
  target: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  width: number,
  height: number,
) => {
  const sourceCtx = source.getContext("2d", { willReadFrequently: true })
  if (sourceCtx === null) return
  const data = sourceCtx.getImageData(0, 0, width, height).data
  const gray = new Float32Array(width * height)
  for (let i = 0; i < gray.length; i++) {
    const a = data[i * 4 + 3] / 255
    gray[i] =
      (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) *
      a
  }
  const out = target.createImageData(width, height)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const gx =
        -gray[i - width - 1] -
        2 * gray[i - 1] -
        gray[i + width - 1] +
        gray[i - width + 1] +
        2 * gray[i + 1] +
        gray[i + width + 1]
      const gy =
        -gray[i - width - 1] -
        2 * gray[i - width] -
        gray[i - width + 1] +
        gray[i + width - 1] +
        2 * gray[i + width] +
        gray[i + width + 1]
      const magnitude = Math.sqrt(gx * gx + gy * gy)
      const value = magnitude > 90 ? 255 : 0
      out.data[i * 4] = value
      out.data[i * 4 + 1] = value
      out.data[i * 4 + 2] = value
      out.data[i * 4 + 3] = 255
    }
  }
  target.putImageData(out, 0, 0)
}

/**
 * 描画レイヤーを線の ControlNet（scribble）用の画像にする（黒地に白い線）。
 * 手描きの線はそのまま白で、写真はエッジを抜き出して白い線にする
 */
export const renderStudioLineImage = async (props: {
  layers: StudioDrawingLayer[]
  width: number
  height: number
}): Promise<string> => {
  const { width, height } = props
  await preloadDrawingImages(props.layers)
  const result = toCanvas(width, height, "#000000")
  if (result.ctx === null) return result.element.toDataURL("image/png")
  const photos = toCanvas(width, height, "#000000")
  if (photos.ctx) {
    let hasPhoto = false
    for (const layer of props.layers) {
      if ((layer.images?.length ?? 0) > 0) hasPhoto = true
      drawDrawingImages(photos.ctx, width, height, layer.images ?? [])
    }
    if (hasPhoto) drawEdges(result.ctx, photos.element, width, height)
  }
  const strokes = toCanvas(width, height, null)
  if (strokes.ctx) {
    for (const layer of props.layers) {
      drawStrokes(strokes.ctx, width, height, layer.strokes, {
        color: "#ffffff",
      })
    }
    result.ctx.drawImage(strokes.element, 0, 0)
  }
  return result.element.toDataURL("image/png")
}
