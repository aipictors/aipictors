/**
 * 3D の人形の映り方（カメラが遠すぎる・近すぎる）を調べる。
 * 人形が小さすぎる骨格・画面から大きくはみ出した骨格は、生成のときポーズとして読まれず、
 * 崩れた絵やポーズを無視した絵になる（本番の依頼で確認: 画面の高さの 1 割ほどの棒人間で、ぼやけた色の絵になった）
 */

/** 人形の点（画面の左上 0・右下 1。画面の外は 0〜1 の外の値のまま） */
export type SceneFramingPoint = { x: number; y: number }

export type SceneFramingIssue = "small" | "outside" | null

/** いちばん大きい人形の高さが画面のこれより小さいと「小さすぎる」 */
export const sceneFramingMinHeight = 0.22

/** 人形の点のうち、画面の外にある割合がこれより大きいと「はみ出している」 */
export const sceneFramingMaxOutsideRatio = 0.3

/**
 * @param people 人形ごとの点（カメラの後ろの点は入れない）
 */
export const findSceneFramingIssue = (
  people: SceneFramingPoint[][],
): SceneFramingIssue => {
  const visiblePeople = people.filter((points) => points.length > 0)
  if (visiblePeople.length === 0) return null
  const allPoints = visiblePeople.flat()
  const outside = allPoints.filter(
    (point) => point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1,
  ).length
  if (outside / allPoints.length > sceneFramingMaxOutsideRatio) {
    return "outside"
  }
  const tallest = Math.max(
    ...visiblePeople.map((points) => {
      const ys = points.map((point) => point.y)
      return Math.max(...ys) - Math.min(...ys)
    }),
  )
  if (tallest < sceneFramingMinHeight) return "small"
  return null
}

/** 骨格の範囲（m）が画面に収まるカメラの注視点と距離 */
export const findFittingCameraForBounds = (bounds: {
  min: { x: number; y: number; z: number }
  max: { x: number; y: number; z: number }
}): {
  target: { x: number; y: number; z: number }
  distance: number
} => {
  const height = bounds.max.y - bounds.min.y
  const spread = Math.max(
    bounds.max.x - bounds.min.x,
    bounds.max.z - bounds.min.z,
  )
  return {
    target: {
      x: (bounds.min.x + bounds.max.x) / 2,
      y: (bounds.min.y + bounds.max.y) / 2,
      z: (bounds.min.z + bounds.max.z) / 2,
    },
    distance: Math.max(2.5, (height + spread) * 1.6),
  }
}
