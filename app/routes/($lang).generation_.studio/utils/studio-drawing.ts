import { loadDrawingImage } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import {
  createStudioId,
  type StudioBlendMode,
  type StudioDrawingImage,
  type StudioDrawingLayer,
  type StudioLayer,
  type StudioStroke,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 描画レイヤー（生成する画像の枠に重ねる 2D の線）の描き方と、重ね順
 *
 * 描画は「画面（生成の枠）に重ねる」形にした。生成に渡すのは 2D の画像（骨格・奥行き・線画）なので、
 * 枠に重ねて描けば、描いた線がそのまま生成の画像の同じ場所に来る。カメラ前の平面に描く形は、
 * カメラを動かすと線がゆがみ、スマホで平面の向きを合わせる操作も増えるのでやめた。
 * カメラを動かしたときは「描いたときのカメラ」に戻せる
 */

/** CSS / canvas の重ね方 */
export const toCompositeOperation = (
  blend: StudioBlendMode,
): GlobalCompositeOperation => (blend === "normal" ? "source-over" : blend)

/**
 * 線を描く（消しゴムは描いた線を消す）
 * @param width 描く先の幅（px）
 * @param height 描く先の高さ（px）
 */
export const drawStrokes = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokes: StudioStroke[],
  options: { color?: string } = {},
) => {
  const unit = Math.min(width, height)
  ctx.save()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  for (const stroke of strokes) {
    ctx.globalCompositeOperation =
      stroke.tool === "eraser" ? "destination-out" : "source-over"
    ctx.strokeStyle = options.color ?? stroke.color
    ctx.fillStyle = options.color ?? stroke.color
    ctx.lineWidth = Math.max(1, stroke.width * unit)
    const points = stroke.points
    if (points.length === 2) {
      ctx.beginPath()
      ctx.arc(
        points[0] * width,
        points[1] * height,
        ctx.lineWidth / 2,
        0,
        Math.PI * 2,
      )
      ctx.fill()
      continue
    }
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i] * width
      const y = points[i + 1] * height
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * 描画レイヤーを 3D の上と下に分ける（3D はまとめて 1 枚の絵なので、いちばん上の 3D レイヤーの位置に置く）
 */
export const splitDrawingLayers = (layers: StudioLayer[]) => {
  const top3dIndex = layers.findIndex(
    (layer) => layer.kind === "person" || layer.kind === "object",
  )
  const drawings = layers
    .map((layer, index) => ({ layer, index }))
    .filter(
      (item): item is { layer: StudioDrawingLayer; index: number } =>
        item.layer.kind === "drawing" && item.layer.isVisible,
    )
  const above = drawings
    .filter((item) => top3dIndex !== -1 && item.index < top3dIndex)
    .map((item) => item.layer)
  const below = drawings
    .filter((item) => top3dIndex === -1 || item.index > top3dIndex)
    .map((item) => item.layer)
  // 下から順に描くので、並びを逆にする
  return { above: above.reverse(), below: below.reverse() }
}

/**
 * 点を間引く（ゆっくり描くと点が増えすぎるので、前の点から少し離れたときだけ足す）
 */
export const appendStrokePoint = (
  points: number[],
  x: number,
  y: number,
  minDistance = 0.002,
): number[] => {
  const lastX = points[points.length - 2]
  const lastY = points[points.length - 1]
  if (
    lastX !== undefined &&
    lastY !== undefined &&
    Math.hypot(x - lastX, y - lastY) < minDistance
  ) {
    return points
  }
  const round = (value: number) => Math.round(value * 10000) / 10000
  return [...points, round(x), round(y)]
}

// ---------- 差し込んだ写真 ----------

/** 1 レイヤーに差し込める写真の数（保存の容量のため） */
export const maxDrawingImages = 8

/** 写真を縮小して保存するときの長辺（px） */
export const drawingImageMaxEdge = 1024

/** 差し込んだときの大きさ（枠の短い辺に対する長辺の割合） */
const insertFitRatio = 0.55

export const createDrawingImage = (props: {
  /** 画像の幅 / 高さ（px） */
  naturalWidth: number
  naturalHeight: number
  /** 枠の幅 / 高さ（px） */
  frameWidth: number
  frameHeight: number
  /** 何枚目か（重ならないように少しずらす） */
  index?: number
}): StudioDrawingImage => {
  const ratio = props.naturalHeight / props.naturalWidth
  const target = Math.min(props.frameWidth, props.frameHeight) * insertFitRatio
  // 長辺が target になる幅（枠の幅に対する割合）
  const widthPx = ratio >= 1 ? target / ratio : target
  const shift = ((props.index ?? 0) % 5) * 0.02
  return {
    id: createStudioId("image"),
    x: 0.5 + shift,
    y: 0.5 + shift,
    width: widthPx / props.frameWidth,
    ratio,
    rotation: 0,
    opacity: 1,
  }
}

/** 写真の中心・大きさ（px）。frame は描く先の幅・高さ */
export const imageBox = (
  image: StudioDrawingImage,
  width: number,
  height: number,
) => {
  const w = image.width * width
  return { cx: image.x * width, cy: image.y * height, w, h: w * image.ratio }
}

/** 写真の四隅（px、回転後）。左上・右上・右下・左下の順 */
export const imageCorners = (
  image: StudioDrawingImage,
  width: number,
  height: number,
): [number, number][] => {
  const { cx, cy, w, h } = imageBox(image, width, height)
  const rad = (image.rotation * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return (
    [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ] as [number, number][]
  ).map(([dx, dy]) => [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos])
}

/** 角度を -180〜180 にそろえて小数 1 桁に */
export const normalizeAngle = (degrees: number) => {
  const wrapped = ((((degrees + 180) % 360) + 360) % 360) - 180
  return Math.round(wrapped * 10) / 10
}

/**
 * 角をドラッグしたときの新しい幅（比率維持）。反対の角を動かさないので、中心も返す
 * @param corner 動かす角（0〜3）。anchor は反対の角（px）、pointer は指の位置（px）
 */
export const resizeFromCorner = (
  image: StudioDrawingImage,
  corner: number,
  pointer: { x: number; y: number },
  width: number,
  height: number,
  options: { keepRatio?: boolean } = {},
): StudioDrawingImage => {
  const corners = imageCorners(image, width, height)
  const anchor = corners[(corner + 2) % 4]
  const rad = (image.rotation * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  // 画像の座標系（回転を戻した向き）での、反対の角から指までのベクトル
  const dx = pointer.x - anchor[0]
  const dy = pointer.y - anchor[1]
  const localX = dx * cos + dy * sin
  const localY = -dx * sin + dy * cos
  const signX = corner === 0 || corner === 3 ? -1 : 1
  const signY = corner === 0 || corner === 1 ? -1 : 1
  const minPx = 16
  let newW = Math.max(minPx, localX * signX)
  let newH = Math.max(minPx, localY * signY)
  let ratio = image.ratio
  if (options.keepRatio === false) {
    ratio = newH / newW
  } else {
    // 比率維持: 指が大きく動いた方に合わせる
    const scale = Math.max(
      newW / (image.width * width),
      newH / (image.width * width * image.ratio),
    )
    newW = image.width * width * scale
    newH = newW * ratio
  }
  // 新しい中心 = 反対の角 + 対角ベクトルの半分（画像の座標系 → 画面）
  const halfX = (newW / 2) * signX
  const halfY = (newH / 2) * signY
  const cx = anchor[0] + halfX * cos - halfY * sin
  const cy = anchor[1] + halfX * sin + halfY * cos
  return {
    ...image,
    x: cx / width,
    y: cy / height,
    width: newW / width,
    ratio,
  }
}

/** 前面・背面（images は下から順なので、末尾が最前面） */
export const reorderImage = (
  images: StudioDrawingImage[],
  id: string,
  to: "front" | "back",
) => {
  const target = images.find((image) => image.id === id)
  if (target === undefined) return images
  const rest = images.filter((image) => image.id !== id)
  return to === "front" ? [...rest, target] : [target, ...rest]
}

// 描き込むのは同期で行いたいので、読み込み済みの画像を ID ごとに覚えておく
const imageCache = new Map<string, HTMLImageElement>()

const loadCachedImage = async (id: string) => {
  if (imageCache.has(id)) return
  const src = await loadDrawingImage(id)
  if (src === null) return
  await new Promise<void>((resolve) => {
    const image = new Image()
    image.onload = () => {
      imageCache.set(id, image)
      resolve()
    }
    image.onerror = () => resolve()
    image.src = src
  })
}

/** 描く前に、写真を IndexedDB から取り出して読み込んでおく（見つからない写真は描かない） */
export const preloadDrawingImages = async (layers: StudioDrawingLayer[]) => {
  await Promise.all(
    layers.flatMap((layer) =>
      (layer.images ?? []).map((image) => loadCachedImage(image.id)),
    ),
  )
}

/** 写真を描く（読み込み前のものは飛ばす） */
export const drawDrawingImages = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  images: StudioDrawingImage[],
) => {
  for (const item of images) {
    const element = imageCache.get(item.id)
    if (element === undefined) continue
    const { cx, cy, w, h } = imageBox(item, width, height)
    ctx.save()
    ctx.globalAlpha = item.opacity
    ctx.translate(cx, cy)
    ctx.rotate((item.rotation * Math.PI) / 180)
    ctx.drawImage(element, -w / 2, -h / 2, w, h)
    ctx.restore()
  }
}

/** 1 レイヤー分（写真 → 線）を描く */
export const drawDrawingLayer = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layer: StudioDrawingLayer,
  extraStrokes: StudioStroke[] = [],
) => {
  drawDrawingImages(ctx, width, height, layer.images ?? [])
  drawStrokes(ctx, width, height, [...layer.strokes, ...extraStrokes])
}
