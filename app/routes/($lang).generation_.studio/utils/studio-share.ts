import { isStudioLibraryId } from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import { maxSceneLights } from "~/routes/($lang).generation._index/utils/scene-light"
import {
  studioCharacterModels,
  studioObjects,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  addLayer,
  countLights,
  countPeople,
  createStudioId,
  maxStudioLayers,
  maxStudioPeople,
  type StudioLayer,
  type StudioPersonLayer,
  type StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { parseStudioScene } from "~/routes/($lang).generation_.studio/utils/studio-storage"

/**
 * 3Dスタジオのシーン・素材の公開と読み込み（API の studioScenes。aipictors-system の lib/studio-scenes.ts）
 *
 * 公開するときは、生成履歴の画像（人物のキャラの見本）を外す。背景の data URL は呼び出し側でアップロードして URL にする。
 * 読み込むときは、このスタジオに無い人物モデル・家具を外す（古い版・新しい版のスタジオで作ったもの）
 */

export type StudioShareKind = "SCENE" | "POSE" | "PERSON" | "OBJECT" | "DRAWING"
export type StudioShareLicense =
  | "FREE"
  | "CREDIT"
  | "NO_MODIFY"
  | "NON_COMMERCIAL"
export type StudioShareRating = "G" | "R15" | "R18" | "R18G"
export type StudioLoadMode = "replace" | "append" | "pose"

export const studioShareKinds: StudioShareKind[] = [
  "SCENE",
  "POSE",
  "PERSON",
  "OBJECT",
  "DRAWING",
]
export const studioShareLicenses: StudioShareLicense[] = [
  "FREE",
  "CREDIT",
  "NO_MODIFY",
  "NON_COMMERCIAL",
]
export const studioShareRatings: StudioShareRating[] = [
  "G",
  "R15",
  "R18",
  "R18G",
]

export const studioShareMaxTags = 10
export const studioShareMaxTagLength = 30
export const studioShareMaxJsonBytes = 1024 * 1024

/** レイヤーを公開するときに選べる種類（人物はポーズだけ・人物まるごと） */
export const toShareKindsForLayer = (layer: StudioLayer): StudioShareKind[] => {
  if (layer.kind === "person") return ["POSE", "PERSON"]
  if (layer.kind === "object") return ["OBJECT"]
  return ["DRAWING"]
}

/** 差し込んだ写真は共有しない（権利・肖像の問題と容量のため） */
export const hasDrawingImages = (scene: StudioScene) =>
  scene.layers.some(
    (layer) => layer.kind === "drawing" && (layer.images?.length ?? 0) > 0,
  )

const stripPrivate = (layer: StudioLayer): StudioLayer => {
  if (layer.kind === "drawing" && layer.images !== undefined) {
    const { images: _images, ...rest } = layer
    return rest
  }
  if (layer.kind !== "person" || !layer.character) return layer
  return { ...layer, character: { ...layer.character, imageUrl: null } }
}

/**
 * 公開する JSON にするシーンを作る（layerId を渡すとそのレイヤーだけの素材）
 */
export const toShareableScene = (
  scene: StudioScene,
  kind: StudioShareKind,
  layerId: string | null = null,
): StudioScene | null => {
  if (kind === "SCENE") {
    return {
      ...scene,
      layers: scene.layers.map(stripPrivate),
      selectedId: null,
    }
  }
  const layer = scene.layers.find((item) => item.id === layerId)
  if (layer === undefined) return null
  if (!toShareKindsForLayer(layer).includes(kind)) return null
  let shared = stripPrivate(layer)
  if (kind === "POSE" && shared.kind === "person") {
    // ポーズだけ（体型・髪・キャラは外す）
    const { body: _body, hair: _hair, ...rest } = shared
    shared = { ...rest, character: null }
  }
  return {
    ...scene,
    layers: [shared],
    selectedId: null,
    presetId: null,
  }
}

/** タグを API と同じ形に揃える（NFKC・小文字・# を除く・重複を除く・10 個まで） */
export const normalizeStudioShareTags = (tags: readonly string[]) => {
  const result: string[] = []
  for (const raw of tags) {
    const tag = raw
      .normalize("NFKC")
      .replace(/^[#＃]+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase()
      .slice(0, studioShareMaxTagLength)
    if (tag.length > 0 && !result.includes(tag)) result.push(tag)
  }
  return result.slice(0, studioShareMaxTags)
}

/** 入力欄の文字列をタグに分ける（読点・カンマ・空白） */
export const splitStudioShareTags = (text: string) =>
  text.split(/[,、，\s]+/).filter((tag) => tag.length > 0)

const knownCharacterIds = new Set<string>(
  studioCharacterModels.map((item) => item.id),
)
const knownObjectIds = new Set(studioObjects.map((item) => item.id))
const knownPresetIds = new Set(studioScenePresets.map((item) => item.id))

const isKnownLayer = (layer: StudioLayer) => {
  if (layer.kind === "person") {
    return knownCharacterIds.has(layer.characterId)
  }
  if (layer.kind === "object") {
    return (
      knownObjectIds.has(layer.objectId) || isStudioLibraryId(layer.objectId)
    )
  }
  return true
}

/**
 * API から受け取った JSON をシーンにする（形が違えば null。知らない素材は外す）
 */
export const parseSharedStudioScene = (json: string): StudioScene | null => {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return null
  }
  const scene = parseStudioScene(value)
  if (scene === null) return null
  return {
    ...scene,
    layers: scene.layers.filter(isKnownLayer).map(stripPrivate),
    selectedId: null,
    presetId:
      scene.presetId !== null && knownPresetIds.has(scene.presetId)
        ? scene.presetId
        : null,
  }
}

const withNewIds = (layer: StudioLayer): StudioLayer => ({
  ...layer,
  id: createStudioId("layer"),
})

/**
 * 読み込む
 * - replace: 今のシーンを置き換える
 * - append: 今のシーンにレイヤーを足す（背景は今のシーンに無いときだけ。人数・レイヤーの上限まで）
 * - pose: 選んでいる人物に、読み込んだ人物のポーズだけを当てる
 * 戻り値の skipped は上限などで入れられなかったレイヤーの数
 */
export const applySharedStudioScene = (
  current: StudioScene,
  shared: StudioScene,
  mode: StudioLoadMode,
): { scene: StudioScene; skipped: number } => {
  if (mode === "replace") {
    return { scene: { ...shared, selectedId: null }, skipped: 0 }
  }
  if (mode === "pose") {
    const source = shared.layers.find(
      (layer): layer is StudioPersonLayer => layer.kind === "person",
    )
    const targetIndex = current.layers.findIndex(
      (layer) => layer.id === current.selectedId && layer.kind === "person",
    )
    if (source === undefined || targetIndex === -1) {
      return { scene: current, skipped: shared.layers.length }
    }
    const layers = [...current.layers]
    const target = layers[targetIndex] as StudioPersonLayer
    layers[targetIndex] = { ...target, pose: source.pose }
    return { scene: { ...current, layers }, skipped: 0 }
  }
  let scene = current
  let skipped = 0
  const hasBackground = current.layers.some(
    (layer) => layer.kind === "background",
  )
  // 上から順に入れると逆さになるので、下から足す（addLayer は選んでいるものの上に入れる）
  for (const layer of [...shared.layers].reverse()) {
    if (layer.kind === "background" && hasBackground) {
      skipped += 1
      continue
    }
    if (
      scene.layers.length >= maxStudioLayers ||
      (layer.kind === "person" && countPeople(scene) >= maxStudioPeople) ||
      (layer.kind === "light" && countLights(scene) >= maxSceneLights)
    ) {
      skipped += 1
      continue
    }
    scene = addLayer(scene, withNewIds(layer))
  }
  return { scene, skipped }
}

/** 共有の URL に出す JSON の大きさ（バイト） */
export const toJsonBytes = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length

/** 背景などの data URL を集める（アップロードして URL に置き換えるため） */
export const findSceneDataImages = (scene: StudioScene) =>
  scene.layers.flatMap((layer) =>
    layer.kind === "background" && layer.imageDataUrl?.startsWith("data:")
      ? [layer.imageDataUrl]
      : [],
  )

export const replaceSceneDataImages = (
  scene: StudioScene,
  urls: Map<string, string>,
): StudioScene => ({
  ...scene,
  layers: scene.layers.map((layer) =>
    layer.kind === "background" && layer.imageDataUrl !== null
      ? {
          ...layer,
          imageDataUrl: urls.get(layer.imageDataUrl) ?? layer.imageDataUrl,
        }
      : layer,
  ),
})
