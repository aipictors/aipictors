import { useLingui } from "@lingui/react/macro"
import { TagIcon } from "lucide-react"
import { CoinIcon } from "~/components/coin-icon"
import { cn } from "~/lib/utils"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequest } from "~/routes/($lang).generation._index/hooks/use-max-images-per-request"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
  isBatchCoinDiscountModel,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"

/**
 * 今のモデルで 2 枚目以降の割引があるか・1 枚のコイン
 */
export const useBatchCoinDiscount = () => {
  const context = useGenerationContext()
  const userModelSelection = useUserModelSelection()
  const selectedModel = context.imageModels.find(
    (model) => model.id === context.config.modelId,
  )
  const modelKey =
    selectedModel?.name ?? selectedModel?.id ?? context.config.modelId ?? ""
  const perImageCoinCost = calcGenerationModelCoinCost({
    modelKey,
    modelType: context.config.modelType,
    generationType: "TEXT_TO_IMAGE",
    upscaleSize: context.config.upscaleSize,
    sizeType: context.config.sizeType,
    userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel ?? null,
    steps: context.config.steps,
  })
  const isDiscount = isBatchCoinDiscountModel({
    modelKey,
    modelType: context.config.modelType,
  })
  return { perImageCoinCost, isDiscount }
}

/**
 * 同時生成枚数の下に出す「まとめて割引」の案内。
 * 選んだ枚数のコインを、割引前と並べて見せる（1 枚のときは 4 枚でいくらになるかを見せる）
 */
export function GenerationBatchDiscountNote() {
  const { t } = useLingui()
  const images = useImagesPerRequest()
  const { perImageCoinCost, isDiscount } = useBatchCoinDiscount()

  if (!isDiscount) return null

  // 1 枚しか選べない設定（高解像度・画像から生成など）では出さない
  if (images.max <= 1 && images.planMax > 1 && images.isPaidPlan) return null
  // 1 枚を選んでいるときは、選べる最大の枚数（なければ 4 枚）でいくらになるかを見せる
  const shownCount =
    images.count > 1 ? images.count : images.max > 1 ? images.max : 4

  const regular = perImageCoinCost * shownCount
  const discounted = calcBatchGenerationCoinCost({
    perImageCoinCost,
    imagesPerRequest: shownCount,
  })
  const isSelected = images.count > 1

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs leading-relaxed",
        isSelected
          ? "bg-pink-500/10 text-pink-700 ring-1 ring-pink-500/30 dark:text-pink-300"
          : "bg-muted/70 text-muted-foreground",
      )}
    >
      <TagIcon className="size-3.5 shrink-0" />
      <span className="min-w-0">
        <span className="font-bold">{t`まとめて割引`}</span>
        <span className="mx-1">·</span>
        {t`2枚目から2割引`}
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-1 tabular-nums">
        {t`${shownCount}枚`}
        <CoinIcon className="size-3.5" />
        <s className="opacity-60">{regular.toLocaleString()}</s>
        <span aria-hidden>→</span>
        <span className="font-bold">{discounted.toLocaleString()}</span>
      </span>
    </div>
  )
}
