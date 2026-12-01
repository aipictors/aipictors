import { Link } from "~/lib/app/locale-router"
import { useLingui } from "@lingui/react/macro"
import { DicesIcon, Loader2Icon, SparklesIcon } from "lucide-react"
import { cn } from "~/lib/utils"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequest } from "~/routes/($lang).generation._index/hooks/use-max-images-per-request"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  calcGenerationModelCoinCost,
  toGenerationCoinBalance,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { useGenerationCoinSummaryValue } from "~/routes/($lang).generation._index/utils/generation-coin-store"
import { usePremiumCoinGenerationSetting } from "~/routes/($lang).settings/components/premium-coin-generation-setting"
import type { StudioGenerationStatus } from "~/routes/($lang).generation_.studio/components/studio-generation-status"
import { StudioRecentResults } from "~/routes/($lang).generation_.studio/components/studio-recent-results"

type Props = {
  onGenerate: () => void
  isGenerating: boolean
  onRandom: () => void
  requestedAt: number | null
  isCompact?: boolean
  /** 生成中の表示（進み具合） */
  status?: StudioGenerationStatus
  /** ログインしていない（生成を押すとログインの案内が出る） */
  isLoggedOut?: boolean
}

/** 残りのコイン（生成画面のプロンプト欄と同じ。無ければ null） */
export const useStudioCoinBalance = () => {
  const coinSummary = useGenerationCoinSummaryValue()
  const isPremiumCoinGenerationDisabled =
    usePremiumCoinGenerationSetting().isDisabled
  if (coinSummary === null) return null
  return toGenerationCoinBalance(
    coinSummary,
    isPremiumCoinGenerationDisabled,
  )
}

/** 1 回の生成のコインと枚数（生成画面のプロンプト欄と同じ数え方） */
export const useStudioGenerationCost = () => {
  const context = useGenerationContext()
  const imagesPerRequest = useImagesPerRequest()
  const userModelSelection = useUserModelSelection()
  const selectedModel = context.imageModels.find(
    (model) => model.id === context.config.modelId,
  )
  const count =
    imagesPerRequest.count * Math.max(1, context.config.generationCount)
  const coins =
    calcGenerationModelCoinCost({
      modelKey:
        selectedModel?.name ??
        selectedModel?.id ??
        context.config.modelId ??
        "",
      modelType: context.config.modelType,
      generationType: "TEXT_TO_IMAGE",
      upscaleSize: context.config.upscaleSize,
      sizeType: context.config.sizeType,
      userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel ?? null,
    }) * count
  return { coins, count }
}

/**
 * 下のバー: おまかせ・全体のプロンプト（1 行）・「この構図で生成」、生成した結果のサムネ
 */
export function StudioBottomBar(props: Props) {
  const { t } = useLingui()
  const context = useGenerationContext()
  const cost = useStudioGenerationCost()
  const balance = useStudioCoinBalance()
  const isBusy = props.isGenerating || props.status?.isGenerating === true
  // コインが足りないときは、押す前から赤く知らせて、プラン・コイン購入の入口を出す
  const isCoinShort =
    !props.isLoggedOut && balance !== null && cost.coins > balance

  const generateButtonBase = (
    <button
      type="button"
      onClick={props.onGenerate}
      disabled={props.isGenerating}
      aria-busy={isBusy}
      data-testid="studio-generate-button"
      className={cn(
        "flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white shadow-lg transition-opacity hover:opacity-90 disabled:opacity-60",
        props.isCompact ? "h-11 px-4 text-sm" : "h-12 px-6",
      )}
    >
      {isBusy ? (
        <Loader2Icon className="size-5 animate-spin" />
      ) : (
        <SparklesIcon className="size-5" />
      )}
      <span className="flex flex-col items-start leading-tight">
        <span>
          {props.status?.isGenerating
            ? props.status.label
            : props.isCompact
              ? t`生成`
              : t`この構図で生成`}
        </span>
        <span
          className={cn(
            "font-normal text-[10px] opacity-90",
            isCoinShort && "rounded bg-red-600 px-1 font-bold opacity-100",
          )}
        >
          {isCoinShort
            ? t`コインが足りません（${cost.coins}コイン必要・残り${(balance ?? 0).toLocaleString()}）`
            : balance === null
            ? t`${cost.count}枚・${cost.coins}コイン`
            : t`${cost.count}枚・${cost.coins}コイン（残り${balance.toLocaleString()}）`}
        </span>
      </span>
    </button>
  )

  const generateButton = isCoinShort ? (
    <div className="flex shrink-0 flex-col items-stretch gap-1">
      {generateButtonBase}
      <Link
        to="/plus#plans"
        data-testid="studio-coin-short-link"
        className="text-center font-medium text-red-500 text-xs underline"
      >
        {t`プランを見る・コインを買う`}
      </Link>
    </div>
  ) : (
    generateButtonBase
  )

  const diceButton = (
    <button
      type="button"
      onClick={props.onRandom}
      title={t`おまかせ（ランダムにいい感じの構図を作る）`}
      data-testid="studio-random-button"
      className={cn(
        "flex shrink-0 items-center justify-center gap-1.5 rounded-full border bg-background font-medium hover:bg-muted",
        props.isCompact ? "size-11" : "h-12 px-4 text-sm",
      )}
    >
      <DicesIcon className="size-5 text-fuchsia-500" />
      {!props.isCompact && t`おまかせ`}
    </button>
  )

  const promptInput = (
    <input
      value={context.config.promptText}
      onChange={(event) => context.updatePrompt(event.target.value)}
      placeholder={t`全体の雰囲気・背景（例: 夕焼けの教室、やわらかい光）`}
      className={cn(
        "min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400",
        props.isCompact ? "h-11" : "h-12",
      )}
      data-testid="studio-prompt-input"
    />
  )

  if (props.isCompact) {
    return (
      <div className="flex items-center gap-1.5">
        {diceButton}
        {promptInput}
        {generateButton}
      </div>
    )
  }

  return (
    <div className="flex shrink-0 items-center gap-2 border-t bg-background px-3 py-2">
      <StudioRecentResults
        variant="strip"
        requestedAt={props.requestedAt}
        className="max-w-[32%] shrink"
      />
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {diceButton}
        {promptInput}
        {generateButton}
      </div>
    </div>
  )
}
