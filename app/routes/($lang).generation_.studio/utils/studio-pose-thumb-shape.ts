import {
  computeSkeleton,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"

type Point = { x: number; y: number }

export type StudioPoseThumbShape = {
  /** [名前, 始点, 終点, 太さ]。奥（左）の手足から順に描く */
  limbs: [string, Point, Point, number][]
  head: Point
  r: number
  /** 正方形の枠（左上の x, y と一辺） */
  box: { x: number; y: number; size: number }
}

/** 少し斜め（25°）から見た形にする（座る・前かがみの奥行きが分かるように） */
const viewYaw = (25 * Math.PI) / 180

/** 奥の手足（最初の 6 本）は薄く描く */
export const studioPoseThumbBackLimbs = 6

/**
 * ポーズのサムネの形（人形の棒と頭の 2D の位置）。SVG・canvas のどちらでも描ける
 */
export const computeStudioPoseThumbShape = (
  pose: Pose,
): StudioPoseThumbShape => {
  const skeleton = computeSkeleton({
    id: "thumb",
    x: 0,
    z: 0,
    yaw: 0,
    height: 1.6,
    pose,
  })
  const cos = Math.cos(viewYaw)
  const sin = Math.sin(viewYaw)
  const project = (point: { x: number; y: number; z: number }) => ({
    x: point.x * cos + point.z * sin,
    y: -point.y,
  })
  const k = skeleton.keypoints.map(project)
  const hip = {
    x: (k[8].x + k[11].x) / 2,
    y: (k[8].y + k[11].y) / 2,
  }
  const head = project(skeleton.headCenter)
  const handR = project(skeleton.rightHandTip)
  const handL = project(skeleton.leftHandTip)
  const toeR = project(skeleton.rightToe)
  const toeL = project(skeleton.leftToe)
  const limbs: StudioPoseThumbShape["limbs"] = [
    ["l-upper-arm", k[5], k[6], 0.07],
    ["l-lower-arm", k[6], k[7], 0.06],
    ["l-hand", k[7], handL, 0.05],
    ["l-thigh", k[11], k[12], 0.09],
    ["l-shin", k[12], k[13], 0.075],
    ["l-foot", k[13], toeL, 0.06],
    ["torso", k[1], hip, 0.17],
    ["hips", k[8], k[11], 0.13],
    ["shoulders", k[2], k[5], 0.1],
    ["r-thigh", k[8], k[9], 0.09],
    ["r-shin", k[9], k[10], 0.075],
    ["r-foot", k[10], toeR, 0.06],
    ["r-upper-arm", k[2], k[3], 0.07],
    ["r-lower-arm", k[3], k[4], 0.06],
    ["r-hand", k[4], handR, 0.05],
  ]
  const points = [...k, head, handR, handL, toeR, toeL]
  const r = skeleton.headRadius
  const minX = Math.min(...points.map((p) => p.x)) - r
  const maxX = Math.max(...points.map((p) => p.x)) + r
  const minY = Math.min(...points.map((p) => p.y), head.y - r) - 0.05
  const maxY = Math.max(...points.map((p) => p.y)) + 0.05
  const size = Math.max(maxX - minX, maxY - minY)
  return {
    limbs,
    head,
    r,
    box: {
      x: (minX + maxX) / 2 - size / 2,
      y: (minY + maxY) / 2 - size / 2,
      size,
    },
  }
}

/**
 * canvas にポーズのサムネを描く（ポーズ集の一覧。画像を配らず、数値からその場で描く）
 * @param pixels canvas の一辺（実際のピクセル）
 */
export const drawStudioPoseThumbShape = (
  context: CanvasRenderingContext2D,
  shape: StudioPoseThumbShape,
  props: { pixels: number; color: string },
) => {
  const scale = props.pixels / shape.box.size
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, props.pixels, props.pixels)
  context.setTransform(
    scale,
    0,
    0,
    scale,
    -shape.box.x * scale,
    -shape.box.y * scale,
  )
  context.strokeStyle = props.color
  context.fillStyle = props.color
  context.lineCap = "round"
  shape.limbs.forEach(([, a, b, width], index) => {
    context.globalAlpha = index < studioPoseThumbBackLimbs ? 0.55 : 1
    context.lineWidth = width
    context.beginPath()
    context.moveTo(a.x, a.y)
    context.lineTo(b.x, b.y)
    context.stroke()
  })
  context.globalAlpha = 1
  context.beginPath()
  context.arc(shape.head.x, shape.head.y, shape.r, 0, Math.PI * 2)
  context.fill()
}
