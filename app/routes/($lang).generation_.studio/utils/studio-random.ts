import type { MessageDescriptor } from "@lingui/core"
import {
  createSceneFromPreset,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  studioExpressionWords,
  studioLookWords,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"
import {
  createStandardBody,
  studioDollHeights,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applyHandPreset,
  createDefaultHands,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import { findStudioPosePreset } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import { snapSeatedPerson } from "~/routes/($lang).generation_.studio/utils/studio-seat"
import type {
  StudioDollCharacterId,
  StudioObjectLayer,
  StudioPersonLayer,
  StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 「おまかせ」: シーン・人物・ポーズ・カメラ・表情・プロンプトをランダムに、いい感じに組む
 */

const standingPoses = [
  "stand",
  "wave",
  "peace",
  "look-back",
  "hips",
  "think",
  "cross-arms",
  "walk",
  "jump",
  "raise",
]

const moods = [
  "soft lighting, depth of field",
  "sunset, warm lighting",
  "morning light, bright",
  "night, moonlight, cinematic lighting",
  "rim light, dramatic lighting",
  "pastel colors, dreamy",
]

type Random = () => number

const pick = <T>(items: T[], random: Random): T =>
  items[Math.floor(random() * items.length) % items.length]

/** ポーズのプリセット（手の形も）を人物に当てる */
export const applyPosePreset = (
  person: StudioPersonLayer,
  presetId: string,
): StudioPersonLayer => {
  const preset = findStudioPosePreset(presetId)
  if (preset === null) return person
  const hands = person.hands ?? createDefaultHands()
  return {
    ...person,
    ...(preset.liftY !== undefined
      ? {
          transform: {
            ...person.transform,
            position: { ...person.transform.position, y: preset.liftY },
          },
        }
      : {}),
    pose: structuredClone(preset.pose),
    hands: {
      ...hands,
      left: applyHandPreset(hands.left, preset.hands?.left ?? "relax"),
      right: applyHandPreset(hands.right, preset.hands?.right ?? "relax"),
    },
  }
}

/** デッサン人形にする（体型・身長も合わせる。髪は付けない） */
export const toDollPerson = (
  person: StudioPersonLayer,
  characterId: StudioDollCharacterId,
): StudioPersonLayer => ({
  ...person,
  characterId,
  height: studioDollHeights[characterId],
  body: person.body ?? createStandardBody(),
  gender: characterId === "doll-male" ? "boy" : "girl",
})

export type StudioRandomResult = {
  scene: StudioScene
  /** 全体のプロンプト（雰囲気） */
  prompt: string
}

export const createRandomScene = (props: {
  translate: (descriptor: MessageDescriptor) => string
  random?: Random
}): StudioRandomResult => {
  const random = props.random ?? Math.random
  const presets = studioScenePresets.filter((item) => item.id !== "empty")
  const preset = pick(presets, random)
  let scene = createSceneFromPreset(preset, props.translate)
  const people = scene.layers.filter(
    (layer): layer is StudioPersonLayer => layer.kind === "person",
  )
  const characters: StudioDollCharacterId[] = [
    "doll",
    "doll",
    "doll-male",
    "doll-semi",
  ]
  const seats = scene.layers.filter(
    (layer): layer is StudioObjectLayer => layer.kind === "object",
  )
  const layers = scene.layers.map((layer) => {
    if (layer.kind !== "person") return layer
    const doll = toDollPerson(layer, pick(characters, random))
    // 座っている人（いす・ソファ）はそのまま、立っている人はポーズを選ぶ
    const isSitting = layer.pose.rightUpperLeg.pitch > 60
    const posed = isSitting
      ? snapSeatedPerson(doll, seats)
      : applyPosePreset(doll, pick(standingPoses, random))
    const look = pick(studioLookWords.slice(0, 5), random).tags
    const outfit = pick(studioLookWords.slice(5), random).tags
    const expression = pick(studioExpressionWords.slice(0, 8), random).tags
    return { ...posed, prompt: [look, outfit, expression].join(", ") }
  })
  scene = { ...scene, layers }
  const firstPerson = people[0]
  scene = {
    ...scene,
    selectedId: firstPerson?.id ?? null,
    camera: {
      ...scene.camera,
      azimuth: scene.camera.azimuth + Math.round((random() - 0.5) * 60),
      elevation: Math.round(
        Math.max(
          -8,
          Math.min(25, scene.camera.elevation + (random() - 0.4) * 20),
        ),
      ),
    },
  }
  return { scene, prompt: pick(moods, random) }
}
