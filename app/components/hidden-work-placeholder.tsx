import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"

type Props = {
  /** 枠の縦横比（幅 / 高さ）。省略時は正方形 */
  aspectRatio?: number
  className?: string
}

/**
 * ブロックした人・ミュートした人の作品の枠（ランキングと同じ文言）。
 * 一覧の並びや順位がずれないよう、枠は残して中身だけ伏せる
 */
export function HiddenWorkPlaceholder(props: Props) {
  const { t } = useLingui()
  return (
    <div
      data-hidden-work
      className={cn(
        "flex w-full items-center justify-center rounded-xl bg-muted",
        props.className,
      )}
      style={{ aspectRatio: `${props.aspectRatio ?? 1}` }}
    >
      <p className="px-2 text-center text-muted-foreground text-xs">
        {t`ミュート・ブロック中のユーザーの作品`}
      </p>
    </div>
  )
}
