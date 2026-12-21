import { useLingui } from "@lingui/react/macro"
import { FilmIcon, WandSparklesIcon } from "lucide-react"
import { cn } from "~/lib/utils"

type Props = {
  /** 「ストーリー」（長い動画）を開いているか */
  isStory: boolean
  onSelectVideo: () => void
  onSelectStory: () => void
  disabled?: boolean
}

/**
 * 「動画」（画像・文章から。画像はプロンプトの左のボタンで付ける）と「ストーリー」（長い動画）の切り替え。
 * ストーリーを使える人だけに出す
 */
export function VideoModeTabs(props: Props) {
  const { t } = useLingui()
  const items = [
    {
      value: "VIDEO" as const,
      label: t`動画`,
      hint: t`画像・文章から作る`,
      icon: WandSparklesIcon,
      selected: !props.isStory,
      onSelect: props.onSelectVideo,
    },
    {
      value: "STORY" as const,
      label: t`ストーリー`,
      hint: t`長い動画を作る`,
      icon: FilmIcon,
      selected: props.isStory,
      onSelect: props.onSelectStory,
    },
  ]
  return (
    <div
      role="tablist"
      aria-label={t`作り方`}
      className="grid grid-cols-2 gap-1.5 rounded-2xl border bg-muted/60 p-1.5"
      data-testid="video-mode"
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.selected}
          disabled={props.disabled}
          data-mode={item.value}
          onClick={item.onSelect}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center transition-all disabled:opacity-60 sm:flex-row sm:gap-2.5 sm:px-2 sm:text-left",
            item.selected
              ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-md"
              : "text-muted-foreground hover:bg-background hover:text-foreground",
          )}
        >
          <item.icon className="size-5 shrink-0 sm:size-6" />
          <span className="flex flex-col leading-tight">
            <span className="whitespace-nowrap font-bold text-sm sm:text-base">
              {item.label}
            </span>
            <span
              className={cn(
                "hidden text-xs sm:block",
                item.selected ? "text-white/85" : "text-muted-foreground",
              )}
            >
              {item.hint}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
