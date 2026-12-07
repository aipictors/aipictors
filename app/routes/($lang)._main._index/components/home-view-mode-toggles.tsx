import { useLingui } from "@lingui/react/macro"
import {
  LayoutList,
  Maximize2,
  MousePointerClick,
  Rows3,
  Settings2Icon,
} from "lucide-react"
import { GridLayoutToggle } from "~/components/grid-layout-toggle"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { ViewerRatingToggle } from "~/components/viewer-rating-toggle"
import { cn } from "~/lib/utils"

type Props = {
  /** ページ切り替え表示か（undefined なら切り替えを出さない） */
  isPagination?: boolean
  onPaginationChange?: (isPagination: boolean) => void
  /** 作品の開き方（undefined なら切り替えを出さない） */
  isDialogMode?: boolean
  onDialogModeChange?: (isDialogMode: boolean) => void
  className?: string
  /** 「表示」の前に並べるボタン（フォロー新着の「管理」など） */
  leading?: React.ReactNode
  /**
   * 一覧の R-15（R18 の一覧では R18G）を出す・隠すボタンを並べる（undefined なら出さない）
   * タブの横ではなく、一覧の上の絞り込みや表示の切り替えと同じ行に置く
   */
  ratingMode?: "normal" | "sensitive"
}

/**
 * 一覧の表示の切り替え（サムネイルの並べ方、続けて表示／ページごと、作品をダイアログで開く／ページで開く）
 * 以前は絞り込み欄の中やタブごとにばらばらに置いていて、見つけにくかった
 * スマホでは 2 行になって作品が下がるので、「表示」ボタンの中にまとめる
 */
export function HomeViewModeToggles(props: Props) {
  const { t } = useLingui()

  const itemClass = (isActive: boolean) =>
    cn(
      "flex h-7 items-center gap-1 rounded-full px-2 font-medium text-xs transition-colors sm:gap-1.5 sm:px-2.5",
      isActive
        ? "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    )

  const controls = (
    <>
      <GridLayoutToggle />
      {props.isPagination !== undefined && props.onPaginationChange && (
        <fieldset className="inline-flex rounded-full border bg-muted/40 p-0.5">
          <legend className="sr-only">{t`一覧の表示`}</legend>
          <button
            type="button"
            aria-pressed={!props.isPagination}
            title={t`下にスクロールして続けて表示`}
            onClick={() => props.onPaginationChange?.(false)}
            className={itemClass(!props.isPagination)}
          >
            <Rows3 className="size-3.5" />
            <span className="hidden sm:inline">{t`続けて表示`}</span>
          </button>
          <button
            type="button"
            aria-pressed={props.isPagination}
            title={t`ページごとに表示`}
            onClick={() => props.onPaginationChange?.(true)}
            className={itemClass(props.isPagination)}
          >
            <LayoutList className="size-3.5" />
            <span className="hidden sm:inline">
              {t({ message: "ページ", context: "Pages" })}
            </span>
          </button>
        </fieldset>
      )}
      {props.isDialogMode !== undefined && (
        <fieldset className="inline-flex rounded-full border bg-muted/40 p-0.5">
          <legend className="sr-only">{t`作品の開き方`}</legend>
          <button
            type="button"
            aria-pressed={props.isDialogMode}
            title={t`一覧のまま作品を開き、前後の作品へすぐ移れます`}
            onClick={() => props.onDialogModeChange?.(true)}
            className={itemClass(props.isDialogMode)}
          >
            <Maximize2 className="size-3.5" />
            {t`ダイアログ`}
          </button>
          <button
            type="button"
            aria-pressed={!props.isDialogMode}
            title={t`作品ページに移動して開きます`}
            onClick={() => props.onDialogModeChange?.(false)}
            className={itemClass(!props.isDialogMode)}
          >
            <MousePointerClick className="size-3.5" />
            {t`ページ`}
          </button>
        </fieldset>
      )}
    </>
  )

  return (
    <div className={cn("flex items-center gap-1.5", props.className)}>
      {/* スマホでも「表示」の中に隠さず外に出す。ほかのボタンと押し間違えないよう先頭に置いて区切り線で離す */}
      {props.ratingMode && (
        <ViewerRatingToggle
          mode={props.ratingMode}
          divider="end"
          className="mr-0.5"
        />
      )}
      {props.leading}
      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        {controls}
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-8 items-center gap-1 rounded-full border bg-muted/40 px-3 font-medium text-xs sm:hidden"
          >
            <Settings2Icon className="size-3.5" />
            {t({ message: "表示", context: "Display" })}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="flex w-auto max-w-[calc(100vw-2rem)] flex-col items-start gap-2"
        >
          {controls}
        </PopoverContent>
      </Popover>
    </div>
  )
}
