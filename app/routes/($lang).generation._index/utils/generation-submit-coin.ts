import { msg } from "@lingui/core/macro"
import { generationPixelsPerCoinUnit } from "~/routes/($lang).generation._index/types/generation-size"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

const standardImageGenerationCoinCost = 10
const imageEditGenerationCoinCost = 50
const geminiNanoBananaCoinCost = 50
const geminiNanoBanana2CoinCost = 100
const fluxSchnellCoinCost = 30
const fluxProCoinCost = 50
/**
 * MOSS Image 系（公式の MOSS Image・みんなのモデルの MOSS）は 1 枚 6 倍（60 コイン）
 * （サーバーの lib/image-generation-coins.ts の mossImageGenerationCoinMultiplier と同じ。2026-12-06 に 3 → 6）
 */
export const mossImageGenerationCoinMultiplier = 6

/**
 * MOSS Image 系か。みんなのモデルのチェックポイントを選んでいるときはそのベースモデル
 * （userCheckpointBaseModel。公式モデルのときは null / undefined）で、公式モデルは名前で見る
 */
export const isMossCoinModel = (props: {
  modelName: string | null | undefined
  userCheckpointBaseModel?: string | null
}) => {
  if (props.userCheckpointBaseModel) {
    return props.userCheckpointBaseModel === "MOSS"
  }
  const label = findDitModelLabel(props.modelName)
  return label === "MOSS Image" || label === "Jib Mix Moss"
}

/**
 * モデルごとの 1 枚の倍率。1 枚にかかる生成時間に合わせる（サーバーの getGenerationModelCoinMultiplier と同じ）
 * - SD1.5・SDXL 系（約 10〜25 秒）: 1 倍（10 コイン）
 * - Jib Mix Moss（約 45 秒）: 2 倍（20 コイン）
 * - Z-Image Turbo（約 80 秒）: 3 倍（30 コイン）
 * - MOSS Image（約 160 秒）・みんなのモデルの MOSS（約 175 秒）: 6 倍（60 コイン）
 */
export const getGenerationModelCoinMultiplier = (props: {
  modelName: string | null | undefined
  userCheckpointBaseModel?: string | null
}) => {
  if (props.userCheckpointBaseModel) {
    return props.userCheckpointBaseModel === "MOSS"
      ? mossImageGenerationCoinMultiplier
      : 1
  }
  const label = findDitModelLabel(props.modelName)
  if (label === "MOSS Image") return mossImageGenerationCoinMultiplier
  if (label === "Z-Image Turbo") return 3
  if (label === "Jib Mix Moss") return 2
  return 1
}

/** 今までの値段のままで使えるステップ数（サーバーの standardImageGenerationSteps と同じ） */
export const standardGenerationSteps = 30
/** Flux のステップ数の上限（サーバーの Flux の依頼は 30 まで） */
export const fluxMaxGenerationSteps = 30

const toCoinModelBaseName = (modelName: string) =>
  (modelName.trim().split("/").pop() ?? "")
    .replace(/\s*\[[0-9a-f]{8,64}\]$/i, "")
    .replace(/\.(safetensors|ckpt)$/i, "")

/**
 * ステップ数の倍率（サーバーの getGenerationStepsCoinMultiplier と同じ）。
 * 30 までは 1 倍、超えた分は生成時間に合わせて増やす（40 段 = 4/3 倍、50 段 = 5/3 倍）。
 * 生成サーバーが決まった段数で回すモデル（Z-Image Turbo・Jib Mix Moss など）は 1 倍、公式の MOSS Image は 40 段まで
 */
export const getGenerationStepsCoinMultiplier = (props: {
  modelName: string | null | undefined
  userCheckpointBaseModel?: string | null
  steps: number | null | undefined
}) => {
  if (typeof props.steps !== "number" || !Number.isFinite(props.steps)) return 1
  let steps = Math.min(50, Math.max(1, Math.floor(props.steps)))
  if (!props.userCheckpointBaseModel) {
    const name = toCoinModelBaseName(props.modelName ?? "")
    if (
      /^(z[_-]?image[_-]?turbo|cyberrealistic[_-]zit.*|krea2.*|moss[_-]jibmix.*|anima[_-]turbo)$/i.test(
        name,
      )
    ) {
      return 1
    }
    if (/^moss[_-]image$/i.test(name)) steps = Math.min(40, steps)
  }
  return Math.max(1, steps / standardGenerationSteps)
}

/**
 * 1 枚のコインにステップ数の倍率を掛ける（サーバーと同じく小さい桁で丸めてから切り上げ）
 */
const applyStepsCoinMultiplier = (coin: number, multiplier: number) =>
  Math.ceil(Math.round(coin * multiplier * 1000) / 1000)

export type CoinSummaryResponse = {
  error: string | null
  data: {
    freeBalance: number
    premiumBalance: number
    totalBalance: number
    granted: boolean
    grantedFreeCoins: number
    grantedPremiumCoins: number
  } | null
}

export const normalizeCoinSummary = (
  summary: CoinSummaryResponse["data"],
): CoinSummaryResponse["data"] => {
  if (summary === null) {
    return null
  }

  const freeBalance = Math.max(0, summary.freeBalance ?? 0)
  const premiumBalance = Math.max(0, summary.premiumBalance ?? 0)

  return {
    ...summary,
    freeBalance,
    premiumBalance,
    totalBalance: Math.max(0, freeBalance + premiumBalance),
  }
}

