import type { ModelGenre } from "~/lib/model-genre"

/**
 * 「イラスト」「リアル」「セミリアル」ボタンで選ぶ代表モデルとおすすめ設定
 * 代表モデルを入れ替えるときはこのファイルだけ直す（新しいモデルを登録したら先頭に足す）
 */

export type RepresentativeGenre = Extract<
  ModelGenre,
  "illustration" | "semi-real" | "real"
>

export const REPRESENTATIVE_GENRES: RepresentativeGenre[] = [
  "illustration",
  "real",
  "semi-real",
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
  /** プロンプトの先頭に足す品質タグ（すでにあるタグは足さない） */
  qualityPrompt: string
  /** ネガティブプロンプトの後ろに足す */
  negativePrompt: string
}

export type RepresentativeModel = {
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
  negativePrompt:
    "worst quality, low quality, bad anatomy, bad hands, watermark",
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
    "worst quality, low quality, cartoon, anime, illustration, watermark",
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
    "worst quality, low quality, bad anatomy, bad hands, watermark",
}

export const REPRESENTATIVE_MODELS: Record<
  RepresentativeGenre,
  RepresentativeModel
> = {
  illustration: {
    modelNames: ["visionaryIllustrious_v3", "oneObsession_15Noobai"],
    settings: sdxlIllustriousSettings,
  },
  real: {
    modelNames: ["beretMixReal_v120VAE", "fudukiMix_v20"],
    settings: sdxlRealSettings,
  },
  "semi-real": {
    modelNames: ["realcartoon3d_v14", "hotarubreedTypeASemi_v10"],
    settings: sd1SemiRealSettings,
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
