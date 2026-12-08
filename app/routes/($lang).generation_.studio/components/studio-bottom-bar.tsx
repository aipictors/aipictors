import { useLingui } from "@lingui/react/macro"
import {
  DicesIcon,
  HistoryIcon,
  Loader2Icon,
  Redo2Icon,
  SparklesIcon,
  Undo2Icon,
} from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequest } from "~/routes/($lang).generation._index/hooks/use-max-images-per-request"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { useGenerationCoinSummaryValue } from "~/routes/($lang).generation._index/utils/generation-coin-store"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
  isBatchCoinDiscountModel,
  toGenerationCoinBalance,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { StudioFidelityChips } from "~/routes/($lang).generation_.studio/components/studio-fidelity-chips"
import type { StudioGenerationStatus } from "~/routes/($lang).generation_.studio/components/studio-generation-status"
import type { StudioFidelity } from "~/routes/($lang).generation_.studio/utils/studio-fidelity"
import { usePremiumCoinGenerationSetting } from "~/routes/($lang).settings/components/premium-coin-generation-setting"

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
  canUndo?: boolean
  canRedo?: boolean
  onUndo?: () => void
  onRedo?: () => void
  /** 生成履歴のモーダルを開く（生成画面の「履歴」ボタンと同じ見た目） */
  onOpenHistory?: () => void
  /** 人物・物を選んでいる間は、補助の表示を畳んでピル 1 本の高さにする */
  isFocused?: boolean
  /** 描いた線・写真をどの方式で生成に反映するか（無ければ出さない） */
  drawNote?: string | null
  /** 光源から足す照明（例: 照明: 左から夕日・強め）。無ければ出さない */
  lightingNote?: string | null
  /** 「光をしっかり反映」（光と影の付いた見本を元画像にして生成。ライト以上）。使えないときは無し */
  lightStrong?: { checked: boolean; onChange: (checked: boolean) => void }
  /** ポーズの忠実さ（構図を守れるときだけ出す。人物・物を選んでいる間は隠す） */
  fidelity?: StudioFidelity
  onChangeFidelity?: (fidelity: StudioFidelity) => void
}

/** 残りのコイン（生成画面のプロンプト欄と同じ。無ければ null） */
export const useStudioCoinBalance = () => {
  const coinSummary = useGenerationCoinSummaryValue()
  const isPremiumCoinGenerationDisabled =
    usePremiumCoinGenerationSetting().isDisabled
  if (coinSummary === null) return null
  return toGenerationCoinBalance(coinSummary, isPremiumCoinGenerationDisabled)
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
  const modelKey =
    selectedModel?.name ?? selectedModel?.id ?? context.config.modelId ?? ""
  // 2 枚目以降は 2 割引（サーバーと同じ）。生成回数ぶん繰り返す
  const coins =
    calcBatchGenerationCoinCost({
      perImageCoinCost: calcGenerationModelCoinCost({
        modelKey,
        modelType: context.config.modelType,
        generationType: "TEXT_TO_IMAGE",
        upscaleSize: context.config.upscaleSize,
        sizeType: context.config.sizeType,
        userCheckpointBaseModel:
          userModelSelection.checkpoint?.baseModel ?? null,
      }),
      imagesPerRequest: imagesPerRequest.count,
      isDiscount: isBatchCoinDiscountModel({
        modelKey,
        modelType: context.config.modelType,
      }),
    }) * Math.max(1, context.config.generationCount)
  return { coins, count }
}

/** 「おまかせ」ボタン（設定のパネルの中） */
export function StudioRandomButton(props: { onRandom: () => void }) {
  const { t } = useLingui()
  return (
    <button
      type="button"
      onClick={props.onRandom}
      title={t`おまかせ（ランダムにいい感じの構図を作る）`}
      data-testid="studio-random-button"
      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full border bg-background font-medium text-sm hover:bg-muted"
    >
      <DicesIcon className="size-5 text-violet-500" />
      {t`おまかせで構図を作る`}
    </button>
  )
}

/** 全体の雰囲気・背景のプロンプト（シーンのパネルの中） */
export function StudioPromptField() {
  const { t } = useLingui()
  const context = useGenerationContext()
  return (
    <input
      value={context.config.promptText}
      onChange={(event) => context.updatePrompt(event.target.value)}
      placeholder={t`全体の雰囲気・背景（例: 夕焼けの教室、やわらかい光）`}
      className="h-10 w-full min-w-0 rounded-full border bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-violet-400"
      data-testid="studio-prompt-input"
    />
  )
}

/**
 * 下の 1 本の丸いバー: 元に戻す・やり直す・生成（コイン）。生成中は進みの表示に変わる
 */
