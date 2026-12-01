import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"

export type StudioChangeKind =
  | "add"
  | "remove"
  | "move"
  | "pose"
  | "property"
  | "none"

/**
 * 2 つのシーンの違いを、トーストに出す種類にする（元に戻す・やり直すの「○○」）
 * カメラの違いは履歴に入れていないので見ない
 */
export const findChangeKind = (
  before: StudioScene,
  after: StudioScene,
): StudioChangeKind => {
  if (after.layers.length > before.layers.length) return "add"
  if (after.layers.length < before.layers.length) return "remove"
  for (const next of after.layers) {
    const prev = before.layers.find((layer) => layer.id === next.id)
    if (prev === undefined || prev === next) continue
    if (
      "transform" in prev &&
      "transform" in next &&
      JSON.stringify(prev.transform) !== JSON.stringify(next.transform)
    ) {
      return "move"
    }
    if (
      prev.kind === "person" &&
      next.kind === "person" &&
      JSON.stringify(prev.pose) !== JSON.stringify(next.pose)
    ) {
      return "pose"
    }
    return "property"
  }
  if (JSON.stringify(before.layers) !== JSON.stringify(after.layers)) {
    return "property"
  }
  return "none"
}