/**
 * 生成に使えるコイン（「生成にプレミアムコインを使わない」設定ならフリーコインだけ）
 */
export const toGenerationCoinBalance = (
  summary: { freeBalance: number; totalBalance: number },
  isPremiumCoinGenerationDisabled: boolean,
) => {
  return isPremiumCoinGenerationDisabled
    ? summary.freeBalance
    : summary.totalBalance
}

export const PREMIUM_COIN_GENERATION_DISABLED_SHORTAGE_MESSAGE = msg`フリーコインが足りません（設定でプレミアムコインを生成に使わないようにしています）。設定 > コイン で変えられます。`

/**
 * 大きいサイズの倍率（1.6 メガピクセルごとに 1 倍。サーバーの getImageGenerationSizeMultiplier と同じ）
 * 依頼に載る幅・高さで数える（SD1 の 1.5 倍の補助は含めない）
 */
export const getGenerationSizeMultiplier = (sizeType?: string) => {
  if (!sizeType) return 1
  const parts = sizeType.split("_")
  const pixels = Number.parseInt(parts[1], 10) * Number.parseInt(parts[2], 10)
  if (!Number.isFinite(pixels)) return 1
  return Math.max(1, Math.ceil(pixels / generationPixelsPerCoinUnit))
}

/**
 * まとめて生成するときの 2 枚目以降の割合（2 割引。サーバーの batchExtraImageCoinRate と同じ）
 * モデルの読み込みは 1 回で、2 枚目以降は同じバッチで作るので軽い
 */
export const batchExtraImageCoinRate = 0.8

/**
 * 2 枚目以降の割引があるか（画像生成のモデル。Gemini・Flux は 1 枚ずつ別の依頼なので割引しない）
 */
export const isBatchCoinDiscountModel = (props: {
  modelKey: string
  modelType: string | null
}) => {
  const key = props.modelKey.toLowerCase()
  if (key === "flux.1 pro" || key === "flux.1 schnell") return false
  return props.modelType !== "GEMINI" && !key.includes("gemini")
}

/**
 * 1 回の依頼のコイン（1 枚目は通常、2 枚目以降は 2 割引。サーバーの getBatchImageGenerationCoinCost と同じ）
 * 例: 10 コインのモデルの 4 枚 = 10 + 8 × 3 = 34
 */
export const calcBatchGenerationCoinCost = (props: {
  perImageCoinCost: number
  imagesPerRequest: number
  isDiscount?: boolean
}) => {
  const count = Math.max(1, Math.floor(props.imagesPerRequest))
  if (props.isDiscount === false) return props.perImageCoinCost * count
  const extra = Math.round(props.perImageCoinCost * batchExtraImageCoinRate)
  return props.perImageCoinCost + extra * (count - 1)
}

/**
 * モデルごとの 1 枚のコイン（高解像度は 2 倍）
 */
export const calcGenerationModelCoinCost = (props: {
  modelKey: string
  modelType: string | null
  generationType: "IMAGE_TO_IMAGE" | "INPAINTING" | "TEXT_TO_IMAGE"
  upscaleSize: number | null
  sizeType?: string
  userCheckpointBaseModel?: string | null
  /** ステップ数（31 以上はコインが増える）。省略は 30 以下と同じ */
  steps?: number | null
}) => {
  const sizeMultiplier = getGenerationSizeMultiplier(props.sizeType)
  const stepsMultiplier = getGenerationStepsCoinMultiplier({
    modelName: props.modelKey,
    userCheckpointBaseModel: props.userCheckpointBaseModel,
    steps: props.steps,
  })
  const normalizedModelKey = props.modelKey.toLowerCase()

  if (normalizedModelKey === "flux.1 pro") {
    return fluxProCoinCost
  }

  if (normalizedModelKey === "flux.1 schnell") {
    return fluxSchnellCoinCost
  }

  const isGeminiModel =
    props.modelType === "GEMINI" || normalizedModelKey.includes("gemini")

  if (isGeminiModel) {
    const isGemini31 =
      normalizedModelKey === "gemini-3.1-flash-image-preview" ||
      normalizedModelKey.includes("gemini-3.1") ||
      normalizedModelKey.includes("gemininanobanana2")

    return isGemini31 ? geminiNanoBanana2CoinCost : geminiNanoBananaCoinCost
  }

  if (
    props.generationType === "IMAGE_TO_IMAGE" ||
    props.generationType === "INPAINTING"
  ) {
    return applyStepsCoinMultiplier(
      imageEditGenerationCoinCost * sizeMultiplier,
      stepsMultiplier,
    )
  }

  // 高解像度は 1 枚 2 倍（サーバーの lib/image-generation-coins.ts と同じ）
  const multiplier = props.upscaleSize !== null && props.upscaleSize > 1 ? 2 : 1

  const modelMultiplier = getGenerationModelCoinMultiplier({
    modelName: props.modelKey,
    userCheckpointBaseModel: props.userCheckpointBaseModel,
  })

  return applyStepsCoinMultiplier(
    standardImageGenerationCoinCost *
      multiplier *
      sizeMultiplier *
      modelMultiplier,
    stepsMultiplier,
  )
}
