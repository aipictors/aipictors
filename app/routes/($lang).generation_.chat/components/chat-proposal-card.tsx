import { useLingui } from "@lingui/react/macro"
import {
  BrushIcon,
  CoinsIcon,
  ImageIcon,
  Loader2Icon,
  PenLineIcon,
  RefreshCwIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  WandSparklesIcon,
} from "lucide-react"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import type {
  GenerationChatMode,
  GenerationChatProposal,
} from "~/routes/($lang).generation_.chat/types/generation-chat"
import type {
  ChatGenerationPlan,
  ChatGenerationPlanError,
} from "~/routes/($lang).generation_.chat/utils/chat-generation-plan"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"

type Props = {
  proposal: GenerationChatProposal
  /** 今の設定・プランで作ったときの内容（作れないときは理由） */
  plan: ChatGenerationPlan | ChatGenerationPlanError
  coins: { perImage: number; total: number } | null
  imagesPerRequest: number
  /** この提案で生成を頼んだ回数 */
  generatedCount: number
  /** 元画像の小さな見本（あれば） */
  sourceThumbnail: string | null
  isGenerating: boolean
  isDisabled: boolean
  disabledReason: string | null
  onGenerate: () => void
  onOpenSettings: () => void
}

/**
 * AI の提案。生成の内容（モデル・LoRA・サイズ・コイン）を確かめてから「この内容で生成」で作る。
 * 会話を送っただけでは作らない
 */
export function ChatProposalCard(props: Props) {
  const { t } = useLingui()
  const { proposal } = props

  const modeLabel: Record<GenerationChatMode, string> = {
    text: t`文章から生成`,
    variation: t`バリエーション`,
    edit_image: t`元の絵を元に修正`,
    lineart_to_image: t`線画に色を塗る`,
    sketch_to_image: t`ラフから仕上げる`,
    image_to_lineart: t`線画にする`,
  }
  const modeIcon: Record<GenerationChatMode, React.ReactNode> = {
    text: <SparklesIcon className="size-3.5" />,
    variation: <RefreshCwIcon className="size-3.5" />,
    edit_image: <WandSparklesIcon className="size-3.5" />,
    lineart_to_image: <BrushIcon className="size-3.5" />,
    sketch_to_image: <BrushIcon className="size-3.5" />,
    image_to_lineart: <PenLineIcon className="size-3.5" />,
  }

  const plan = typeof props.plan === "string" ? null : props.plan
  const planError: Record<ChatGenerationPlanError, string> = {
    no_model: t`使えるモデルが見つかりません。設定からモデルを選んでください。`,
    needs_image: t`この内容には元の画像が要ります。画像を添付するか、生成した絵の「これを元に」を押してから送ってください。`,
    controlnet_unsupported: t`今のモデルでは線画・ラフからの生成ができません。SD1.5 か SDXL のモデルを選んでください。`,
  }

  const size = plan ? parseGenerationSize(plan.sizeType) : null

  return (
    <div
      className="mt-2 overflow-hidden rounded-2xl border bg-background shadow-sm"
      data-testid="chat-proposal-card"
    >
      <div className="flex gap-3 p-3">
        {props.sourceThumbnail && (
          <img
            src={props.sourceThumbnail}
            alt={t`元の画像`}
            className="size-16 shrink-0 rounded-lg border object-cover"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 font-semibold text-[11px] text-violet-800 dark:bg-violet-950 dark:text-violet-200">
              {modeIcon[plan?.mode ?? proposal.mode]}
              {modeLabel[plan?.mode ?? proposal.mode]}
            </span>
            <span className="font-semibold text-sm">{proposal.title}</span>
          </div>
          {proposal.changes.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground text-xs">
              {proposal.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {plan ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t bg-muted/40 px-3 py-2 text-xs">
          <dt className="text-muted-foreground">{t`モデル`}</dt>
          <dd className="truncate">
            {plan.model.displayName || plan.model.name}
            {plan.isModelChanged && (
              <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                {t`変更`}
              </span>
            )}
          </dd>
          <dt className="text-muted-foreground">LoRA</dt>
          <dd className="truncate">
            {plan.loras.length === 0
              ? t`なし`
              : plan.loras.map((lora) => `${lora.name} (${lora.weight})`).join(", ")}
            {plan.droppedLoras.length > 0 && (
              <span className="ml-1 text-[10px] text-muted-foreground">
                {t`（モデルに合わない・数の上限のため外したもの: ${plan.droppedLoras.join(", ")}）`}
              </span>
            )}
          </dd>
          <dt className="text-muted-foreground">{t`サイズ`}</dt>
          <dd>
            {size ? `${size.width}×${size.height}` : plan.sizeType}
            {" · "}
            {t`${props.imagesPerRequest}枚`}
          </dd>
          {plan.reference.kind !== "none" && (
            <>
              <dt className="text-muted-foreground">{t`元の画像`}</dt>
              <dd className="flex items-center gap-1">
                <ImageIcon className="size-3" />
                {plan.reference.kind === "i2i"
                  ? t`画像から生成（変える強さ ${plan.reference.strength}）`
                  : t`ControlNet（${plan.reference.module}・強さ ${plan.reference.weight}）`}
              </dd>
            </>
          )}
          <dt className="text-muted-foreground">{t`コイン`}</dt>
          <dd className="flex items-center gap-1 font-semibold">
            <CoinsIcon className="size-3 text-amber-500" />
            {props.coins
              ? t`${props.coins.total}コイン（1枚 ${props.coins.perImage}）`
              : "-"}
          </dd>
        </dl>
      ) : (
        <p className="border-t bg-amber-50 px-3 py-2 text-amber-900 text-xs dark:bg-amber-950 dark:text-amber-100">
          {planError[props.plan as ChatGenerationPlanError]}
        </p>
      )}

      <details className="border-t px-3 py-1.5 text-xs">
        <summary className="cursor-pointer text-muted-foreground">
          {t`プロンプトを見る`}
        </summary>
        <p className="mt-1 break-words font-mono text-[11px] leading-relaxed">
          {plan?.promptText ?? proposal.prompt}
        </p>
        {plan && plan.negativePromptText !== "" && (
          <p className="mt-1 break-words font-mono text-[11px] text-muted-foreground leading-relaxed">
            {t`ネガティブ`}: {plan.negativePromptText}
          </p>
        )}
      </details>

      <div className="flex flex-wrap items-center gap-2 border-t p-2">
        <Button
          onClick={props.onGenerate}
          disabled={props.isDisabled || props.isGenerating || plan === null}
          className={cn(
            "flex-1 gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white hover:opacity-90",
          )}
          data-testid="chat-generate"
        >
          {props.isGenerating ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : props.generatedCount > 0 ? (
            <RefreshCwIcon className="size-4" />
          ) : (
            <SparklesIcon className="size-4" />
          )}
          {props.generatedCount > 0 ? t`もう一度生成` : t`この内容で生成`}
          {props.coins && (
            <span className="rounded-full bg-white/20 px-1.5 text-[11px]">
              {t`${props.coins.total}コイン`}
            </span>
          )}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={props.onOpenSettings}
          className="gap-1 rounded-full"
        >
          <SlidersHorizontalIcon className="size-3.5" />
          {t`設定`}
        </Button>
        {props.disabledReason && (
          <p className="w-full text-[11px] text-muted-foreground">
            {props.disabledReason}
          </p>
        )}
      </div>
    </div>
  )
}
