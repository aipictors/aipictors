import { msg } from "@lingui/core/macro"
import type { MessageDescriptor } from "@lingui/core"
import type {
  PhotoInpaintOptions,
  PhotoCompositeSizeType,
  PhotoPlacement,
} from "~/routes/($lang).generation._index/utils/photo-composite"

/**
 * 「写真に合成」の素材（実写の背景）とシチュエーションのプリセット。
 * 素材は Aipictors の代表リアルモデル（CyberRealistic XL）で作った、人物なし・ロゴなしの写真風の背景。
 * 押すだけで 写真・立ち位置・プロンプト・モデルが全部入る
 */

export type PhotoCompositePreset = {
  id: string
  label: MessageDescriptor
  /** キャラ側のプロンプト（英語タグ）。素材の光の指定はあとから足される */
  prompt: string
}

export type PhotoCompositeMaterial = {
  id: string
  title: MessageDescriptor
  sizeType: PhotoCompositeSizeType
  /** キャラを置く初期の位置・大きさ */
  placement: PhotoPlacement
  /** 素材の光・場所に合わせた指定（プロンプトの後ろに足す） */
  scene: string
  /** 描き直しの強さと塗りの種類。明るく平らな素材（砂浜・窓際）は、もとの画像に引きずられないよう強めにする */
  inpaint?: {
    fill: string
    denoise: number
    /** マスクの縁のぼかし・余白（生成ワーカーへ渡す。無ければ既定値） */
    options?: PhotoInpaintOptions
  }
  presets: PhotoCompositePreset[]
}

const ASSET_BASE_URL = "https://assets.aipictors.com/photo-composite"

export const toPhotoCompositePhotoUrl = (materialId: string) =>
  `${ASSET_BASE_URL}/bg/${materialId}.webp`

/** 同じ素材・プリセットで実際に作った見本（512px） */
export const toPhotoCompositeSampleUrl = (
  materialId: string,
  presetIndex: number,
) => `${ASSET_BASE_URL}/sample/${materialId}-${presetIndex + 1}.webp`

/** すべてのプリセットに共通するキャラの下地 */
export const photoCompositeBasePrompt =
  "masterpiece, best quality, 1girl, solo, anime style, cel shading, full body, shadow on the floor"

export const photoCompositeNegativePrompt =
  "lowres, bad anatomy, bad hands, worst quality, low quality, blurry, text, watermark, nsfw, photorealistic face, 3d, realistic skin, floating, multiple girls"

/** 素材で使う絵のモデル（上から順に、いま登録されているものを使う） */
export const photoCompositeModelNames = [
  "zukiAnimeILL_v50",
  "visionaryIllustrious_v3",
  "oneObsession_15Noobai",
]

/** 既定のキャラ（見本と同じ女の子）。見た目だけを書き、服・ポーズ・持ち物はシチュエーション側が持つ */
export const defaultPhotoCharacterPrompt =
  "dark navy blue hair, short bob cut, blue eyes"

export const defaultPhotoCharacterThumbnailUrl = `${ASSET_BASE_URL}/character/default.webp`

/**
 * 背景（素材の場所の指定）・キャラ（見た目）・シチュエーション（服・動作・持ち物）を足して 1 つのプロンプトにする。
 * characterPrompt が空なら既定のキャラ
 */
export const toPhotoCompositePrompt = (
  material: PhotoCompositeMaterial,
  preset: PhotoCompositePreset,
  characterPrompt: string = defaultPhotoCharacterPrompt,
) =>
  [
    photoCompositeBasePrompt,
    characterPrompt.trim() === ""
      ? defaultPhotoCharacterPrompt
      : characterPrompt.trim(),
    preset.prompt,
    material.scene,
  ].join(", ")

/** 全素材・自分の写真に共通の描き直しの指定（余白は 0 のまま。頭が切れるため）。マスクはスリムな人型を少し膨らませてぼかす */
export const photoCompositeInpaint: {
  fill: string
  denoise: number
  options: PhotoInpaintOptions
} = { fill: "1", denoise: 0.85, options: { maskBlur: 12 } }

