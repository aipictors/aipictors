import type {
  StudioBlendMode,
  StudioDrawingLayer,
  StudioLayer,
  StudioStroke,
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
