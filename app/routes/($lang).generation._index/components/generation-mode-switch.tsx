import { useLingui } from "@lingui/react/macro"
import { BoxIcon, ClapperboardIcon, TypeIcon } from "lucide-react"
import { useVideoGenerationEnabled } from "~/hooks/use-video-generation-enabled"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

type Props = {
  /** いま開いている画面 */
  current: "text" | "studio" | "video"
  isCompact?: boolean
  className?: string
}

/**
 * 「テキストから生成 ／ 構図から生成（3Dスタジオ）／ 動画」の切り替え。
 * 生成画面・かんたん入口・3Dスタジオ・動画生成のどれからも、ほかへ行き来できる
 */
export function GenerationModeSwitch(props: Props) {
  const { t } = useLingui()
  const videoEnabled = useVideoGenerationEnabled()
  const itemClass =
    "flex h-full min-w-0 items-center justify-center gap-1.5 rounded-full px-3 font-semibold transition-colors"
  const idle = "text-muted-foreground hover:bg-background hover:text-foreground"
  const active =
    "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
  return (
    <nav
      aria-label={t`生成のしかた`}
      className={cn(
        "flex shrink-0 items-center rounded-full border bg-muted/60 p-1",
        props.isCompact ? "h-9 text-xs" : "h-11 text-sm",
        props.className,
      )}
      data-testid="generation-mode-switch"
    >
      {props.current === "text" ? (
        <span
          aria-current="page"
          className={cn(itemClass, active)}
          data-testid="mode-text"
        >
          <TypeIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`テキスト` : t`テキストから生成`}
          </span>
        </span>
      ) : (
        <Link
          to="/generation"
          className={cn(itemClass, idle)}
          data-testid="studio-to-text"
        >
          <TypeIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`テキスト` : t`テキストから生成`}
          </span>
        </Link>
      )}
      {props.current === "studio" ? (
        <span
          aria-current="page"
          className={cn(itemClass, active)}
          data-testid="mode-studio"
        >
          <BoxIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`構図` : t`構図から生成（3Dスタジオ）`}
          </span>
        </span>
      ) : (
        <Link
          to="/generation/studio"
          prefetch="intent"
          className={cn(itemClass, idle)}
          data-testid="text-to-studio"
        >
          <BoxIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`構図（3D）` : t`構図から生成（3Dスタジオ）`}
          </span>
        </Link>
      )}
      {props.current === "video" ? (
        <span
          aria-current="page"
          className={cn(itemClass, active)}
          data-testid="mode-video"
        >
          <ClapperboardIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`動画` : t`動画生成`}
          </span>
        </span>
      ) : videoEnabled ? (
        <Link
          to="/video-generation"
          prefetch="intent"
          className={cn(itemClass, idle)}
          data-testid="mode-to-video"
        >
          <ClapperboardIcon className="size-4 shrink-0" />
          <span className="truncate">
            {props.isCompact ? t`動画` : t`動画生成`}
          </span>
        </Link>
      ) : null}
    </nav>
  )
}
