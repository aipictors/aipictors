import { normalizeLight } from "~/routes/($lang).generation._index/utils/scene-light"
import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 3Dスタジオのシーンをブラウザ（localStorage）に保存する
 *
 * 今のシーンは自動で保存し、名前を付けたシーンは別に 10 個まで持つ。
 * 背景の画像は小さくした data URL なので、容量を超えたら保存できないことを返す
 */

export const studioCurrentSceneKey = "generation-studio-scene-v1"
export const studioSavedScenesKey = "generation-studio-saved-scenes-v1"
export const maxSavedScenes = 10

export type StudioSavedScene = {
  id: string
  name: string
  savedAt: number
  scene: StudioScene
}

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const isVector = (value: unknown) =>
  isRecord(value) &&
  typeof value.x === "number" &&
  typeof value.y === "number" &&
  typeof value.z === "number"

const isTransform = (value: unknown) =>
  isRecord(value) &&
  isVector(value.position) &&
  isVector(value.rotation) &&
  isVector(value.scale)

const isLayer = (value: unknown) => {
  if (!isRecord(value)) return false
  if (typeof value.id !== "string" || typeof value.name !== "string") {
    return false
  }
  if (typeof value.prompt !== "string" || !Array.isArray(value.influences)) {
    return false
  }
  if (value.kind === "person") {
    return isTransform(value.transform) && isRecord(value.pose)
  }
  if (value.kind === "object") {
    return isTransform(value.transform) && typeof value.objectId === "string"
  }
  if (value.kind === "drawing") {
    return (
      Array.isArray(value.strokes) &&
      (value.images === undefined ||
        (Array.isArray(value.images) &&
          value.images.every(
            (image) =>
              isRecord(image) &&
              typeof image.id === "string" &&
              typeof image.x === "number" &&
              typeof image.y === "number" &&
              typeof image.width === "number" &&
              typeof image.ratio === "number",
          )))
    )
  }
  if (value.kind === "light") {
    return normalizeLight(value.light) !== null
  }
  return value.kind === "background"
}

/**
 * 保存したシーンの形を確かめる（古い形・壊れたものは false）
 */
export const isStudioScene = (value: unknown): value is StudioScene =>
  isRecord(value) &&
  value.version === 1 &&
  Array.isArray(value.layers) &&
  value.layers.every(isLayer) &&
  isRecord(value.camera) &&
  isVector(value.camera.target) &&
  isRecord(value.grid)

export const parseStudioScene = (value: unknown): StudioScene | null => {
  if (!isStudioScene(value)) return null
  // 光源は欠けた値を補う（古い・手で直した保存データでもエンジンが壊れないように）
  if (!value.layers.some((layer) => layer.kind === "light")) return value
  return {
    ...value,
    layers: value.layers.map((layer) =>
      layer.kind === "light"
        ? { ...layer, light: normalizeLight(layer.light) ?? layer.light }
        : layer,
    ),
  }
}

const readJson = (storage: StorageLike, key: string): unknown => {
  try {
    const text = storage.getItem(key)
    return text === null ? null : JSON.parse(text)
  } catch {
    return null
  }
}

/** 書けたか（容量超えなら false） */
const writeJson = (storage: StorageLike, key: string, value: unknown) => {
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const loadCurrentStudioScene = (storage: StorageLike) =>
  parseStudioScene(readJson(storage, studioCurrentSceneKey))

export const saveCurrentStudioScene = (
  storage: StorageLike,
  scene: StudioScene,
) => writeJson(storage, studioCurrentSceneKey, scene)

export const listSavedStudioScenes = (
  storage: StorageLike,
): StudioSavedScene[] => {
  const value = readJson(storage, studioSavedScenesKey)
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!isRecord(item)) return []
    const scene = parseStudioScene(item.scene)
    if (
      scene === null ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      typeof item.savedAt !== "number"
    ) {
      return []
    }
    return [{ id: item.id, name: item.name, savedAt: item.savedAt, scene }]
  })
}

/**
 * 名前を付けて保存する（同じ名前は上書き、多すぎたら古いものから消す）
 * @returns 保存できたか
 */
export const saveNamedStudioScene = (
  storage: StorageLike,
  name: string,
  scene: StudioScene,
  now = Date.now(),
): boolean => {
  const rest = listSavedStudioScenes(storage).filter(
    (item) => item.name !== name,
  )
  const next: StudioSavedScene[] = [
    { id: `scene-${now.toString(36)}`, name, savedAt: now, scene },
    ...rest,
  ].slice(0, maxSavedScenes)
  return writeJson(storage, studioSavedScenesKey, next)
}

export const deleteSavedStudioScene = (storage: StorageLike, id: string) =>
  writeJson(
    storage,
    studioSavedScenesKey,
    listSavedStudioScenes(storage).filter((item) => item.id !== id),
  )
