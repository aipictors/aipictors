import {
  type SceneBox,
  type SceneCharacter,
  type SceneCharacterRegion,
  toCharacterCountTags,
  toCharacterPrompt,
  toCharacterRegions,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"
import type {
  StudioLayer,
  StudioPersonLayer,
  StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 3Dスタジオのシーンを、今の生成の仕組み（骨格＋奥行きの ControlNet・人物ごとの範囲・プロンプト）に渡す形にする
 */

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
 * 構図の守り方: ポーズだけ（骨格）／ポーズと立体感（骨格＋奥行き。既定）／シルエット（奥行きだけ）
 */
export type StudioGuidance = "pose" | "pose-depth" | "depth"

export const studioGuidances: StudioGuidance[] = ["pose", "pose-depth", "depth"]

export const isStudioGuidance = (value: unknown): value is StudioGuidance =>
  value === "pose" || value === "pose-depth" || value === "depth"

/**
 * 使う ControlNet（人物がいれば骨格＋奥行き、物だけなら奥行き、ControlNet を使えないモデルは無し）
 */
export const findStudioControlNetOutput = (props: {
  scene: StudioScene
  isControlNetAvailable: boolean
  /** 構図の守り方（無ければ「ポーズと立体感」） */
  guidance?: StudioGuidance
}): StudioControlNetOutput => {
  if (!props.isControlNetAvailable) return "none"
  if (findGenerationPeople(props.scene).length > 0) {
    return props.guidance === "depth" ? "depth" : "pose"
  }
  if (props.scene.layers.some(isDepthLayer)) return "depth"
  return "none"
}

/** 構図の守り方（ポーズだけ・ポーズと立体感・シルエット） */
export type StudioGuideMode = "pose" | "pose-depth" | "depth"

export const studioGuideModes: StudioGuideMode[] = ["pose", "pose-depth", "depth"]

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
