import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  createStandingPose,
  type Pose,
  posePresets,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  createStandardBody,
  studioDollHeights,
  studioDollUrls,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applySeatedFit,
  fitSeatedPerson,
} from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  findStudioLibraryEntry,
  type StudioLibraryCategoryId,
  type StudioLibraryEntry,
  toStudioLibraryUrl,
} from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import {
  addLayer,
  createBackgroundLayer,
  createDefaultCamera,
  createDefaultGrid,
  createObjectLayer,
  createPersonLayer,
  type StudioCamera,
  type StudioCharacterId,
  type StudioObjectLayer,
  type StudioScene,
  toFov,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/**
 * 3Dスタジオの素材（人物モデル・家具・小物）とシーンのプリセット
 *
 * 家具・小物は Kenney の Furniture Kit / Nature Kit（CC0）。人物は再配布・商用利用が許された VRM。
 * 出典とライセンスは public/generation/studio/LICENSES.md に書く
 */

/** 素材を置く場所（本番に出すときは R2 の assets.aipictors.com に移す） */
export const studioAssetBaseUrl = "/generation/studio"

/** 人物モデル（VRM、1 体 6〜9MB）は大きいので git に入れず assets.aipictors.com（R2）に置く */
export const studioCharacterBaseUrl =
  "https://assets.aipictors.com/generation/studio/characters"

export type StudioCharacterModel = {
  id: StudioCharacterId
  label: MessageDescriptor
  url: string
  /** 出典・ライセンス（画面の「素材のライセンス」に出す） */
  credit: string
  licenseUrl: string
  gender: "girl" | "boy" | null
}

export const studioCharacterModels: StudioCharacterModel[] = [
  {
    // 自前で Blender のスクリプト（scripts/studio/doll-*.py）で作るなめらかな人形
    //（体型・髪・指を変えられる）。前の球体関節人形も同じ ID なので、保存したシーンはこれになる
    id: "doll",
    label: msg`デッサン人形（女性）`,
    url: studioDollUrls.doll,
    credit: "Aipictors（Tripo で作って Blender で整えた人形）",
    licenseUrl: "",
    gender: "girl",
  },
  {
    id: "doll-male",
    label: msg`デッサン人形（男性）`,
    url: studioDollUrls["doll-male"],
    credit: "Aipictors（Tripo で作って Blender で整えた人形）",
    licenseUrl: "",
    gender: "boy",
  },
  {
    id: "doll-semi",
    label: msg`デッサン人形（ややデフォルメ）`,
    url: studioDollUrls["doll-semi"],
    credit: "Aipictors（Tripo で作って Blender で整えた人形）",
    licenseUrl: "",
    gender: "girl",
  },
  {
    id: "doll-chibi",
    label: msg`デッサン人形（デフォルメ）`,
    url: studioDollUrls["doll-chibi"],
    credit: "Aipictors（Tripo で作って Blender で整えた人形）",
    licenseUrl: "",
    gender: "girl",
  },
  {
    id: "vroid-sample-girl",
    label: msg`女の子（VRoid / pixiv）`,
    url: `${studioCharacterBaseUrl}/vroid-sample-girl.vrm`,
    credit: "VRM1_Constraint_Twist_Sample (c) 2022 pixiv Inc.",
    licenseUrl: "https://vrm.dev/licenses/1.0/",
    gender: "girl",
  },
  {
    id: "seed-san",
    label: msg`シードさん（VirtualCast）`,
    url: `${studioCharacterBaseUrl}/seed-san.vrm`,
    credit: "Seed-san model by VirtualCast, Inc.",
    licenseUrl: "https://vrm.dev/licenses/1.0/",
    gender: "girl",
  },
]

export const findCharacterModel = (id: StudioCharacterId) =>
  studioCharacterModels.find((model) => model.id === id) ??
  studioCharacterModels[0]

export type StudioObjectCategory =
  | "furniture"
  | "props"
  | "architecture"
  | "nature"
  | "animals"

export const studioObjectCategories: {
  id: StudioObjectCategory
  label: MessageDescriptor
}[] = [
  { id: "furniture", label: msg`家具` },
  { id: "props", label: msg`小物` },
  { id: "architecture", label: msg`建築` },
  { id: "nature", label: msg`自然` },
  { id: "animals", label: msg`動物のポーズ` },
]

/** 形を作って出す素材（ファイルが無いもの） */
export type StudioProceduralShape =
  | "cup"
  | "curtain"
  | "box"
  | "cylinder"
  | "cat-stand"
  | "cat-sit"
  | "cat-lie"
  | "dog-stand"
  | "dog-sit"
  | "dog-lie"
  | "board"

export type StudioObject = {
  id: string
  label: MessageDescriptor
  category: StudioObjectCategory | StudioLibraryCategoryId
  /** GLB のファイル。無ければ procedural の形を作る */
  file: string | null
  procedural: StudioProceduralShape | null
  /**
   * 置いたときの大きさ（その向きの長さ、メートル）。素材の大きさがまちまちなので合わせる。
   * width があれば横（x）と奥（z）だけ別に合わせる（Kenney の机・テーブルは高さに比べて大きすぎる）
   */
  fit: { axis: "x" | "y" | "z"; size: number; width?: number }
  /** プロンプトに足す言葉（割り当てるプロンプトの初期値） */
  tag: string
  /** 一覧のアイコン（絵文字） */
  icon: string
  /** 形を作るときの色 */
  color?: string
  /** 追加の素材（studio-object-library）の日英の名前。あれば label より先に使う */
  names?: { ja: string; en: string }
  /** 追加の素材のサムネ */
  thumb?: string
  /** 追加の素材の実寸（m） */
  dims?: [number, number, number]
  /** 追加の素材: 座れる（座面の高さ = surfaceHeight） */
  seat?: boolean
  /** 追加の素材: 上に物を置ける面の高さ（座れる家具では座面） */
  surfaceHeight?: number
  /** 追加の素材: 置き場所（surface = 机や棚の上に置く小物） */
  placement?: "floor" | "surface" | "wall" | "ceiling"
}

const kenney = (
  id: string,
  label: MessageDescriptor,
  category: StudioObjectCategory,
  file: string,
  fit: StudioObject["fit"],
  tag: string,
  icon: string,
): StudioObject => ({
  id,
  label,
  category,
  file: `${studioAssetBaseUrl}/objects/${file}.glb`,
  procedural: null,
  fit,
  tag,
  icon,
})

const animalPose = (
  id: StudioProceduralShape,
  label: MessageDescriptor,
  icon: string,
  height: number,
  tag: string,
  color: string,
): StudioObject => ({
  id,
  label,
  category: "animals",
  file: null,
  procedural: id,
  fit: { axis: "y", size: height },
  tag,
  icon,
  color,
})

export const studioObjects: StudioObject[] = [
  kenney(
    "chair",
    msg`椅子`,
    "furniture",
    "chair",
    { axis: "y", size: 0.85 },
    "chair",
    "🪑",
  ),
  kenney(
    "desk-chair",
    msg`学習椅子`,
    "furniture",
    "chairDesk",
    { axis: "y", size: 0.95 },
    "office chair",
    "💺",
  ),
  kenney(
    "desk",
    msg`机`,
    "furniture",
    "desk",
    { axis: "y", size: 0.72, width: 1.0 },
    "desk",
    "🗄️",
  ),
  kenney(
    "table-round",
    msg`丸テーブル`,
    "furniture",
    "tableRound",
    { axis: "y", size: 0.72, width: 0.9 },
    "round table",
    "⭕",
  ),
  kenney(
    "bed",
    msg`ベッド`,
    "furniture",
    "bedSingle",
    { axis: "z", size: 2.0 },
    "bed",
    "🛏️",
  ),
  kenney(
    "bed-double",
    msg`ダブルベッド`,
    "furniture",
    "bedDouble",
    { axis: "z", size: 2.05 },
    "bed",
    "🛌",
  ),
  kenney(
    "sofa",
    msg`ソファ`,
    "furniture",
    "loungeSofa",
    { axis: "x", size: 1.9 },
    "sofa",
    "🛋️",
  ),
  kenney(
    "lounge-chair",
    msg`一人掛けソファ`,
    "furniture",
    "loungeChair",
    { axis: "x", size: 0.9 },
    "armchair",
    "🪑",
  ),
  kenney(
    "bookcase",
    msg`本棚`,
    "furniture",
    "bookcaseOpen",
    { axis: "y", size: 1.8 },
    "bookshelf",
    "📚",
  ),
  kenney(
    "side-table",
    msg`サイドテーブル`,
    "furniture",
    "sideTable",
    { axis: "y", size: 0.55, width: 0.5 },
    "side table",
    "🟫",
  ),
  kenney(
    "fridge",
    msg`冷蔵庫`,
    "furniture",
    "kitchenFridge",
    { axis: "y", size: 1.8 },
    "refrigerator",
    "🧊",
  ),
  kenney(
    "lamp-table",
    msg`スタンドライト`,
    "props",
    "lampRoundTable",
    { axis: "y", size: 0.45 },
    "desk lamp",
    "💡",
  ),
  kenney(
    "lamp-floor",
    msg`フロアライト`,
    "props",
    "lampSquareFloor",
    { axis: "y", size: 1.6 },
    "floor lamp",
    "🏮",
  ),
  kenney(
    "books",
    msg`本`,
    "props",
    "books",
    { axis: "x", size: 0.3 },
    "books",
    "📖",
  ),
  kenney(
    "laptop",
    msg`ノートパソコン`,
    "props",
    "laptop",
    { axis: "x", size: 0.34 },
    "laptop",
    "💻",
  ),
  kenney(
    "monitor",
    msg`モニター`,
    "props",
    "computerScreen",
    { axis: "x", size: 0.6 },
    "computer monitor",
    "🖥️",
  ),
  kenney(
    "tv",
    msg`テレビ`,
    "props",
    "televisionModern",
    { axis: "x", size: 1.2 },
    "television",
    "📺",
  ),
  kenney(
    "pillow",
    msg`クッション`,
    "props",
    "pillow",
    { axis: "x", size: 0.45 },
    "cushion",
    "🟪",
  ),
  {
    id: "cup",
    label: msg`カップ`,
    category: "props",
    file: null,
    procedural: "cup",
    fit: { axis: "y", size: 0.1 },
    tag: "cup",
    icon: "☕",
    color: "#f2efe9",
  },
  kenney(
    "window",
    msg`窓（壁）`,
    "architecture",
    "wallWindow",
    { axis: "x", size: 2.0 },
    "window",
    "🪟",
  ),
  kenney(
    "door",
    msg`ドア`,
    "architecture",
    "doorway",
    { axis: "y", size: 2.1 },
    "door",
    "🚪",
  ),
  kenney(
    "wall",
    msg`壁`,
    "architecture",
    "wall",
    { axis: "x", size: 2.0 },
    "wall",
    "🧱",
  ),
  kenney(
    "rug",
    msg`ラグ`,
    "architecture",
    "rugRectangle",
    { axis: "x", size: 2.0 },
    "rug",
    "🟥",
  ),
  {
    id: "curtain",
    label: msg`カーテン`,
    category: "architecture",
    file: null,
    procedural: "curtain",
    fit: { axis: "y", size: 2.2 },
    tag: "curtains",
    icon: "🎐",
    color: "#e9dcc8",
  },
  kenney(
    "potted-plant",
    msg`観葉植物`,
    "nature",
    "pottedPlant",
    { axis: "y", size: 1.0 },
    "potted plant",
    "🪴",
  ),
  kenney(
    "small-plant",
    msg`小さな植物`,
    "nature",
    "plantSmall1",
    { axis: "y", size: 0.35 },
    "plant",
    "🌱",
  ),
  kenney(
    "tree",
    msg`木`,
    "nature",
    "tree_oak",
    { axis: "y", size: 4.0 },
    "tree",
    "🌳",
  ),
  kenney(
    "bush",
    msg`植え込み`,
    "nature",
    "plant_bush",
    { axis: "x", size: 1.0 },
    "bush",
    "🌿",
  ),
  kenney(
    "rock",
    msg`岩`,
    "nature",
    "rock_largeA",
    { axis: "x", size: 1.2 },
    "rock",
    "🪨",
  ),
  kenney(
    "flower",
    msg`花`,
    "nature",
    "flower_redA",
    { axis: "y", size: 0.35 },
    "flowers",
    "🌷",
  ),
  {
    id: "box",
    label: msg`箱`,
    category: "architecture",
    file: null,
    procedural: "box",
    fit: { axis: "y", size: 0.5 },
    tag: "box",
    icon: "📦",
    color: "#c8b28f",
  },
  {
    id: "cylinder",
    label: msg`円柱`,
    category: "architecture",
    file: null,
    procedural: "cylinder",
    fit: { axis: "y", size: 1.0 },
    tag: "pillar",
    icon: "🛢️",
    color: "#b9c0cc",
  },
  // 動物のポーズ（猫・犬）。ボーンのある素材が無いので、ポーズごとに別の形を作る（studio-animal-mesh）
  animalPose("cat-stand", msg`猫（立つ）`, "🐈", 0.3, "cat, standing", "#c9a27a"),
  animalPose("cat-sit", msg`猫（座る）`, "🐱", 0.3, "cat, sitting", "#c9a27a"),
  animalPose("cat-lie", msg`猫（伏せる）`, "😺", 0.17, "cat, lying down", "#c9a27a"),
  animalPose("dog-stand", msg`犬（立つ）`, "🐕", 0.6, "dog, standing", "#b98a5a"),
  animalPose("dog-sit", msg`犬（座る）`, "🐶", 0.6, "dog, sitting", "#b98a5a"),
  animalPose("dog-lie", msg`犬（伏せる）`, "🐩", 0.3, "dog, lying down", "#b98a5a"),
]

/**
 * 参考画像の板（画像を 3D の板として置く）。AIで構図の素材には入れない（studioObjects の外）ので、
 * 素材の一覧ではなく「参考画像を置く」ボタンから置く
 */
export const studioReferenceBoardId = "reference-board"
export const studioReferenceBoard: StudioObject = {
  id: studioReferenceBoardId,
  label: msg`参考画像の板`,
  category: "props",
  file: null,
  procedural: "board",
  fit: { axis: "y", size: 1 },
  tag: "",
  icon: "🖼️",
  color: "#9aa3b2",
}

const libraryObjects = new Map<string, StudioObject>()

const toLibraryObject = (entry: StudioLibraryEntry): StudioObject => {
  const cached = libraryObjects.get(entry.id)
  if (cached) return cached
  const object: StudioObject = {
    id: entry.id,
    label: { id: entry.id, message: entry.ja },
    category: entry.category,
    file: toStudioLibraryUrl(entry.file),
    procedural: null,
    fit: entry.fit,
    tag: entry.tag,
    icon: "",
    names: { ja: entry.ja, en: entry.en },
    thumb: toStudioLibraryUrl(entry.thumb),
    dims: entry.dims,
    seat: entry.seat,
    surfaceHeight: entry.surfaceHeight,
    placement: entry.placement,
  }
  libraryObjects.set(entry.id, object)
  return object
}

/**
 * 素材を id で引く。前からある素材のほか、追加の素材（読み込み済みのカテゴリだけ）も引ける
 */
export const findStudioObject = (id: string) => {
  const own =
    studioObjects.find((item) => item.id === id) ??
    (id === studioReferenceBoard.id ? studioReferenceBoard : undefined)
  if (own) return own
  const entry = findStudioLibraryEntry(id)
  return entry ? toLibraryObject(entry) : null
}

/** 素材の表示名（追加の素材は日本語の画面で日本語、ほかは英語。前からの素材は翻訳） */
export const toStudioObjectName = (
  object: StudioObject,
  translate: StudioTranslate,
  locale = "ja",
) =>
  object.names
    ? locale === "ja"
      ? object.names.ja
      : object.names.en
    : translate(object.label)

/** レイヤーの名前に使う翻訳（画面の言語で付ける） */
export type StudioTranslate = (descriptor: MessageDescriptor) => string

const findPose = (id: string): Pose =>
  structuredClone(
    posePresets.find((item) => item.id === id)?.pose ?? createStandingPose(),
  )

type PresetObject = {
  objectId: string
  x: number
  z: number
  y?: number
  rotationY?: number
}

type PresetPerson = {
  x: number
  z: number
  y?: number
  yaw?: number
  poseId?: string
  /** 座る家具（このプリセットの objects の何番目か）。座面の高さ・位置・向き・脚の角度を自動で合わせる */
  sitOn?: number
}

export type StudioScenePreset = {
  id: string
  label: MessageDescriptor
  icon: string
  /** 背景のレイヤーに入れるプロンプト */
  prompt: string
  floorColor: string
  backgroundColor: string
  objects: PresetObject[]
  people: PresetPerson[]
  camera: Partial<StudioCamera>
}

/** 部屋の奥と左の壁（窓 2 枚＋壁） */
const roomWalls = (withWindow: boolean): PresetObject[] => [
  { objectId: withWindow ? "window" : "wall", x: -1, z: -2.2 },
  { objectId: "wall", x: 1, z: -2.2 },
  { objectId: withWindow ? "window" : "wall", x: -2.6, z: -1.2, rotationY: 90 },
  { objectId: "wall", x: -2.6, z: 0.8, rotationY: 90 },
]

export const studioScenePresets: StudioScenePreset[] = [
  {
    id: "empty",
    label: msg`何もない`,
    icon: "⬜",
    prompt: "",
    floorColor: "#3a4152",
    backgroundColor: "#1f2430",
    objects: [],
    people: [{ x: 0, z: 0 }],
    camera: {},
  },
  {
    id: "classroom",
    label: msg`教室`,
    icon: "🏫",
    prompt: "classroom, indoors, school desk, window",
    floorColor: "#9c7a55",
    backgroundColor: "#d9d4c7",
    objects: [
      ...roomWalls(true),
      // 机はカメラに向け、椅子は机の奥（人物がカメラの方を向いて座る向き = 椅子の正面が +z）
      { objectId: "desk", x: -1.2, z: -0.25 },
      { objectId: "chair", x: -1.2, z: -1.0 },
      { objectId: "desk", x: 1.2, z: -0.25 },
      { objectId: "chair", x: 1.2, z: -1.0 },
      { objectId: "desk", x: -1.2, z: -1.6 },
      { objectId: "chair", x: -1.2, z: -2.0 },
      { objectId: "desk", x: 1.2, z: -1.6 },
      { objectId: "bookcase", x: 2.0, z: -2.0 },
    ],
    people: [{ x: 0, z: 0.3, sitOn: 5 }],
    camera: {
      azimuth: 12,
      elevation: 6,
      distance: 3.4,
      target: { x: -1.0, y: 0.75, z: -0.8 },
    },
  },
  {
    id: "bedroom",
    label: msg`寝室`,
    icon: "🛏️",
    prompt: "bedroom, indoors, bed, window, curtains",
    floorColor: "#b49a7d",
    backgroundColor: "#e6dccd",
    objects: [
      ...roomWalls(true),
      { objectId: "bed", x: -1.2, z: -1.1 },
      { objectId: "side-table", x: -2.1, z: -1.9 },
      { objectId: "lamp-table", x: -2.1, z: -1.9, y: 0.55 },
      { objectId: "rug", x: 0.4, z: 0.2 },
      { objectId: "potted-plant", x: 1.6, z: -1.8 },
      { objectId: "curtain", x: -1.75, z: -2.1 },
    ],
    // ベッドの足側の縁に腰かける
    people: [{ x: 0, z: 0, sitOn: 4 }],
    camera: {
      azimuth: 25,
      elevation: 10,
      distance: 3.6,
      target: { x: -1.0, y: 0.7, z: -0.5 },
    },
  },
  {
    id: "cafe",
    label: msg`カフェ`,
    icon: "☕",
    prompt: "cafe, indoors, table, cup, plant",
    floorColor: "#6e5038",
    backgroundColor: "#cdb79e",
    objects: [
      ...roomWalls(true),
      { objectId: "table-round", x: 0.3, z: -0.3 },
      { objectId: "chair", x: 0.3, z: -1.1 },
      { objectId: "cup", x: 0.2, z: -0.2, y: 0.72 },
      { objectId: "table-round", x: -1.5, z: -1.4 },
      // こちらは奥のテーブルに向けて（正面が -z）
      { objectId: "chair", x: -1.5, z: -0.75, rotationY: 180 },
      { objectId: "potted-plant", x: 1.9, z: -1.9 },
      { objectId: "lamp-floor", x: -2.2, z: -1.9 },
    ],
    people: [{ x: 0.3, z: -0.8, sitOn: 5 }],
    camera: {
      azimuth: 10,
      elevation: 8,
      distance: 3.4,
      target: { x: 0.2, y: 0.7, z: -0.6 },
    },
  },
  {
    id: "living",
    label: msg`リビング`,
    icon: "🛋️",
    prompt: "living room, indoors, sofa, rug",
    floorColor: "#a88a6a",
    backgroundColor: "#e8e1d6",
    objects: [
      ...roomWalls(false),
      { objectId: "sofa", x: 0, z: -1.6 },
      { objectId: "rug", x: 0, z: -0.4 },
      { objectId: "side-table", x: 0, z: -0.5 },
      { objectId: "lamp-floor", x: 1.4, z: -1.8 },
      { objectId: "potted-plant", x: -1.6, z: -1.8 },
      { objectId: "tv", x: -2.4, z: -0.4, y: 0.6, rotationY: 90 },
    ],
    people: [{ x: 0, z: -1.45, sitOn: 4 }],
    camera: { azimuth: 0, elevation: 12, distance: 4 },
  },
  {
    id: "park",
    label: msg`公園`,
    icon: "🌳",
    prompt: "outdoors, park, tree, grass, sky",
    floorColor: "#5f8a4a",
    backgroundColor: "#a9cdea",
    objects: [
      { objectId: "tree", x: -2.2, z: -2.5 },
      { objectId: "tree", x: 2.6, z: -3.5 },
      { objectId: "bush", x: 1.4, z: -1.6 },
      { objectId: "rock", x: -1.3, z: -0.9 },
      { objectId: "flower", x: 0.8, z: -0.6 },
      { objectId: "flower", x: 1.1, z: -0.9 },
    ],
    people: [{ x: 0, z: 0, yaw: 0, poseId: "wave" }],
    camera: { azimuth: 15, elevation: 4 },
  },
]

/**
 * プリセットからシーンを作る
 */
export const createSceneFromPreset = (
  preset: StudioScenePreset,
  translate: StudioTranslate,
): StudioScene => {
  let scene: StudioScene = {
    version: 1,
    layers: [],
    selectedId: null,
    camera: { ...createDefaultCamera(), ...preset.camera, fov: toFov(50) },
    grid: createDefaultGrid(),
    floorColor: preset.floorColor,
    presetId: preset.id,
  }
  scene = addLayer(
    scene,
    createBackgroundLayer({
      name: translate(msg`背景`),
      color: preset.backgroundColor,
      prompt: preset.prompt,
    }),
  )
  const objectLayers: (StudioObjectLayer | null)[] = []
  for (const item of preset.objects) {
    const object = findStudioObject(item.objectId)
    if (object === null) {
      objectLayers.push(null)
      continue
    }
    const layer = createObjectLayer({
      name: translate(object.label),
      objectId: object.id,
      position: { x: item.x, y: item.y ?? 0, z: item.z },
      rotationY: item.rotationY ?? 0,
      // シーンの言葉は背景のプロンプトに入れてあるので、家具ごとには足さない
      prompt: "",
    })
    objectLayers.push(layer)
    scene = addLayer(scene, layer)
  }
  preset.people.forEach((item, index) => {
    let person = createPersonLayer({
      name: `${translate(msg`人物`)} ${index + 1}`,
      position: { x: item.x, y: item.y ?? 0, z: item.z },
      yaw: item.yaw ?? 0,
      pose: findPose(
        item.poseId ?? (item.sitOn !== undefined ? "chair" : "stand"),
      ),
      // 目・髪の無いデッサン人形（見た目は言葉で指定する）
      characterId: "doll",
      height: studioDollHeights.doll,
      body: createStandardBody(),
      gender: "girl",
    })
    const seat = item.sitOn !== undefined ? objectLayers[item.sitOn] : null
    const fit = seat ? fitSeatedPerson(person, seat) : null
    if (fit !== null) person = applySeatedFit(person, fit)
    scene = addLayer(scene, person)
  })
  return scene
}
