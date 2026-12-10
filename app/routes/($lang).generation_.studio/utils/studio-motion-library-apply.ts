import type { StudioMotionFrame } from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"
import { applyStudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * モーションの 1 コマを人物に当てる。
 * いつも「プレビューを始める前の人物」から作るので、コマを何度動かしても浮きの高さなどがたまらない
 */
export const applyStudioMotionFrame = (
  original: StudioPersonLayer,
  current: StudioPersonLayer,
  frame: StudioMotionFrame,
): StudioPersonLayer => {
  const posed = applyStudioLibraryPose(original, frame)
  return {
    ...current,
    pose: posed.pose,
    hands: posed.hands,
    transform: posed.transform,
  }
}

/** プレビューをやめて元のポーズに戻す（ポーズ・手・位置だけ。ほかの変更は残す） */
export const restoreStudioMotionOriginal = (
  original: StudioPersonLayer,
  current: StudioPersonLayer,
): StudioPersonLayer => ({
  ...current,
  pose: original.pose,
  hands: original.hands,
  transform: original.transform,
})
