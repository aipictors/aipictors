import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequest } from "~/routes/($lang).generation._index/hooks/use-max-images-per-request"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
  isBatchCoinDiscountModel,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"

/**
 * 今の設定で生成ボタンを押したときのコイン（生成ボタンと「対話で作る」の確認で同じ計算を使う）
 * - perImageCoinCost: 1 枚のコイン
 * - imagesPerRequest: 1 回の依頼の枚数
 * - regularCoinCost: 割引なしの額（生成ボタンに取り消し線で並べる）
 * - requestCoinCost: 2 枚目以降は 2 割引（サーバーと同じ）。生成回数ぶん繰り返す
 */
export function useGenerationRequestCoinCost() {
  const context = useGenerationContext()

  const userModelSelection = useUserModelSelection()

  const imagesPerRequestState = useImagesPerRequest()

  const isLiteOrStandardOrPremium =
    context.currentPass?.type === "LITE" ||
    context.currentPass?.type === "STANDARD" ||
    context.currentPass?.type === "PREMIUM"

  const selectedGenerationType =
    context.config.i2iImageBase64 &&
    (isLiteOrStandardOrPremium || context.config.modelType === "GEMINI")
      ? "IMAGE_TO_IMAGE"
      : "TEXT_TO_IMAGE"

  const selectedModel = context.imageModels.find((model) => {
    return model.id === context.config.modelId
  })

  const perImageCoinCost = calcGenerationModelCoinCost({
    modelKey:
      selectedModel?.name ?? selectedModel?.id ?? context.config.modelId ?? "",
    modelType: context.config.modelType,
    generationType: selectedGenerationType,
    upscaleSize: context.config.upscaleSize,
    sizeType: context.config.sizeType,
    userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel ?? null,
    steps: context.config.steps,
  })

  /**
   * 1 回の生成で作る枚数（上限はサーバーと同じ決まり。利用者が 1〜上限で選べる）
   */
  const imagesPerRequest = imagesPerRequestState.count

  const regularCoinCost =
    perImageCoinCost *
    imagesPerRequest *
    Math.max(1, context.config.generationCount)

  const requestCoinCost =
    calcBatchGenerationCoinCost({
      perImageCoinCost,
      imagesPerRequest,
      isDiscount: isBatchCoinDiscountModel({
        modelKey:
          selectedModel?.name ??
          selectedModel?.id ??
          context.config.modelId ??
          "",
        modelType: context.config.modelType,
      }),
    }) * Math.max(1, context.config.generationCount)

  return {
    perImageCoinCost,
    imagesPerRequest,
    regularCoinCost,
    requestCoinCost,
  }
}
