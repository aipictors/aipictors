import { fluxMaxGenerationSteps } from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { withTransparentBackgroundPrompt } from "~/routes/($lang).generation._index/utils/transparent-background-prompt"
import { config as appConfig } from "~/config"
import type { PhotoInpaintOptions } from "~/routes/($lang).generation._index/utils/photo-composite"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import type { GenerationConfigState } from "~/routes/($lang).generation._index/machines/models/generation-config-state"
import { toGenerationSizeInput } from "~/routes/($lang).generation._index/types/generation-size"
import type { GeminiImageSize } from "~/types/gemini-image-generation"

/** 2 つ目の ControlNet（3D の骨格に添える奥行き） */
export type SecondControlNetInput = {
  imageUrl: string
  model: string
  weight: number
  guidanceEnd: number
}

/** 古いサーバーが知らない項目で失敗しないよう、あるときだけ送る */
const toSecondControlNetFields = (
  value: SecondControlNetInput | null | undefined,
) =>
  value
    ? {
        controlNet2ImageUrl: value.imageUrl,
        controlNet2Model: value.model,
        controlNet2Weight: value.weight,
        controlNet2GuidanceEnd: value.guidanceEnd,
      }
    : {}

/**
 * UIサイズタイプをGeminiImageSizeに変換する
 */
export const convertToGeminiImageSize = (sizeType: string): GeminiImageSize => {
  switch (sizeType) {
    case "SD3_512_512":
    case "SD5_512_512":
      return "SQUARE_512"
    case "SD3_768_768":
    case "SD5_768_768":
      return "SQUARE_768"
    case "SD3_1024_1024":
    case "SD5_1024_1024":
      return "SQUARE_1024"
    case "SD3_1216_832":
      return "LANDSCAPE"
    case "SD3_1280_720":
      return "LANDSCAPE"
    case "SD3_832_1216":
      return "PORTRAIT"
    case "SD3_720_1280":
    case "SD5_720_1280":
      return "PORTRAIT"
    default:
      return "SQUARE_1024"
  }
}

/**
 * Steps が範囲の外なら上限にする
 */
export const toGenerationSteps = (steps: number) => {
  return steps > appConfig.generationFeature.imageGenerationMaxSteps ||
    steps < appConfig.generationFeature.imageGenerationMinSteps
    ? appConfig.generationFeature.imageGenerationMaxSteps
    : steps
}

/**
 * 予約生成の内容
 */
export const toReservedTaskInput = (props: {
  config: GenerationConfigState
  scheduler: string | null
  modelName: string
  seed: number
  controlNetImageUrl: string | null
  secondControlNet?: SecondControlNetInput | null
  faceFix?: boolean
  /** 背景の透過（オンのとき、背景が抜けやすいプロンプトを足して transparent を送る） */
  transparentBackground?: boolean
  /** ノイズ法（使わないときは空） */
  noiseInput?: { noisePreset?: string; noiseStrength?: number }
}) => {
  const { config } = props

  return {
    count: 1,
    // 古いサーバーが知らない項目で失敗しないよう、オンのときだけ送る
    ...(props.faceFix ? { isFaceFixEnabled: true } : {}),
    ...(props.transparentBackground
      ? { isTransparentBackgroundEnabled: true }
      : {}),
    ...props.noiseInput,
    ...toSecondControlNetFields(props.secondControlNet),
    model: props.modelName,
    vae: config.vae ?? "",
    prompt: withTransparentBackgroundPrompt(
      config.promptText,
      props.transparentBackground,
    ),
    isPromptGenerationEnabled: config.languageUsedForPrompt === "jp",
    negativePrompt: config.negativePromptText,
    seed: props.seed,
    steps: toGenerationSteps(config.steps),
    scale: config.scale,
    sampler: config.sampler,
    scheduler: props.scheduler,
    clipSkip: config.clipSkip,
    ...toGenerationSizeInput<IntrospectionEnum<"ImageGenerationSizeType">>(
      config.sizeType,
    ),
    type: "TEXT_TO_IMAGE" as const,
    controlNetImageUrl: props.controlNetImageUrl,
    controlNetWeight: config.controlNetWeight
      ? Number(config.controlNetWeight)
      : null,
    controlNetModel: config.controlNetModel,
    controlNetModule: config.controlNetModule,
    controlNetGuidanceEnd:
      props.controlNetImageUrl !== null ? config.controlNetGuidanceEnd : null,
    upscaleSize: config.upscaleSize,
  }
}

/**
 * FLUX の生成の内容
 */