export const photoCompositeMaterials: PhotoCompositeMaterial[] = [
  {
    id: "conv",
    title: msg`コンビニの店内`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.5, cy: 0.97, h: 0.78 },
    scene: "standing in a convenience store aisle, bright indoor lighting",
    presets: [
      {
        id: "pick",
        label: msg`商品を手に取って棚を見ている`,
        prompt:
          "school uniform, holding a snack package, looking at shelf, from front",
      },
      {
        id: "bag",
        label: msg`レジ袋を持っている`,
        prompt: "hoodie, casual clothes, holding a plastic shopping bag, smile",
      },
      {
        id: "drink",
        label: msg`飲み物を選んでいる`,
        prompt: "white blouse, looking at drinks on the shelf, hand on chin",
      },
    ],
  },
  {
    id: "station",
    title: msg`駅のホーム`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.5, cy: 0.96, h: 0.72 },
    scene: "standing on a train platform, afternoon sunlight",
    presets: [
      {
        id: "ticket",
        label: msg`切符を持って立っている`,
        prompt:
          "school uniform, holding a ticket, waiting, looking at viewer, slight smile",
      },
      {
        id: "suitcase",
        label: msg`スーツケースを引いている`,
        prompt: "jacket, long skirt, pulling a suitcase, travel",
      },
    ],
  },
  {
    id: "rain",
    title: msg`雨の街角`,
    sizeType: "SD3_832_1216",
    placement: { cx: 0.5, cy: 0.93, h: 0.55 },
    scene: "standing on a wet street, rainy dusk, reflections on the ground",
    presets: [
      {
        id: "umbrella",
        label: msg`透明な傘をさしている`,
        prompt:
          "raincoat, holding a transparent umbrella, rain, looking at viewer",
      },
      {
        id: "look-up",
        label: msg`傘をたたんで空を見上げている`,
        prompt:
          "raincoat, holding a closed umbrella, looking up at the sky, rain",
      },
    ],
  },
  {
    id: "cafe",
    title: msg`カフェ`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.42, cy: 0.98, h: 0.8 },
    scene: "standing in a cozy cafe, warm indoor light",
    presets: [
      {
        id: "coffee",
        label: msg`コーヒーカップを持っている`,
        prompt: "sweater, holding a coffee cup with both hands, gentle smile",
      },
    ],
  },
  {
    id: "park",
    title: msg`公園`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.42, cy: 0.96, h: 0.72 },
    scene: "standing on a park path, sunlight through the trees",
    presets: [
      {
        id: "basket",
        label: msg`ピクニックのバスケットを持っている`,
        prompt: "white dress, straw hat, holding a picnic basket, smile",
      },
      {
        id: "wave",
        label: msg`手を振っている`,
        prompt: "casual clothes, waving hand, looking at viewer, smile",
      },
    ],
  },
  {
    id: "class",
    title: msg`教室`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.5, cy: 0.98, h: 0.75 },
    scene: "standing in a classroom aisle, afternoon window light",
    presets: [
      {
        id: "books",
        label: msg`本を抱えている`,
        prompt: "school uniform, hugging books against chest, smile",
      },
      {
        id: "bag",
        label: msg`カバンを持って立っている`,
        prompt: "school uniform, holding a school bag, looking at viewer",
      },
    ],
  },
  {
    id: "night",
    title: msg`夜の街`,
    sizeType: "SD3_832_1216",
    placement: { cx: 0.5, cy: 0.95, h: 0.5 },
    scene: "standing on a city street at night, glowing lights, rim light",
    presets: [
      {
        id: "walk",
        label: msg`ポケットに手を入れて歩いている`,
        prompt: "hoodie, hands in pockets, walking, looking at viewer",
      },
      {
        id: "phone",
        label: msg`スマホを見ている`,
        prompt: "jacket, looking at a smartphone",
      },
    ],
  },
  {
    id: "beach",
    title: msg`海辺`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.4, cy: 0.96, h: 0.78 },
    scene: "standing on a sandy beach, sunset glow",
    presets: [
      {
        id: "hat",
        label: msg`麦わら帽子で海を見ている`,
        prompt: "white sundress, straw hat, looking at the ocean, wind",
      },
      {
        id: "sandals",
        label: msg`サンダルを持って歩いている`,
        prompt: "white shirt, shorts, holding sandals, barefoot, smile",
      },
    ],
  },
  {
    id: "shrine",
    title: msg`神社`,
    sizeType: "SD3_832_1216",
    placement: { cx: 0.55, cy: 0.95, h: 0.62 },
    scene: "standing on stone steps of a shrine, dappled daylight",
    presets: [
      {
        id: "yukata",
        label: msg`浴衣でお参りに来た`,
        prompt: "yukata, looking at viewer, smile",
      },
      {
        id: "charm",
        label: msg`お守りを持っている`,
        prompt: "kimono, holding an omamori charm, gentle smile",
      },
    ],
  },
  {
    id: "book",
    title: msg`本屋`,
    sizeType: "SD3_832_1216",
    placement: { cx: 0.5, cy: 0.97, h: 0.55 },
    scene: "standing in a bookstore aisle, warm indoor light",
    presets: [
      {
        id: "read",
        label: msg`本を選んで読んでいる`,
        prompt: "sweater, holding an open book, reading",
      },
      {
        id: "hug",
        label: msg`本を抱えている`,
        prompt: "cardigan, hugging books, smile, looking at viewer",
      },
    ],
  },
  {
    id: "slope",
    title: msg`夕焼けの坂道`,
    sizeType: "SD3_1216_832",
    placement: { cx: 0.5, cy: 0.97, h: 0.6 },
    scene: "standing on a quiet road, sunset, orange light",
    presets: [
      {
        id: "look-back",
        label: msg`振り返っている`,
        prompt: "school uniform, looking back, wind",
      },
      {
        id: "home",
        label: msg`カバンを持って帰り道`,
        prompt: "school uniform, holding a school bag, walking home",
      },
    ],
  },
]

export const findPhotoCompositeMaterial = (id: string | null) =>
  photoCompositeMaterials.find((material) => material.id === id) ?? null
