import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

/**
 * ノイズ法: 通常の生成の下地に、運営が用意したノイズ画像を使う（生成サーバーへは img2img として送る）。
 * 描き込み・陰影が増え、ノイズの色や形で雰囲気・構図が変わる。料金・枚数は通常の生成と同じ。
 * 種類の ID は aipictors-system の lib/generation-noise.ts・生成ワーカーの noise-init.ts と同じ
 */
export const GENERATION_NOISE_PRESET_IDS = [
  "color",
  "mono",
  "bright",
  "dark",
  "warm",
  "cool",
  "clouds",
  "coarse",
] as const

export type GenerationNoisePresetId =
  (typeof GENERATION_NOISE_PRESET_IDS)[number]

const ASSET_BASE_URL = "https://assets.aipictors.com/generation/noise"

/** 同じプロンプト・Seed（SDXL、強さ 0.78）で作った見本 */
export const toGenerationNoiseSampleUrl = (
  preset: GenerationNoisePresetId | "none",
) => `${ASSET_BASE_URL}/samples/${preset}.webp`

/** ノイズ画像の一部を拡大したもの（どんなノイズかひと目で分かるように） */
export const toGenerationNoiseThumbUrl = (preset: GenerationNoisePresetId) =>
  `${ASSET_BASE_URL}/thumbs/${preset}.webp`

/** 変化の強さ（img2img の denoising_strength）。小さいほどノイズの影響が強い */
export const GENERATION_NOISE_STRENGTH_MIN = 0.5
export const GENERATION_NOISE_STRENGTH_MAX = 0.95
export const GENERATION_NOISE_DEFAULT_STRENGTH = 0.78

export const GENERATION_NOISE_STRENGTH_PRESETS = [
  { key: "strong", value: 0.68 },
  { key: "normal", value: GENERATION_NOISE_DEFAULT_STRENGTH },
  { key: "light", value: 0.88 },
] as const

export const isGenerationNoisePresetId = (
  value: unknown,
): value is GenerationNoisePresetId =>
  typeof value === "string" &&
  (GENERATION_NOISE_PRESET_IDS as readonly string[]).includes(value)

export const clampGenerationNoiseStrength = (value: number) =>
  Math.min(
    GENERATION_NOISE_STRENGTH_MAX,
    Math.max(GENERATION_NOISE_STRENGTH_MIN, Math.round(value * 100) / 100),
  )

/**
 * ノイズ法を使えるモデルか。SDXL 系だけ（SD1.5 は元より大きく作る仕組みでノイズが模様のまま残り構図が崩れる。
 * Z-Image などの DiT 系・FLUX・Gemini は試していない）
 */
export const isGenerationNoiseSupportedModel = (props: {
  modelType: string | null | undefined
  modelName?: string | null
}): boolean => {
  if (props.modelType !== "SDXL") return false
  return findDitModelLabel(props.modelName) === null
}

/**
 * 生成の入力に足すノイズ法の項目。使えないとき（未選択・モデルが対応していない・画像から生成）は空
 */
export const toGenerationNoiseInput = (props: {
  preset: GenerationNoisePresetId | null
  strength: number
  generationType: string
  modelType: string | null | undefined
  modelName?: string | null
}): { noisePreset?: string; noiseStrength?: number } => {
  if (props.preset === null) return {}
  if (props.generationType !== "TEXT_TO_IMAGE") return {}
  if (!isGenerationNoiseSupportedModel(props)) return {}
  return {
    noisePreset: props.preset,
    noiseStrength: clampGenerationNoiseStrength(props.strength),
  }
}

/**
 * 履歴の設定を再利用するときのノイズ法。履歴にノイズ法があればその種類と強さ、
 * ノイズ法を使えるモデルの通常の生成で使っていなければ「なし」。
 * それ以外（ノイズ法の項目がない古い履歴・使えないモデル・画像から生成）は今の選択のまま（null を返す）
 */
export const toRestoredGenerationNoise = (task: {
  noisePreset?: string | null
  noiseStrength?: number | null
  generationType?: string | null
  model?: { name?: string | null; type?: string | null } | null
}): { preset: GenerationNoisePresetId | null; strength?: number } | null => {
  if (!("noisePreset" in task)) return null
  if (isGenerationNoisePresetId(task.noisePreset)) {
    return {
      preset: task.noisePreset,
      strength:
        typeof task.noiseStrength === "number" &&
        Number.isFinite(task.noiseStrength)
          ? clampGenerationNoiseStrength(task.noiseStrength)
          : GENERATION_NOISE_DEFAULT_STRENGTH,
    }
  }
  if (task.generationType && task.generationType !== "TEXT_TO_IMAGE") {
    return null
  }
  if (
    !isGenerationNoiseSupportedModel({
      modelType: task.model?.type,
      modelName: task.model?.name,
    })
  ) {
    return null
  }
  return { preset: null }
}