export function StudioBottomBar(props: Props) {
  const { t } = useLingui()
  const cost = useStudioGenerationCost()
  const balance = useStudioCoinBalance()
  const isBusy = props.isGenerating || props.status?.isGenerating === true
  // コインが足りないときは、押す前から赤く知らせて、プラン・コイン購入の入口を出す
  const isCoinShort =
    !props.isLoggedOut && balance !== null && cost.coins > balance

  const roundButton =
    "flex size-10 shrink-0 items-center justify-center rounded-full text-white/85 hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent"

  return (
    <div className="flex flex-col items-center gap-1.5">
      {props.fidelity !== undefined &&
        props.onChangeFidelity &&
        !props.isFocused && (
          <StudioFidelityChips
            isOnDark
            value={props.fidelity}
            onChange={props.onChangeFidelity}
          />
        )}
      {props.lightingNote && !props.isFocused && (
        <span
          data-testid="studio-lighting-note"
          className="pointer-events-none rounded-full bg-neutral-900/70 px-2.5 py-0.5 text-[10px] text-white/90 backdrop-blur"
        >
          {props.lightingNote}
        </span>
      )}
      {props.lightStrong && !props.isFocused && (
        <label
          data-testid="studio-light-strong"
          className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-full bg-neutral-900/70 px-2.5 py-0.5 text-[10px] text-white/90 backdrop-blur"
        >
          <input
            type="checkbox"
            checked={props.lightStrong.checked}
            onChange={(event) =>
              props.lightStrong?.onChange(event.target.checked)
            }
            className="size-3"
          />
          {t`光をしっかり反映`}
        </label>
      )}
      {props.drawNote && !props.isFocused && (
        <span
          data-testid="studio-draw-note"
          className="pointer-events-none rounded-full bg-neutral-900/70 px-2.5 py-0.5 text-[10px] text-white/90 backdrop-blur"
        >
          {props.drawNote}
        </span>
      )}
      {isCoinShort && !props.isFocused && (
        <Link
          to="/plus#plans"
          data-testid="studio-coin-short-link"
          className="pointer-events-auto rounded-full bg-neutral-900/80 px-3 py-1 font-medium text-red-400 text-xs underline backdrop-blur"
        >
          {t`プランを見る・コインを買う`}
        </Link>
      )}
      <div
        className="pointer-events-auto mx-auto flex w-fit max-w-full items-center gap-1 rounded-full bg-neutral-900/80 p-1 shadow-lg ring-1 ring-white/10 backdrop-blur"
        data-testid="studio-bottom-bar"
      >
        <button
          type="button"
          onClick={props.onUndo}
          disabled={!props.canUndo}
          aria-label={t`元に戻す`}
          title={t`元に戻す（Ctrl+Z）`}
          data-testid="studio-float-undo"
          className={roundButton}
        >
          <Undo2Icon className="size-5" />
        </button>
        <button
          type="button"
          onClick={props.onRedo}
          disabled={!props.canRedo}
          aria-label={t`やり直す`}
          title={t`やり直す（Ctrl+Shift+Z）`}
          data-testid="studio-float-redo"
          className={roundButton}
        >
          <Redo2Icon className="size-5" />
        </button>
        {props.onOpenHistory && (
          <button
            type="button"
            onClick={props.onOpenHistory}
            aria-label={t`履歴`}
            title={t`生成履歴を開く`}
            data-testid="studio-bottom-history-button"
            className="relative flex h-10 shrink-0 items-center justify-center gap-1 rounded-full px-3 text-white/85 hover:bg-white/15"
          >
            {props.status?.isGenerating ? (
              <Loader2Icon className="size-5 animate-spin" />
            ) : (
              <HistoryIcon className="size-5" />
            )}
            {props.status?.isGenerating && (
              <span className="-top-0.5 -right-0.5 absolute flex size-4 items-center justify-center rounded-full bg-pink-500 font-black text-[10px] text-white tabular-nums">
                {props.status.activeCount}
              </span>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={props.onGenerate}
          disabled={props.isGenerating}
          aria-busy={isBusy}
          data-testid="studio-generate-button"
          title={
            balance === null
              ? undefined
              : t`残り${balance.toLocaleString()}コイン`
          }
          className={cn(
            "flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-5 font-bold text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-60",
            isCoinShort
              ? "bg-red-600"
              : "bg-gradient-to-r from-fuchsia-500 to-violet-500",
          )}
        >
          {isBusy ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SparklesIcon className="size-4" />
          )}
          <span>
            {props.status?.isGenerating ? props.status.label : t`生成`}
          </span>
          <span
            className={cn(
              "overflow-hidden whitespace-nowrap font-normal text-xs opacity-90 transition-all duration-150",
              props.isFocused && !isCoinShort && "max-w-[4.5rem]",
            )}
          >
            {isCoinShort
              ? t`コイン不足（${cost.coins}必要・残り${(balance ?? 0).toLocaleString()}）`
              : t`${cost.coins}コイン`}
          </span>
        </button>
      </div>
    </div>
  )
}