export const toFluxTaskInput = (props: {
  config: GenerationConfigState
  modelName: string
  prompt: string
  seed: number
}) => {
  const { config } = props

  return {
    count: 1,
    prompt: props.prompt,
    isPromptGenerationEnabled: config.languageUsedForPrompt === "jp",
    negativePrompt: config.negativePromptText,
    seed: props.seed,
    steps: Math.min(fluxMaxGenerationSteps, toGenerationSteps(config.steps)),
    scale: Math.round(config.scale),
    sizeType: config.sizeType as IntrospectionEnum<"ImageGenerationSizeType">,
    modelName: props.modelName,
  }
}

/**
 * Gemini の生成の内容
 */
export const toGeminiTaskInput = (props: {
  sizeType: string
  modelName: string
  prompt: string
  i2iFileUrl: string
}) => {
  const { modelName } = props

  return {
    prompt: props.prompt,
    size: convertToGeminiImageSize(props.sizeType),
    imageUrl: props.i2iFileUrl || null,
    model:
      modelName?.toLowerCase().includes("3.1") ||
      modelName?.toLowerCase().includes("nanobanana2") ||
      modelName?.toLowerCase().includes("nano banana 2") ||
      modelName === "GeminiNanoBanana2" ||
      modelName === "gemini-3.1-flash-image-preview"
        ? ("GEMINI_31_FLASH_IMAGE_PREVIEW" as const)
        : ("GEMINI_25_FLASH_IMAGE" as const),
  }
}

/**
 * 通常の生成の内容
 */
export const toImageGenerationTaskInput = (props: {
  config: GenerationConfigState
  scheduler: string | null
  modelName: string
  prompt: string
  seed: number
  imagesPerRequest: number
  generationType: string
  i2iFileUrl: string
  controlNetImageUrl: string | null
  secondControlNet?: SecondControlNetInput | null
  faceFix?: boolean
  /** 背景の透過（オンのとき、背景が抜けやすいプロンプトを足して transparent を送る） */
  transparentBackground?: boolean
  /** ノイズ法（使わないときは空。TEXT_TO_IMAGE のときだけ） */
  noiseInput?: { noisePreset?: string; noiseStrength?: number }
  /** 3D の人形ごとのキャラを描く範囲（JSON）。無ければ null */
  regionalPromptsJson?: string | null
  /** 写真に合成するときの描く範囲（マスク画像の URL）と塗りの種類 */
  inpaintInput?: {
    maskUrl: string
    fill: string
    options: PhotoInpaintOptions | null
  } | null
}) => {
  const { config } = props

  return {
    // 写真への合成（INPAINTING）のときだけ送る
    ...(props.inpaintInput
      ? {
          t2tMaskImageUrl: props.inpaintInput.maskUrl,
          t2tInpaintingFillSize: props.inpaintInput.fill,
          // 古いサーバーが知らない項目で失敗しないよう、指定があるときだけ送る
          ...(props.inpaintInput.options
            ? {
                inpaintOptionsJson: JSON.stringify(props.inpaintInput.options),
              }
            : {}),
        }
      : {}),
    // 古いサーバーが知らない項目で失敗しないよう、あるときだけ送る
    ...(props.regionalPromptsJson
      ? { regionalPromptsJson: props.regionalPromptsJson }
      : {}),
    // 1 回で作る枚数（サーバー側で上限に収める）
    count: props.imagesPerRequest,
    ...(props.faceFix ? { isFaceFixEnabled: true } : {}),
    ...(props.transparentBackground
      ? { isTransparentBackgroundEnabled: true }
      : {}),
    ...props.noiseInput,
    ...toSecondControlNetFields(props.secondControlNet),
    model: props.modelName,
    vae: config.vae ?? "",
    prompt: withTransparentBackgroundPrompt(
      props.prompt,
      props.transparentBackground,
    ),
    isPromptGenerationEnabled: config.languageUsedForPrompt === "jp",
    negativePrompt: config.negativePromptText,
    seed: props.seed,
    steps: toGenerationSteps(config.steps),
    scale: config.scale,
    sampler: config.sampler,
    scheduler: props.scheduler,
    clipSkip: config.clipSkip,
    ...toGenerationSizeInput<IntrospectionEnum<"ImageGenerationSizeType">>(
      config.sizeType,
    ),
    type: props.generationType as IntrospectionEnum<"ImageGenerationType">,
    t2tImageUrl: props.i2iFileUrl,
    t2tDenoisingStrengthSize: config.i2iDenoisingStrengthSize.toString(),
    controlNetImageUrl: props.controlNetImageUrl,
    controlNetWeight: config.controlNetWeight
      ? Number(config.controlNetWeight)
      : null,
    controlNetModel: config.controlNetModel,
    controlNetModule: config.controlNetModule,
    controlNetGuidanceEnd:
      props.controlNetImageUrl !== null ? config.controlNetGuidanceEnd : null,
    upscaleSize: config.upscaleSize,
  }
}
