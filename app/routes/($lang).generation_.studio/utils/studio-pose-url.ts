import { applyStudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import type { StudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { snapSeatedPerson } from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  addLayer,
  type StudioObjectLayer,
  type StudioPersonLayer,
  type StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/** ポーズ一覧ページから開くときの id（「lib:<カテゴリ>/<番号>」） */
export const studioPoseIdPattern = /^lib:[a-z-]+\/\d+$/

/** ?pose= の値（形が違えば null） */
export const parseStudioPoseParam = (search: string) => {
  const params = new URLSearchParams(search)
  // 構成の URL（?recipe=）はシーンをまるごと入れ替えるので、そちらを優先してポーズは当てない
  if (params.has("recipe")) return null
  const id = params.get("pose")
  return id !== null && studioPoseIdPattern.test(id) ? id : null
}

/** スタジオで開く URL（/generation/studio?pose=lib%3Awalk%2F12） */
export const toStudioPoseHref = (
  localePrefix: string,
  categoryId: string,
  index: number,
) =>
  `${localePrefix}/generation/studio?pose=${encodeURIComponent(`lib:${categoryId}/${index}`)}`

/**
 * ポーズを最初の人物に当てる。人物がいなければ createPerson の人物を置いてから当てる
 * （椅子に座るポーズは近くの椅子に合わせる。ポーズ集のタブで選んだときと同じ）
 */
export const applyStudioPoseToScene = (
  scene: StudioScene,
  item: Pick<StudioLibraryPose, "pose" | "liftY" | "isFist" | "isSeated">,
  createPerson: (scene: StudioScene) => StudioPersonLayer,
): StudioScene => {
  const hasPerson = scene.layers.some((layer) => layer.kind === "person")
  const base = hasPerson ? scene : addLayer(scene, createPerson(scene))
  const target = base.layers.find(
    (layer): layer is StudioPersonLayer => layer.kind === "person",
  )
  if (target === undefined) return scene
  const objects = base.layers.filter(
    (layer): layer is StudioObjectLayer => layer.kind === "object",
  )
  const posed = applyStudioLibraryPose(target, item)
  const next = item.isSeated ? snapSeatedPerson(posed, objects) : posed
  return {
    ...base,
    selectedId: target.id,
    layers: base.layers.map((layer) => (layer.id === target.id ? next : layer)),
  }
}
