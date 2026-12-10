import {
  isComposeLibraryPoseFit,
  type StudioComposeBlueprint,
  type StudioComposeLibraryPose,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import {
  loadStudioPoseCategory,
  loadStudioPoseIndex,
  loadStudioPoseManifest,
  rankStudioPosesByTags,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"

/**
 * 「AIで構図」: 設計図の人物ごとに、ポーズの説明タグ（poseTags）に一番合うポーズをポーズ集から選ぶ。
 * AI はプリセットのポーズ（43 種）の id と説明タグだけを出す。7,000 の id は送らないので 1 回の原価はほぼ同じ。
 * ここでは小さな索引（1 件 8 バイト）とカテゴリの塊を読むだけ（読めなければプリセットのまま）
 */

/** プリセットのポーズ → 探すカテゴリ（同じ形のポーズが入っているもの） */
const standing = [
  "stand",
  "daily",
  "emotion",
  "action",
  "dance",
  "sports",
  "acting",
]
export const studioComposePoseCategories: Record<string, string[]> = {
  walk: ["walk"],
  run: ["walk"],
  chair: ["sit"],
  "chin-rest": ["sit"],
  knees: ["sit"],
  seiza: ["sit"],
  "side-sit": ["sit"],
  "cross-legged": ["sit"],
  lie: ["lie"],
  kneel: ["crouch"],
  crouch: ["crouch"],
  jump: ["jump"],
}

const categoriesFor = (poseId: string) =>
  studioComposePoseCategories[poseId] ?? standing

/** 文字列から決まった数（同じ設計図なら同じポーズにする） */
const seedOf = (text: string) => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return h >>> 0
}

/** この点数より低ければ選ばない（言葉が 1 語かすっただけのポーズにしない） */
const minScore = 3

export const resolveComposeLibraryPoses = async (
  blueprint: StudioComposeBlueprint,
): Promise<Record<number, StudioComposeLibraryPose>> => {
  const people = (blueprint.people ?? []).slice(0, 5)
  const wanted = people
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => (item.poseTags ?? "").trim() !== "")
  if (wanted.length === 0) return {}
  const [manifest, entries] = await Promise.all([
    loadStudioPoseManifest(),
    loadStudioPoseIndex(),
  ])
  const result: Record<number, StudioComposeLibraryPose> = {}
  for (const { item, index } of wanted) {
    const ranked = rankStudioPosesByTags(manifest, entries, {
      tags: item.poseTags ?? "",
      categoryIds: categoriesFor(item.pose),
      seed: seedOf(`${index}:${item.pose}:${item.poseTags}`),
      limit: 12,
    }).filter((candidate) => candidate.score >= minScore)
    for (const candidate of ranked) {
      const categoryId = manifest.categories[candidate.entry.categoryIndex]?.id
      if (categoryId === undefined) continue
      const poses = await loadStudioPoseCategory(categoryId)
      const pose = poses[candidate.entry.index]
      // 座る・寝るなどの形がプリセットと同じもの（椅子のプリセットに床座りを当てない）
      if (pose !== undefined && isComposeLibraryPoseFit(item.pose, pose)) {
        result[index] = pose
        break
      }
    }
  }
  return result
}
