import {
  applyHandPreset,
  createDefaultHands,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import type { StudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * ポーズ集のポーズを人物に当てる（studio-random の applyPosePreset と同じ流れ）。
 * シーンには数値（pose）をそのまま保存するので、あとで R2 が読めなくてもシーンは元どおり開ける
 */
export const applyStudioLibraryPose = (
  person: StudioPersonLayer,
  item: Pick<StudioLibraryPose, "pose" | "liftY" | "isFist">,
): StudioPersonLayer => {
  const hands = person.hands ?? createDefaultHands()
  const hand = item.isFist ? "fist" : "relax"
  return {
    ...person,
    ...(item.liftY > 0
      ? {
          transform: {
            ...person.transform,
            position: { ...person.transform.position, y: item.liftY },
          },
        }
      : {}),
    pose: structuredClone(item.pose),
    hands: {
      ...hands,
      left: applyHandPreset(hands.left, hand),
      right: applyHandPreset(hands.right, hand),
    },
  }
}

/** プロンプトにタグを足す（もう入っているものは足さない） */
export const appendStudioPromptTags = (prompt: string, tags: string[]) => {
  const current = prompt
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
  const seen = new Set(current.map((tag) => tag.toLowerCase()))
  const added = tags.filter((tag) => {
    const key = tag.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return [...current, ...added].join(", ")
}
