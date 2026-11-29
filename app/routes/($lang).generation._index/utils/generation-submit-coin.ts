import { generationPixelsPerCoinUnit } from "~/routes/($lang).generation._index/types/generation-size"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

const standardImageGenerationCoinCost = 10
const imageEditGenerationCoinCost = 50
const geminiNanoBananaCoinCost = 50
const geminiNanoBanana2CoinCost = 100
const fluxSchnellCoinCost = 30
const fluxProCoinCost = 50
/**
 * MOSS Image 系（公式の MOSS Image・Jib Mix Moss・みんなのモデルの MOSS）は 1 枚 3 倍
 * （サーバーの lib/image-generation-coins.ts の mossImageGenerationCoinMultiplier と同じ。1 枚に SDXL の 5〜8 倍の時間がかかる）
 */
export const mossImageGenerationCoinMultiplier = 3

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

export const PREMIUM_COIN_GENERATION_DISABLED_SHORTAGE_MESSAGE = [
  "フリーコインが足りません（設定でプレミアムコインを生成に使わないようにしています）。設定 > コイン で変えられます。",
  "Not enough free coins (premium coins are turned off for generation in your settings). You can change this in Settings > Coins.",
] as const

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
 * モデルごとの 1 枚のコイン（高解像度は 2 倍）
 */
export const calcGenerationModelCoinCost = (props: {
  modelKey: string
  modelType: string | null
  generationType: "IMAGE_TO_IMAGE" | "TEXT_TO_IMAGE"
  upscaleSize: number | null
  sizeType?: string
  userCheckpointBaseModel?: string | null
}) => {
  const sizeMultiplier = getGenerationSizeMultiplier(props.sizeType)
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

  if (props.generationType === "IMAGE_TO_IMAGE") {
    return imageEditGenerationCoinCost * sizeMultiplier
  }

  // 高解像度は 1 枚 2 倍（サーバーの lib/image-generation-coins.ts と同じ）
  const multiplier = props.upscaleSize !== null && props.upscaleSize > 1 ? 2 : 1

  const modelMultiplier = isMossCoinModel({
    modelName: props.modelKey,
    userCheckpointBaseModel: props.userCheckpointBaseModel,
  })
    ? mossImageGenerationCoinMultiplier
    : 1

  return (
    standardImageGenerationCoinCost *
    multiplier *
    sizeMultiplier *
    modelMultiplier
  )
}
