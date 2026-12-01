import { useLingui } from "@lingui/react/macro"
import { Box, ImageIcon, Layers3Icon, SparklesIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"

type Props = {
  className?: string
  /** スマホ: 文字を短くする */
  isCompact?: boolean
}

/**
 * 生成のモードの切り替え（生成 / 3Dスタジオ / 画像から構図 / 一括生成）。
 * 画像から構図・一括生成はまだ無いので「準備中」にする
 */
export function StudioModeTabs(props: Props) {
  const { t } = useLingui()

  const tabClass = (isActive: boolean, isDisabled = false) =>
    cn(
      "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors",
      isActive
        ? cn(configAccentSelected, "font-semibold")
        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
      isDisabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
    )

  return (
    <nav
      aria-label={t`生成のモード`}
      className={cn("flex items-center gap-1 overflow-x-auto", props.className)}
    >
      <Link to="/generation" className={tabClass(false)}>
        <SparklesIcon className="size-4" />
        {t({ message: `生成`, context: "Generate mode" })}
      </Link>
      <span aria-current="page" className={tabClass(true)}>
        <Box className="size-4" />
        {props.isCompact ? t`3Dスタジオ` : t`3Dスタジオ（構図エディタ）`}
      </span>
      {!props.isCompact && (
        <>
          <span
            className={tabClass(false, true)}
            title={t`準備中`}
            aria-disabled="true"
          >
            <ImageIcon className="size-4" />
            {t`画像から構図`}
            <span className="rounded bg-muted px-1 text-[10px]">{t`準備中`}</span>
          </span>
          <span
            className={tabClass(false, true)}
            title={t`準備中`}
            aria-disabled="true"
          >
            <Layers3Icon className="size-4" />
            {t`一括生成`}
            <span className="rounded bg-muted px-1 text-[10px]">{t`準備中`}</span>
          </span>
        </>
      )}
    </nav>
  )
}
