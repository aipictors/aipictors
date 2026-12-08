import {
  isCustomSizeType,
  normalizeCustomSide,
  parseGenerationSize,
  toCustomSizeType,
} from "~/routes/($lang).generation._index/types/generation-size"
import {
  type SceneBox,
  type SceneCharacter,
  type SceneCharacterRegion,
  toCharacterCountTags,
  toCharacterPrompt,
  toCharacterRegions,
  replaceCharacterPrompt,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"
import {
  replaceLightingTags,
  type SceneLight,
} from "~/routes/($lang).generation._index/utils/scene-light"
import type {
  StudioLayer,
  StudioPersonLayer,
  StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 3Dスタジオのシーンを、今の生成の仕組み（骨格＋奥行きの ControlNet・人物ごとの範囲・プロンプト）に渡す形にする
 */

/** 前に足した照明のタグ（JSON の配列。次に生成するとき入れ替える） */
export const studioAddedLightingKey = "studio-added-lighting-tags"

/** 前に足したプロンプト（次に生成するとき入れ替える） */
export const studioAddedPromptKey = "generation-studio-added-prompt"

/** 前に足したアングルのタグ（JSON の配列。プロンプト欄から外す分） */
export const studioAddedAngleKey = "studio-added-angle-tags"

/**
 * 生成のプロンプトから、スタジオが自動で足した言葉（人物・物・背景・人数・アングル・照明）を外し、
 * ユーザーが自分で書いた部分だけにする（プロンプト欄にはこれを出す）。
 * 何も足していないときは、入力中の「, 」などを消さないよう、そのまま返す
 */
export const toStudioUserPrompt = (props: {
  prompt: string
  addedPrompt: string | null
  addedLighting: string[]
  addedAngle?: string[]
}): string => {
  const addedAngle = props.addedAngle ?? []
  if (
    !props.addedPrompt &&
    props.addedLighting.length === 0 &&
    addedAngle.length === 0
  ) {
    return props.prompt
  }
  const withoutAdded = replaceCharacterPrompt({
    prompt: props.prompt,
    previous: props.addedPrompt,
    next: "",
  })
  // 足した分だけ外す（ユーザーが自分で書いた同じ言葉は、足した分と区別できないので一緒に外れる）
  return replaceLightingTags(
    withoutAdded,
    [...props.addedLighting, ...addedAngle],
    [],
  ).prompt
}

/** 生成のとき言葉を自動で足すレイヤー（プロンプト欄の「自動で足す言葉」に並べる） */
export const findAutoTagLayers = (scene: StudioScene) =>
  scene.layers
    .filter(
      (layer) =>
        (layer.kind === "person" ||
          layer.kind === "object" ||
          layer.kind === "background") &&
        isGenerationLayer(layer),
    )
    .map((layer) => ({
      id: layer.id,
      kind: layer.kind,
      name: layer.name,
      tags:
        layer.kind === "person"
          ? toPersonTags(layer as StudioPersonLayer)
          : splitPromptTags(layer.prompt).join(", "),
    }))
    .filter((item) => item.tags !== "")

/** 生成に使うレイヤー（見えていて「生成に使用」が付いているもの） */
export const isGenerationLayer = (layer: StudioLayer) =>
  layer.isVisible && layer.isUsedForGeneration

/** 骨格・範囲に使う人物 */
export const findGenerationPeople = (scene: StudioScene) =>
  scene.layers.filter(
    (layer): layer is StudioPersonLayer =>
      layer.kind === "person" && isGenerationLayer(layer),
  )

/** 奥行きに入れるレイヤーか（人物・オブジェクトで「奥行き」を選んだもの） */
export const isDepthLayer = (layer: StudioLayer) =>
  (layer.kind === "person" || layer.kind === "object") &&
  layer.isVisible &&
  layer.influences.includes("depth")

/**
 * 割り当てるプロンプトをタグの一覧にする（同じタグは 1 つに）
 */
export const splitPromptTags = (text: string): string[] =>
  text
    .split(/[,，、\n]/)
    .map((part) => part.trim())
    .filter((part) => part !== "")

const uniqueTags = (tags: string[]) => {
  const seen = new Set<string>()
  return tags.filter((tag) => {
    const key = tag.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * オブジェクト・描画・背景の割り当てるプロンプト（段階1 はプロンプトに足すだけ）
 */
export const findSceneTags = (scene: StudioScene): string[] =>
  uniqueTags(
    scene.layers
      .filter(
        (layer) =>
          layer.kind !== "person" &&
          isGenerationLayer(layer) &&
          layer.prompt.trim() !== "",
      )
      // 背景（シーンの言葉）を先にする
      .sort(
        (a, b) =>
          Number(b.kind === "background") - Number(a.kind === "background"),
      )
      .flatMap((layer) => splitPromptTags(layer.prompt)),
  ).slice(0, 24)

/**
 * 人物のタグ（キャラ欄で取ったタグを先に、割り当てるプロンプトを後ろに。同じタグは 1 つに）
 */
export const toPersonTags = (person: StudioPersonLayer): string =>
  uniqueTags([
    ...splitPromptTags(person.character?.tags ?? ""),
    ...splitPromptTags(person.prompt),
  ]).join(", ")

export type StudioPromptResult = {
  /** プロンプトの最後に足す部分（人物は BREAK で区切る） */
  addition: string
  /** 人物ごとの範囲（生成サーバーがその範囲だけにその人のタグを効かせる） */
  regions: SceneCharacterRegion[]
}

/**
 * 人物・オブジェクトのプロンプトと、人物ごとの範囲を作る
 * @param people 画面の左から順の人物
 * @param boxes 同じ順の人物の画面の範囲
 */
export const toStudioPrompt = (props: {
  people: StudioPersonLayer[]
  boxes: (SceneBox | null)[]
  sceneTags: string[]
  isBreakSupported: boolean
}): StudioPromptResult => {
  const characters: SceneCharacter[] = props.people.map((person) => ({
    tags: person.influences.includes("region") ? toPersonTags(person) : "",
    gender: person.gender ?? person.character?.gender ?? null,
    imageUrl: null,
  }))
  const background = props.sceneTags.join(", ")
  const hasCharacterTags = characters.some(
    (character) => splitPromptTags(character.tags).length > 0,
  )
  if (!hasCharacterTags) {
    // 人物のプロンプトが無くても、人数は伝える（骨格の人数と食い違うと人が増える・減る）
    const countTags = toCharacterCountTags(
      characters.map((character) => character.gender),
    )
    return {
      addition: uniqueTags([...countTags, ...splitPromptTags(background)]).join(
        ", ",
      ),
      regions: [],
    }
  }
  return {
    addition: toCharacterPrompt({
      characters,
      background,
      isBreakSupported: props.isBreakSupported,
    }),
    regions: toCharacterRegions({
      characters,
      boxes: props.boxes,
      isBreakSupported: props.isBreakSupported,
    }),
  }
}

/** 3D で作ったものを生成にどう使うか */
export type StudioControlNetOutput = "pose" | "depth" | "none"

/**
 * 使う ControlNet（人物がいれば骨格＋奥行き、物だけなら奥行き、ControlNet を使えないモデルは無し）
 */
export const findStudioControlNetOutput = (props: {
  scene: StudioScene
  isControlNetAvailable: boolean
}): StudioControlNetOutput => {
  if (!props.isControlNetAvailable) return "none"
  if (findGenerationPeople(props.scene).length > 0) return "pose"
  if (props.scene.layers.some(isDepthLayer)) return "depth"
  return "none"
}

/** 構図の守り方（ポーズだけ・ポーズと立体感・シルエット） */
export type StudioGuideMode = "pose" | "pose-depth" | "depth"

export const studioGuideModes: StudioGuideMode[] = [
  "pose",
  "pose-depth",
  "depth",
]

/**
 * 守り方に合わせて使う ControlNet を決める（main: 1 つ目、withDepth: 骨格に奥行きを添えるか）。
 * 人物がいないときは骨格を使えないので奥行きにする
 */
export const findStudioGuideOutput = (props: {
  output: StudioControlNetOutput
  mode: StudioGuideMode
  hasDepthLayer: boolean
}): { main: StudioControlNetOutput; withDepth: boolean } => {
  if (props.output === "none") return { main: "none", withDepth: false }
  if (props.output === "depth") return { main: "depth", withDepth: false }
  if (props.mode === "depth") {
    return props.hasDepthLayer
      ? { main: "depth", withDepth: false }
      : { main: "pose", withDepth: false }
  }
  return { main: "pose", withDepth: props.mode === "pose-depth" }
}

/** 大きくして送る面積の上限（これを超えるとコインが増える。サーバーの generationPixelsPerCoinUnit と同じ 160 万） */
const studioSharpMaxPixels = 1_600_000
const studioSharpMaxScale = 1.25

/**
 * 人物の顔は画面に対して小さく、そのままの大きさだと目もとがにじむので、縦横比はそのまま
 * コインが増えない面積（160 万ピクセル以内）まで大きくした大きさを返す（SDXL 系の決まった大きさだけ。変えないときは null）
 */
export const findStudioSharpSizeType = (props: {
  sizeType: string
  modelType: string | null | undefined
}): string | null => {
  if (props.modelType !== "SDXL" || isCustomSizeType(props.sizeType)) {
    return null
  }
  const { width, height } = parseGenerationSize(props.sizeType)
  if (!(width > 0 && height > 0)) return null
  const scale = Math.min(
    studioSharpMaxScale,
    Math.sqrt((studioSharpMaxPixels * 0.99) / (width * height)),
  )
  if (scale < 1.05) return null
  let w = normalizeCustomSide(width * scale)
  let h = normalizeCustomSide(height * scale)
  while (w * h > studioSharpMaxPixels) {
    if (w >= h) w -= 8
    else h -= 8
  }
  return toCustomSizeType(w, h)
}

/** スタジオから生成するとき「顔を自動で修正」を入れてよいモデルか（コインは変わらない。自前の生成サーバーのモデルだけ） */
export const canUseStudioFaceFix = (modelType: string | null | undefined) =>
  modelType !== "GEMINI" && modelType !== "FLUX" && modelType !== "SD5"

/** 生成に使う光源（見えていて「生成に使用」が付いているもの） */
export const findGenerationLights = (scene: StudioScene): SceneLight[] =>
  scene.layers.flatMap((layer) =>
    layer.kind === "light" && isGenerationLayer(layer) ? [layer.light] : [],
  )

/** 光を当てる中心（人物の平均の位置。いなければカメラの注視点） */
export const findLightSubject = (scene: StudioScene) => {
  const people = scene.layers.filter(
    (layer): layer is StudioPersonLayer =>
      layer.kind === "person" && layer.isVisible,
  )
  if (people.length === 0) return { ...scene.camera.target }
  const sum = people.reduce(
    (acc, person) => ({
      x: acc.x + person.transform.position.x,
      y: acc.y + person.transform.position.y + person.height * 0.55,
      z: acc.z + person.transform.position.z,
    }),
    { x: 0, y: 0, z: 0 },
  )
  return {
    x: sum.x / people.length,
    y: sum.y / people.length,
    z: sum.z / people.length,
  }
}
