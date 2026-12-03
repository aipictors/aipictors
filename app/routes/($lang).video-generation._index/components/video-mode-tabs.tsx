import { useLingui } from "@lingui/react/macro"
import { ImageIcon, TypeIcon, WandSparklesIcon } from "lucide-react"
import { cn } from "~/lib/utils"
import type { VideoMode } from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

type Props = {
  value: VideoMode
  onChange: (mode: VideoMode) => void
  disabled?: boolean
}

/**
 * 「画像から」「文章から」の大きな切り替え。入力は切り替えても消えない
 */
export function VideoModeTabs(props: Props) {
  const { t } = useLingui()
  const items: {
    value: VideoMode
    label: string
    hint: string
    icon: typeof ImageIcon
  }[] = [
    {
      value: "I2V",
      label: t`画像から`,
      hint: t`魔法をかける`,
      icon: WandSparklesIcon,
    },
    {
      value: "T2V",
      label: t`文章から`,
      hint: t`ことばで描く`,
      icon: TypeIcon,
    },
  ]
  return (
    <div
      role="tablist"
      aria-label={t`作り方`}
      className="grid grid-cols-2 gap-1.5 rounded-2xl border bg-muted/60 p-1.5"
      data-testid="video-mode"
    >
      {items.map((item) => {
        const selected = item.value === props.value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={props.disabled}
            data-mode={item.value}
            onClick={() => props.onChange(item.value)}
            className={cn(
              "flex min-h-14 items-center justify-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all disabled:opacity-60",
              selected
                ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-md"
                : "text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <item.icon className="size-6 shrink-0" />
            <span className="flex flex-col leading-tight">
              <span className="font-bold text-base">{item.label}</span>
              <span
                className={cn(
                  "text-xs",
                  selected ? "text-white/85" : "text-muted-foreground",
                )}
              >
                {item.hint}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
