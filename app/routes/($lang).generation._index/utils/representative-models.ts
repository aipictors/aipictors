import type { ModelGenre } from "~/lib/model-genre"

/**
 * 「イラスト」「リアル」「セミリアル」ボタンで選ぶ代表モデルとおすすめ設定
 * 代表モデルを入れ替えるときはこのファイルだけ直す（新しいモデルを登録したら先頭に足す）
 */

export type RepresentativeGenre = Extract<
  ModelGenre,
  | "illustration"
  | "semi-real"
  | "real"
  | "background"
  | "r18-illustration"
  | "r18-real"
>

/** ボタンの並び順。R18 の 2 つは R18 表示の人にだけ出す */
export const REPRESENTATIVE_GENRES: RepresentativeGenre[] = [
  "illustration",
  "semi-real",
  "real",
  "background",
  "r18-illustration",
  "r18-real",
]

export type RepresentativeSettings = {
  /** 例: SD3_832_1216（モデルの種類に合うサイズ） */
  sizeType: string
  sampler: string
  scheduler: string | null
  steps: number
  scale: number
  clipSkip: number
  /** null ならモデルの種類ごとの既定の VAE */
  vae: string | null
  /** 「おすすめのプロンプトも使う」で先頭に足す品質タグ（ボタンを押しただけでは入れない） */
  qualityPrompt: string
  /** 「おすすめのプロンプトも使う」でネガティブに入れる */
  negativePrompt: string
}

export type RepresentativeModel = {
  /** モデルごとの設定（ファイル名の先頭が合うもの）。なければ settings */
  settingsByName?: Record<string, RepresentativeSettings>
  /** 公式モデルのファイル名の先頭（拡張子・ハッシュは除く）。上から順に、登録されている最初のものを使う */
  modelNames: string[]
  settings: RepresentativeSettings
}

const sdxlIllustriousSettings: RepresentativeSettings = {
  sizeType: "SD3_832_1216",
  sampler: "Euler a",
  scheduler: null,
  steps: 28,
  scale: 5,
  clipSkip: 2,
  vae: null,
  qualityPrompt: "masterpiece, best quality, amazing quality, very aesthetic",
  // 全年齢向けなので nsfw も入れる（R18 のジャンルは下の r18 設定で外す）
  negativePrompt:
    "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark",
}

const sdxlRealSettings: RepresentativeSettings = {
  sizeType: "SD3_832_1216",
  sampler: "DPM++ 2M",
  scheduler: "Karras",
  steps: 30,
  scale: 5,
  clipSkip: 1,
  vae: null,
  qualityPrompt:
    "photorealistic, best quality, detailed skin, natural lighting",
  negativePrompt:
    "nsfw, worst quality, low quality, cartoon, anime, illustration, watermark",
}

const sd1SemiRealSettings: RepresentativeSettings = {
  sizeType: "SD1_512_768",
  sampler: "DPM++ 2M",
  scheduler: "Karras",
  steps: 25,
  scale: 7,
  clipSkip: 2,
  vae: null,
  qualityPrompt: "masterpiece, best quality, extremely detailed",
  negativePrompt:
    "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark",
}

/** beret mix Real: Illustrious 系なのでイラスト系の品質タグ + photorealistic で試験済み */
const beretMixRealSettings: RepresentativeSettings = {
  ...sdxlIllustriousSettings,
  qualityPrompt:
    "masterpiece, best quality, amazing quality, very aesthetic, photorealistic",
  negativePrompt:
    "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark, cartoon, anime, illustration",
}

const sdxlSemiRealSettings: RepresentativeSettings = {
  ...sdxlIllustriousSettings,
  qualityPrompt:
    "masterpiece, best quality, amazing quality, very aesthetic, semi-realistic",
  negativePrompt:
    "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark",
}

const sd1BackgroundSettings: RepresentativeSettings = {
  sizeType: "SD1_768_512",
  sampler: "DPM++ 2M",
  scheduler: "Karras",
  steps: 25,
  scale: 7,
  clipSkip: 1,
  vae: null,
  qualityPrompt: "masterpiece, best quality, scenery, no humans, detailed",
  negativePrompt: "nsfw, person, worst quality, low quality, watermark, text",
}

const r18IllustrationSettings: RepresentativeSettings = {
  ...sdxlIllustriousSettings,
  negativePrompt:
    "worst quality, low quality, bad anatomy, bad hands, watermark",
}

const r18RealSettings: RepresentativeSettings = {
  ...sdxlIllustriousSettings,
  qualityPrompt:
    "masterpiece, best quality, amazing quality, very aesthetic, photorealistic",
  negativePrompt:
    "worst quality, low quality, bad anatomy, bad hands, watermark",
}

export const REPRESENTATIVE_MODELS: Record<
  RepresentativeGenre,
  RepresentativeModel
> = {
  illustration: {
    modelNames: [
      "pieBlueberry_v2",
      "visionaryIllustrious_v3",
      "oneObsession_15Noobai",
    ],
    settings: sdxlIllustriousSettings,
  },
  real: {
    // アジア系のかわいい感じ・2026-11 公開の Illustrious 系リアル（Civitai で評価・DL とも上位）
    modelNames: [
      "beretMixReal_v120VAE",
      "cyberRealisticXL_v10",
      "fudukiMix_v20",
    ],
    settingsByName: { beretMixReal_v120VAE: beretMixRealSettings },
    settings: sdxlRealSettings,
  },
  "semi-real": {
    modelNames: [
      "semiRealMM_v5",
      "realcartoon3d_v14",
      "hotarubreedTypeASemi_v10",
    ],
    settings: sdxlSemiRealSettings,
  },
  background: {
    modelNames: ["cheeseDaddysLandscapes_35FP16", "ChineseLandscapeArt_v10"],
    settings: sd1BackgroundSettings,
  },
  "r18-illustration": {
    modelNames: [
      "unholyDesireMix_v9",
      "oneObsession_15Noobai",
      "visionaryIllustrious_v3",
    ],
    settings: r18IllustrationSettings,
  },
  "r18-real": {
    modelNames: [
      "cyberIllustrious_v12",
      "beretMixReal_v120VAE",
      "fudukiMix_v20",
    ],
    settings: r18RealSettings,
  },
}

/**
 * 代表モデルを今登録されている公式モデルから探す
 */
export const findRepresentativeModel = <
  T extends { id: string; name: string; type: string },
>(
  genre: RepresentativeGenre,
  imageModels: T[],
): T | null => {
  for (const modelName of REPRESENTATIVE_MODELS[genre].modelNames) {
    const found = imageModels.find((model) => model.name.startsWith(modelName))
    if (found) return found
  }
  return null
}

/**
 * 選んだ代表モデルに合うおすすめ設定
 */
export const settingsForRepresentative = (
  genre: RepresentativeGenre,
  modelName: string,
): RepresentativeSettings => {
  const entry = REPRESENTATIVE_MODELS[genre]
  const key = Object.keys(entry.settingsByName ?? {}).find((name) =>
    modelName.startsWith(name),
  )
  return key && entry.settingsByName
    ? entry.settingsByName[key]
    : entry.settings
}
