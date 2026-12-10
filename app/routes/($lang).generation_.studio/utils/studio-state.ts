import {
  createStandingPose,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { SceneCharacter } from "~/routes/($lang).generation._index/utils/scene-3d-character"
import {
  createDefaultLight,
  maxSceneLights,
  type SceneLight,
  type SceneLightKind,
} from "~/routes/($lang).generation._index/utils/scene-light"
import type {
  StudioBodyShape,
  StudioGuides,
  StudioHair,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import type { StudioExpression } from "~/routes/($lang).generation_.studio/utils/studio-expression"
import type { StudioHands } from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"

/**
 * 3Dスタジオ（構図エディタ）のシーンの形と、レイヤーの作り方・並べ替え（描画はしない）
 *
 * 座標は Y が上、長さはメートル。人物は +Z を向いて立つ（今の「3Dで構図」と同じ）。
 * レイヤーの並びは上（手前）から順。背景はいつもいちばん下に 1 枚だけ置く。
 */

export type StudioVector = { x: number; y: number; z: number }

/** 位置・回転（度、XYZ の順）・大きさ */
export type StudioTransform = {
  position: StudioVector
  rotation: StudioVector
  scale: StudioVector
}

export type StudioLayerKind =
  | "person"
  | "object"
  | "drawing"
  | "background"
  | "light"

/** レイヤーの重ね方（描画・背景の画面の上の重ね方） */
export type StudioBlendMode = "normal" | "multiply" | "screen" | "overlay"

/** 生成への反映方法 */
export type StudioInfluence = "region" | "depth" | "reference"

type StudioLayerBase = {
  id: string
  name: string
  isVisible: boolean
  isLocked: boolean
  /** 0〜1 */
  opacity: number
  blend: StudioBlendMode
  /** 生成に使用（領域として渡す） */
  isUsedForGeneration: boolean
  /** 割り当てるプロンプト（人物はその人の範囲だけに効かせる。ほかは今はプロンプトに足すだけ） */
  prompt: string
  influences: StudioInfluence[]
  /** 人物の上の吹き出しを個別に閉じた */
  isBubbleClosed?: boolean
}

/** 人物のモデル（doll は自前のデッサン人形。ほかは VRM） */
export type StudioCharacterId =
  | "vroid-sample-girl"
  | "seed-san"
  | "doll"
  | "doll-male"
  | "doll-semi"
  | "doll-chibi"

export type StudioDollCharacterId =
  | "doll"
  | "doll-male"
  | "doll-semi"
  | "doll-chibi"

/** デッサン人形（自前の GLB。体型・髪・表情・足指を変えられる）か */
export const isDollCharacter = (
  id: StudioCharacterId,
): id is StudioDollCharacterId =>
  id === "doll" ||
  id === "doll-male" ||
  id === "doll-semi" ||
  id === "doll-chibi"

export type StudioPersonLayer = StudioLayerBase & {
  kind: "person"
  characterId: StudioCharacterId
  transform: StudioTransform
  /** 身長（メートル） */
  height: number
  pose: Pose
  /** 人数のタグに使う（分からなければ null） */
  gender: "girl" | "boy" | null
  /** デッサン人形の体型（無ければ標準。前に保存したシーンには無い） */
  body?: StudioBodyShape
  /** デッサン人形の髪（無ければ髪なし） */
  hair?: StudioHair
  /** 指・手首・足首・足指（無ければリラックスした手。VRM にも効く。足指はデッサン人形だけ） */
  hands?: StudioHands
  /** デッサン人形の表情（無ければ標準の顔） */
  expression?: StudioExpression
  /** デッサン人形のガイドライン（無ければ表示） */
  guides?: StudioGuides
  /** ポーズ編集のオプション（無ければ肩の連動なし・足は床に着ける） */
  poseOptions?: { shoulderLink?: boolean; groundFeet?: boolean }
  /** その人物のキャラ（生成履歴の画像・画像ファイル・言葉から取ったタグ） */
  character?: SceneCharacter | null
}

export type StudioObjectLayer = StudioLayerBase & {
  kind: "object"
  /** studio-catalog の素材の ID */
  objectId: string
  transform: StudioTransform
  /**
   * 参考画像の板（objectId が reference-board）。画像の中身は IndexedDB（studio-scene-store の putDrawingImage）に
   * 入れ、ここには ID だけ持つ。isInControl が false なら、生成の制御画像（奥行き・骨格・書き出し）には入れず、
   * 編集の画面でだけ見える
   */
  board?: { imageId: string | null; aspect: number; isInControl: boolean }
}

/** 描画の 1 本の線。点は画面の幅・高さに対する 0〜1（x, y の順に並べる） */
export type StudioStroke = {
  tool: "pen" | "eraser"
  color: string
  /** 太さ（画面の短い辺に対する割合） */
  width: number
  points: number[]
}

/** 描画レイヤーに差し込んだ写真。位置・大きさは枠（生成する画像）に対する割合 */
export type StudioDrawingImage = {
  /** 画像の ID（中身は IndexedDB の studio-scene-store に入れる。シーンの JSON には入れない） */
  id: string
  /** 中心の位置（枠の幅・高さに対する 0〜1） */
  x: number
  y: number
  /** 幅（枠の幅に対する割合） */
  width: number
  /** 高さ / 幅（画像の縦横比。変えると比率が崩れる） */
  ratio: number
  /** 角度（度。時計回り） */
  rotation: number
  opacity: number
}

export type StudioDrawingLayer = StudioLayerBase & {
  kind: "drawing"
  strokes: StudioStroke[]
  /** 差し込んだ写真（線より下、下から順）。古いシーンには無い */
  images?: StudioDrawingImage[]
  /** ラフ（線画）として使う（線画の ControlNet は段階2。今はプレビューだけ） */
  isRough: boolean
  /** 描いたときのカメラ（画面に重ねる描画なので、カメラを動かしたら戻せるように） */
  camera: StudioCamera | null
}

export type StudioBackgroundLayer = StudioLayerBase & {
  kind: "background"
  /** 背景の画像（小さくした data URL）。無ければ色だけ */
  imageDataUrl: string | null
  color: string
  /** 背景の画像を実写の写真として、人物の部分だけを描き直して合成する（ライト以上の画像から生成） */
  photoComposite?: boolean
}

/** 光源（見本の陰影・影と、生成の照明のプロンプトに効く） */
export type StudioLightLayer = StudioLayerBase & {
  kind: "light"
  light: SceneLight
}

export type StudioLayer =
  | StudioLightLayer
  | StudioPersonLayer
  | StudioObjectLayer
  | StudioDrawingLayer
  | StudioBackgroundLayer

export type Studio3dLayer = StudioPersonLayer | StudioObjectLayer

/** カメラ（注視点のまわりを回る） */
export type StudioCamera = {
  /** 水平の角度（度）。0 で +Z 側（人物の正面）から見る */
  azimuth: number
  /** 高さの角度（度）。+ で見下ろす */
  elevation: number
  /** 注視点からの距離（メートル） */
  distance: number
  /** 縦の画角（度）。焦点距離は toFocalLength で出す */
  fov: number
  /** 傾き（度） */
  roll: number
  target: StudioVector
}

export type StudioGrid = {
  isVisible: boolean
  isSnap: boolean
  /** 移動のスナップ（メートル） */
  moveStep: number
  /** 回転のスナップ（度） */
  angleStep: number
}

export type StudioScene = {
  version: 1
  layers: StudioLayer[]
  selectedId: string | null
  camera: StudioCamera
  grid: StudioGrid
  /** 床の色（3D の画面の見た目だけ） */
  floorColor: string
  /** 始めたシーンのプリセット */
  presetId: string | null
  /** 文章で書いた「シーン・背景」（日本語 OK。生成のプロンプトに足す） */
  sceneText?: string
  /** 文章で書いた補足（どんな感じで生成したいか。プロンプトの末尾に足す） */
  noteText?: string
  /** 人物の上の吹き出しを隠す（言葉の設定は残り、生成には効く） */
  isBubbleHidden?: boolean
}

/** 置ける人物の数（生成サーバーの範囲指定・骨格が崩れない数。今の「3Dで構図」と同じ） */
export const maxStudioPeople = 5

/** レイヤーの数の上限（スマホで重くならないように） */
export const maxStudioLayers = 40

let idCounter = 0

export const createStudioId = (prefix: string) => {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

const baseLayer = (
  name: string,
  overrides: Partial<StudioLayerBase> = {},
): StudioLayerBase => ({
  id: createStudioId("layer"),
  name,
  isVisible: true,
  isLocked: false,
  opacity: 1,
  blend: "normal",
  isUsedForGeneration: true,
  prompt: "",
  influences: [],
  ...overrides,
})

export const createTransform = (
  position: Partial<StudioVector> = {},
  rotationY = 0,
  scale = 1,
): StudioTransform => ({
  position: { x: 0, y: 0, z: 0, ...position },
  rotation: { x: 0, y: rotationY, z: 0 },
  scale: { x: scale, y: scale, z: scale },
})

export const createPersonLayer = (props: {
  name: string
  characterId?: StudioCharacterId
  position?: Partial<StudioVector>
  yaw?: number
  pose?: Pose
  gender?: "girl" | "boy" | null
  height?: number
  body?: StudioBodyShape
  hair?: StudioHair
}): StudioPersonLayer => ({
  ...baseLayer(props.name, { influences: ["region", "depth"] }),
  kind: "person",
  characterId: props.characterId ?? "vroid-sample-girl",
  transform: createTransform(props.position, props.yaw ?? 0),
  height: props.height ?? 1.55,
  pose: props.pose ?? createStandingPose(),
  gender: props.gender === undefined ? "girl" : props.gender,
  ...(props.body ? { body: props.body } : {}),
  ...(props.hair ? { hair: props.hair } : {}),
  character: null,
})

export const createObjectLayer = (props: {
  name: string
  objectId: string
  position?: Partial<StudioVector>
  rotationY?: number
  scale?: number
  prompt?: string
  board?: StudioObjectLayer["board"]
}): StudioObjectLayer => ({
  ...baseLayer(props.name, {
    influences: props.board ? [] : ["depth"],
    prompt: props.prompt ?? "",
  }),
  kind: "object",
  objectId: props.objectId,
  transform: createTransform(props.position, props.rotationY ?? 0, props.scale),
  ...(props.board ? { board: props.board } : {}),
})

export const createDrawingLayer = (props: {
  name: string
  camera: StudioCamera | null
}): StudioDrawingLayer => ({
  ...baseLayer(props.name, { isUsedForGeneration: false }),
  kind: "drawing",
  strokes: [],
  isRough: false,
  camera: props.camera,
})

export const createBackgroundLayer = (props: {
  name: string
  color?: string
  prompt?: string
}): StudioBackgroundLayer => ({
  ...baseLayer(props.name, { prompt: props.prompt ?? "" }),
  kind: "background",
  imageDataUrl: null,
  color: props.color ?? "#1f2430",
})

export const createLightLayer = (
  kind: SceneLightKind,
  name: string,
  light?: SceneLight,
): StudioLightLayer => ({
  ...baseLayer(name, { isUsedForGeneration: true }),
  kind: "light",
  light: light ?? createDefaultLight(kind),
})

export const countLights = (scene: StudioScene) =>
  scene.layers.filter((layer) => layer.kind === "light").length

export const createDefaultCamera = (): StudioCamera => ({
  azimuth: 20,
  elevation: 8,
  distance: 4.2,
  fov: toFov(50),
  roll: 0,
  target: { x: 0, y: 0.85, z: 0 },
})

export const createDefaultGrid = (): StudioGrid => ({
  isVisible: true,
  isSnap: false,
  moveStep: 0.25,
  angleStep: 15,
})

/**
 * 35mm 判（縦 24mm）の焦点距離から縦の画角（度）
 */
export const toFov = (focalLength: number) =>
  Math.round(((2 * Math.atan(24 / (2 * focalLength)) * 180) / Math.PI) * 100) /
  100

/**
 * 縦の画角（度）から 35mm 判の焦点距離（mm）
 */
export const toFocalLength = (fov: number) =>
  Math.round(24 / (2 * Math.tan((fov * Math.PI) / 360)))

export const is3dLayer = (layer: StudioLayer): layer is Studio3dLayer =>
  layer.kind === "person" || layer.kind === "object"

export const findLayer = (scene: StudioScene, id: string | null) =>
  id === null ? null : (scene.layers.find((layer) => layer.id === id) ?? null)

export const countPeople = (scene: StudioScene) =>
  scene.layers.filter((layer) => layer.kind === "person").length

/**
 * レイヤーを足す（背景は下に 1 枚だけ、ほかは選んでいるレイヤーの上に入れる）
 */
export const addLayer = (
  scene: StudioScene,
  layer: StudioLayer,
): StudioScene => {
  if (scene.layers.length >= maxStudioLayers) return scene
  if (layer.kind === "person" && countPeople(scene) >= maxStudioPeople) {
    return scene
  }
  if (layer.kind === "light" && countLights(scene) >= maxSceneLights) {
    return scene
  }
  if (layer.kind === "background") {
    return {
      ...scene,
      layers: [
        ...scene.layers.filter((item) => item.kind !== "background"),
        layer,
      ],
      selectedId: layer.id,
    }
  }
  const selectedIndex = scene.layers.findIndex(
    (item) => item.id === scene.selectedId && item.kind !== "background",
  )
  const index = selectedIndex === -1 ? 0 : selectedIndex
  const layers = [...scene.layers]
  layers.splice(index, 0, layer)
  return { ...scene, layers, selectedId: layer.id }
}

export const removeLayer = (scene: StudioScene, id: string): StudioScene => {
  const index = scene.layers.findIndex((layer) => layer.id === id)
  if (index === -1) return scene
  const layers = scene.layers.filter((layer) => layer.id !== id)
  const next = layers[Math.min(index, layers.length - 1)] ?? null
  return {
    ...scene,
    layers,
    selectedId: scene.selectedId === id ? (next?.id ?? null) : scene.selectedId,
  }
}

/**
 * レイヤーを複製する（3D は少し横にずらす）
 */
export const duplicateLayer = (scene: StudioScene, id: string): StudioScene => {
  const layer = findLayer(scene, id)
  if (layer === null || layer.kind === "background") return scene
  const copy: StudioLayer = structuredClone(layer)
  copy.id = createStudioId("layer")
  copy.name = `${layer.name} 2`
  if (copy.kind === "person" || copy.kind === "object") {
    copy.transform.position.x += 0.6
  }
  if (copy.kind === "light") {
    copy.light.position.x += 0.6
  }
  return addLayer(scene, copy)
}

/**
 * レイヤーを並べ替える（背景はいちばん下のまま動かさない）
 * @param toIndex 上から何番目に置くか
 */
export const moveLayer = (
  scene: StudioScene,
  id: string,
  toIndex: number,
): StudioScene => {
  const layer = findLayer(scene, id)
  if (layer === null || layer.kind === "background") return scene
  const rest = scene.layers.filter((item) => item.id !== id)
  const backgroundCount = rest.filter(
    (item) => item.kind === "background",
  ).length
  const maxIndex = rest.length - backgroundCount
  const index = Math.max(0, Math.min(maxIndex, toIndex))
  const layers = [...rest]
  layers.splice(index, 0, layer)
  return { ...scene, layers }
}

/**
 * レイヤーを書き換える（種類は変えない）
 */
export const updateLayer = <T extends StudioLayer>(
  scene: StudioScene,
  id: string,
  update: (layer: T) => T,
): StudioScene => ({
  ...scene,
  layers: scene.layers.map((layer) =>
    layer.id === id ? update(layer as T) : layer,
  ),
})

/**
 * 移動・回転をスナップに合わせる
 */
export const snapTransform = (
  transform: StudioTransform,
  grid: StudioGrid,
): StudioTransform => {
  if (!grid.isSnap) return transform
  const step = (value: number, size: number) =>
    Math.round(Math.round(value / size) * size * 1000) / 1000
  return {
    position: {
      x: step(transform.position.x, grid.moveStep),
      y: transform.position.y,
      z: step(transform.position.z, grid.moveStep),
    },
    rotation: {
      x: step(transform.rotation.x, grid.angleStep),
      y: step(transform.rotation.y, grid.angleStep),
      z: step(transform.rotation.z, grid.angleStep),
    },
    scale: transform.scale,
  }
}

export const createEmptyScene = (): StudioScene => ({
  version: 1,
  layers: [],
  selectedId: null,
  camera: createDefaultCamera(),
  grid: createDefaultGrid(),
  floorColor: "#3a4152",
  presetId: null,
})
