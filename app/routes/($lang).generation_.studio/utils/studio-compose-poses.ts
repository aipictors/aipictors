import {
  isComposeLibraryPoseFit,
  isComposeSeatedPose,
  type StudioComposeBlueprint,
  type StudioComposeLibraryPose,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import {
  isAirborneTerm,
  isComposePersonAirborne,
  isStudioPoseGrounded,
  measureStudioPoseGround,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-ground"
import {
  loadStudioPoseCategory,
  loadStudioPoseIndex,
  loadStudioPoseManifest,
  rankStudioPosesByTags,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import {
  hasLegShapeWords,
  isSeatedLegsClosed,
} from "~/routes/($lang).generation_.studio/utils/studio-seat"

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
    // 文章に空中の言葉が無ければ、ジャンプ・浮遊のカテゴリと空中の動きの言葉のポーズは外し、床に立って見えるものだけにする
    const airborne = isComposePersonAirborne(blueprint, index)
    const categoryIds = categoriesFor(item.pose).filter(
      (id) => airborne || id !== "jump",
    )
    if (categoryIds.length === 0) continue
    const ranked = rankStudioPosesByTags(manifest, entries, {
      tags: item.poseTags ?? "",
      categoryIds,
      seed: seedOf(`${index}:${item.pose}:${item.poseTags}`),
      limit: airborne ? 12 : 120,
    }).filter(
      (candidate) =>
        candidate.score >= minScore &&
        (airborne ||
          (!isAirborneTerm(manifest.terms[candidate.entry.term]) &&
            !candidate.entry.mods.some((mod) =>
              isAirborneTerm(manifest.mods[mod]),
            ))),
    )
    // 椅子・ソファ・ベンチ・ベッドの縁に腰かける人物は、脚を開いた形（しゃがみ・相撲・ダンスなど）を外す。
    // 文章が脚を広げる・組むなどを指定していれば外さない
    const closeLegs =
      isComposeSeatedPose(item.pose) &&
      !hasLegShapeWords(
        `${item.tags ?? ""} ${item.poseTags ?? ""} ${
          people.length === 1 ? (blueprint.sceneJa ?? "") : ""
        }`,
      )
    const gender = item.gender === "boy" ? "boy" : "girl"
    for (const candidate of ranked) {
      const categoryId = manifest.categories[candidate.entry.categoryIndex]?.id
      if (categoryId === undefined) continue
      const poses = await loadStudioPoseCategory(categoryId)
      const pose = poses[candidate.entry.index]
      // 座る・寝るなどの形がプリセットと同じもの（椅子のプリセットに床座りを当てない）
      if (pose === undefined || !isComposeLibraryPoseFit(item.pose, pose)) {
        continue
      }
      if (closeLegs && !isSeatedLegsClosed(pose.pose, gender)) continue
      // 床に立つ人物（座る・寝る・床以外）は、足が床に着いて立って見えるポーズだけ
      if (
        !airborne &&
        !pose.isSeated &&
        !pose.isLying &&
        !pose.isFloor &&
        !isStudioPoseGrounded(measureStudioPoseGround(pose.pose))
      ) {
        continue
      }
      result[index] = pose
      break
    }
  }
  return result
}
