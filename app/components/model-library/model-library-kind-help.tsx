import { useLingui } from "@lingui/react/macro"
import { CircleHelpIcon, LayersIcon, PuzzleIcon } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { cn } from "~/lib/utils"

/**
 * チェックポイント: 絵柄の土台になるモデルを表す、重なった板のアイコン（lucide のインライン SVG）
 */
export function CheckpointIcon(props: { className?: string }) {
  return (
    <LayersIcon
      aria-hidden
      className={cn("size-3.5 shrink-0", props.className)}
    />
  )
}

/**
 * LoRA: キャラ・画風・服などを足す小さな追加モデルを表す、パズルのピースのアイコン（lucide のインライン SVG）
 */
export function LoraIcon(props: { className?: string }) {
  return (
    <PuzzleIcon
      aria-hidden
      className={cn("size-3.5 shrink-0", props.className)}
    />
  )
}

export function KindIcon(props: {
  kind: "LORA" | "CHECKPOINT"
  className?: string
}) {
  return props.kind === "LORA" ? (
    <LoraIcon className={props.className} />
  ) : (
    <CheckpointIcon className={props.className} />
  )
}

/**
 * 「チェックポイント」「LoRA」の意味の説明（やさしい日本語）
 */
export function useKindDescriptions() {
  const { t } = useLingui()
  return {
    CHECKPOINT: t`絵柄の土台になるモデルです。まずこれを 1 つ選びます。`,
    LORA: t`キャラ・画風・服などを足す、追加の小さなモデルです。土台のモデルに合わせて使います。`,
  }
}

/**
 * 絞り込みの横の「?」。押すと 2 つの意味を説明する
 */
export function ModelLibraryKindHelp() {
  const { t } = useLingui()
  const descriptions = useKindDescriptions()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t`LoRA とチェックポイントの違い`}
          title={t`LoRA とチェックポイントの違い`}
          data-testid="model-library-kind-help"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <CircleHelpIcon className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="z-[100] w-80 space-y-3 text-sm">
        <div className="flex gap-2.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <CheckpointIcon className="size-4" />
          </span>
          <div>
            <p className="font-semibold">{t`チェックポイント`}</p>
            <p className="mt-0.5 text-muted-foreground text-xs leading-relaxed">
              {descriptions.CHECKPOINT}
            </p>
          </div>
        </div>
        <div className="flex gap-2.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <LoraIcon className="size-4" />
          </span>
          <div>
            <p className="font-semibold">LoRA</p>
            <p className="mt-0.5 text-muted-foreground text-xs leading-relaxed">
              {descriptions.LORA}
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
