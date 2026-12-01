import { useLingui } from "@lingui/react/macro"
import { ChevronDownIcon, Loader2Icon, SparklesIcon } from "lucide-react"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible"
import { Slider } from "~/components/ui/slider"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { GenerationConfigView } from "~/routes/($lang).generation._index/components/config-view/generation-config-view"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { StudioRecentResults } from "~/routes/($lang).generation_.studio/components/studio-recent-results"
import type { StudioControlNetOutput } from "~/routes/($lang).generation_.studio/utils/studio-generation"

type Props = {
  output: StudioControlNetOutput
  /** ControlNet を使えないモデルの名前（使えるときは null） */
  controlNetUnsupportedLabel: string | null
  weight: number
  onChangeWeight: (weight: number) => void
  peopleCount: number
  isGenerating: boolean
  requestedAt: number | null
  onGenerate: () => void
  /** 見本（プレビュー）の並び。PC は 3D の画面の下に出すので、スマホのときだけ渡す */
  previews?: React.ReactNode
  className?: string
}

/**
 * 生成（プロンプト・モデル・設定は生成画面と同じものを使う）と「この構図でイラストを生成」
 */
export function StudioGeneratePanel(props: Props) {
  const { t } = useLingui()
  const context = useGenerationContext()

  const outputText =
    props.output === "pose"
      ? t`人物の骨格＋奥行きで、ポーズと配置を固定します`
      : props.output === "depth"
        ? t`物の奥行きで、配置を固定します`
        : props.controlNetUnsupportedLabel !== null
          ? t`このモデル（${props.controlNetUnsupportedLabel}）は構図の固定（ControlNet）に対応していないので、アングルとプロンプトだけを使います`
          : t`人物か物を置くと、構図を固定できます`

  return (
    <section className={cn("flex flex-col gap-4", props.className)}>
      {props.previews}
      <div className="space-y-2 rounded-lg border p-3">
        <p className="text-xs leading-relaxed">{outputText}</p>
        {props.output !== "none" && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{t`構図の強さ`}</span>
              <span className="text-muted-foreground tabular-nums">
                {props.weight.toFixed(2)}
              </span>
            </div>
            <Slider
              aria-label={t`構図の強さ`}
              min={0.3}
              max={1.5}
              step={0.05}
              value={[props.weight]}
              onValueChange={(value) => props.onChangeWeight(value[0])}
            />
          </div>
        )}
        {props.peopleCount >= 2 && (
          <p className="text-[11px] text-muted-foreground">
            {t`人物ごとの「割り当てるプロンプト」は、その人の範囲だけに効かせます`}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="font-medium text-muted-foreground text-xs">{t`プロンプト（生成画面と同じ）`}</div>
        <Textarea
          value={context.config.promptText}
          onChange={(event) => context.updatePrompt(event.target.value)}
          rows={4}
          placeholder={t`描きたいものを書いてください（人物・家具の言葉は生成するときに足します）`}
          className="text-sm"
        />
      </div>

      <Collapsible className="rounded-lg border">
        <CollapsibleTrigger className="group flex w-full items-center justify-between px-3 py-2.5 font-medium text-sm">
          {t`モデル・LoRA`}
          <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t p-2">
          <GenerationConfigView part="model" />
        </CollapsibleContent>
      </Collapsible>
      <Collapsible className="rounded-lg border">
        <CollapsibleTrigger className="group flex w-full items-center justify-between px-3 py-2.5 font-medium text-sm">
          {t`枚数・サイズなどの設定`}
          <ChevronDownIcon className="size-4 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t p-2">
          <GenerationConfigView part="settings" />
        </CollapsibleContent>
      </Collapsible>

      <button
        type="button"
        onClick={props.onGenerate}
        disabled={props.isGenerating}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-60 max-md:hidden"
      >
        {props.isGenerating ? (
          <Loader2Icon className="size-5 animate-spin" />
        ) : (
          <SparklesIcon className="size-5" />
        )}
        {t`この構図でイラストを生成`}
      </button>

      <StudioRecentResults requestedAt={props.requestedAt} />
    </section>
  )
}
