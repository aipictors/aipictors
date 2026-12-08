import { toResizedImageUrl } from "~/utils/resized-image-url"
import { useLingui } from "@lingui/react/macro"
import { forwardRef } from "react"
import { cn } from "~/lib/utils"
import { toPhotoCompositeSampleUrl } from "~/routes/($lang).generation._index/utils/photo-composite-catalog"

/** 入口に並べる見本（コンビニ・駅・公園）。どんな絵になるかが一目で分かる */
const entryMaterialIds = ["conv", "station", "park"] as const

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** 合成の設定が入っているとき */
  isActive: boolean
  /** 並べる見本の枚数（1〜3） */
  thumbCount?: number
}

/**
 * 「写真にキャラを合成」の入口。見本のサムネと一行のラベルを 1 つのボタンにする（ダイアログを開く）
 */
export const PhotoCompositeEntry = forwardRef<HTMLButtonElement, Props>(
  function PhotoCompositeEntry(
    { isActive, thumbCount = 3, className, ...rest },
    ref,
  ) {
    const { t } = useLingui()
    const ids = entryMaterialIds.slice(0, thumbCount)
    return (
      <button
        ref={ref}
        type="button"
        aria-pressed={isActive}
        title={t`実写の写真にイラストのキャラを置きます`}
        className={cn(
          "flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border bg-background pr-3 pl-1.5 text-sm shadow-sm transition-colors hover:bg-muted/60",
          isActive
            ? "border-fuchsia-400 text-fuchsia-600 dark:text-fuchsia-300"
            : "border-input text-foreground",
          className,
        )}
        {...rest}
      >
        <span className="flex shrink-0 -space-x-2">
          {ids.map((id) => (
            <img
              key={id}
              src={toResizedImageUrl(toPhotoCompositeSampleUrl(id, 0), 96)}
              alt=""
              loading="lazy"
              className="size-8 rounded-full border-2 border-background object-cover object-[50%_70%]"
            />
          ))}
        </span>
        <span className="font-medium">{t`写真に合成`}</span>
      </button>
    )
  },
)
