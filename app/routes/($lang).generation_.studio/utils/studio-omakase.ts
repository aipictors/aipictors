import { msg } from "@lingui/core/macro"
import {
  createSceneFromPreset,
  findCharacterModel,
  type StudioTranslate,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  studioExpressionChips,
  studioLookChips,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"
import {
  createStandardBody,
  studioDollHeights,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import { applyHandPreset, createDefaultHands } from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import { findStudioPosePreset } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import {
  addLayer,
  createPersonLayer,
  type StudioDollCharacterId,
  type StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/** 0 以上 1 未満を返す（テストでは決まった値を返す関数を渡す） */
export type StudioRandom = () => number

const pick = <T>(random: StudioRandom, items: readonly T[]): T =>
  items[Math.min(items.length - 1, Math.floor(random() * items.length))]

/** 立ち姿の場所（いすの無い所でも変にならないポーズ） */
const standingPoses = [
  "stand",
  "walk",
  "wave",
  "peace",
  "look-back",
  "arms-crossed",
  "think",
  "hips",
  "jump",
  "lean",
  "raise",
]

/** 床に座るポーズ（部屋・公園で） */
const floorPoses = ["knees", "seiza"]

const moods = [
  "soft lighting, morning",
  "sunset, warm lighting, golden hour",
  "night, city lights, cinematic lighting",
  "daylight, bright, blue sky",
  "rim lighting, dramatic shadows",
  "pastel colors, soft focus",
]

const dollCharacters: StudioDollCharacterId[] = ["doll", "doll", "doll-semi", "doll-male"]

/**
 * 「おまかせ」: シーン・人物（1〜2 人）・ポーズ・表情・見た目・カメラ・プロンプト（雰囲気）をランダムに作る
 */
export const createOmakaseScene = (props: {
  random: StudioRandom
  translate: StudioTranslate
}): { scene: StudioScene; prompt: string } => {
  const { random, translate } = props
  const presets = studioScenePresets.filter((preset) => preset.id !== "empty")
  const preset = pick(random, presets)
  const base = createSceneFromPreset({ ...preset, people: [] }, translate)
  const count = random() < 0.7 ? 1 : 2
  let scene: StudioScene = base
  for (let index = 0; index < count; index += 1) {
    const characterId = pick(random, dollCharacters)
    const model = findCharacterModel(characterId)
    const posePreset =
      findStudioPosePreset(
        pick(random, random() < 0.15 ? floorPoses : standingPoses),
      ) ?? findStudioPosePreset("stand")
    const look = pick(
      random,
      studioLookChips.filter((chip) =>
        model.gender === "boy"
          ? chip.id === "black-short-boy" || chip.id === "uniform" || chip.id === "casual"
          : chip.id !== "black-short-boy",
      ),
    )
    const expression = pick(random, studioExpressionChips)
    let hands = createDefaultHands()
    if (posePreset?.hands?.left)
      hands = { ...hands, left: applyHandPreset(hands.left, posePreset.hands.left) }
    if (posePreset?.hands?.right)
      hands = { ...hands, right: applyHandPreset(hands.right, posePreset.hands.right) }
    const x = count === 1 ? 0 : index === 0 ? -0.45 : 0.45
    const layer = createPersonLayer({
      name: `${translate(msg`人物`)} ${index + 1}`,
      characterId,
      position: { x, y: posePreset?.liftY ?? 0, z: 0.2 },
      yaw: Math.round((random() - 0.5) * 50) + (count === 2 ? (index === 0 ? 15 : -15) : 0),
      pose: structuredClone(posePreset?.pose),
      gender: model.gender,
      height: studioDollHeights[characterId],
      body: createStandardBody(),
    })
    scene = addLayer(scene, {
      ...layer,
      hands,
      prompt: [look.tag, expression.tag].join(", "),
    })
  }
  scene = {
    ...scene,
    selectedId: null,
    camera: {
      ...scene.camera,
      target: { x: 0, y: 0.9, z: 0.2 },
      azimuth: Math.round((random() - 0.5) * 70),
      elevation: Math.round(random() * 22 - 6),
      distance: Math.round((2.6 + random() * 1.6) * 10) / 10,
    },
  }
  return { scene, prompt: `masterpiece, best quality, ${pick(random, moods)}` }
}
