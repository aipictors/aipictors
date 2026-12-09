import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"

type Props = {
  isR18Mode: boolean
  onToggle: () => void
}

/**
 * 参加作品の「全年齢 | R18」の切り替え（ヘッダーの切り替えと同じ 2 択の形）。
 * 押すと全年齢版・R18 版のイベントページへ移る（年齢確認は SensitiveToggle が出す）
 */
export function EventRatingSegment(props: Props): React.ReactNode {
  const { t } = useLingui()

  const itemClassName = (isActive: boolean, isR18: boolean) =>
    cn(
      "inline-flex h-7 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 font-bold text-xs transition-colors motion-reduce:transition-none",
      isActive
        ? isR18
          ? "bg-background text-rose-600 shadow-sm dark:text-rose-400"
          : "bg-background text-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground",
    )

  return (
    <div
      role="radiogroup"
      aria-label={t`参加作品の年齢区分`}
      className="inline-flex h-8 shrink-0 items-center rounded-full bg-muted p-0.5"
    >
      <button
        type="button"
        role="radio"
        aria-checked={!props.isR18Mode}
        className={itemClassName(!props.isR18Mode, false)}
        onClick={() => {
          if (props.isR18Mode) props.onToggle()
        }}
      >
        {t`全年齢`}
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={props.isR18Mode}
        className={itemClassName(props.isR18Mode, true)}
        onClick={() => {
          if (!props.isR18Mode) props.onToggle()
        }}
      >
        R18
      </button>
    </div>
  )
}
