import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"
import {
  type StudioFidelity,
  studioFidelityLevels,
} from "~/routes/($lang).generation_.studio/utils/studio-fidelity"

type Props = {
  value: StudioFidelity
  onChange: (value: StudioFidelity) => void
  /** 暗い下ピルの上に出す（白い文字） */
  isOnDark?: boolean
}

/** ポーズの忠実さ（ゆるめ / ふつう / 忠実 / とても忠実）の 4 段 */
export function StudioFidelityChips(props: Props) {
  const { t } = useLingui()
  const labels: Record<StudioFidelity, string> = {
    0: t`ゆるめ`,
    1: t`ふつう`,
    2: t`忠実`,
    3: t`とても忠実`,
  }
  return (
    <div
      role="radiogroup"
      aria-label={t`ポーズの忠実さ`}
      data-testid="studio-fidelity-chips"
      className={cn(
        "pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full p-0.5 text-[11px]",
        props.isOnDark
          ? "bg-neutral-900/80 text-white/85 ring-1 ring-white/10 backdrop-blur"
          : "border bg-background",
      )}
    >
      <span
        className={cn(
          "shrink-0 pr-0.5 pl-2 font-medium",
          props.isOnDark ? "text-white/70" : "text-muted-foreground",
        )}
      >
        {t`ポーズの忠実さ`}
      </span>
      {studioFidelityLevels.map((level) => (
        <button
          key={level}
          type="button"
          role="radio"
          aria-checked={props.value === level}
          onClick={() => props.onChange(level)}
          data-testid={`studio-fidelity-${level}`}
          className={cn(
            "shrink-0 whitespace-nowrap rounded-full px-2 py-1 transition-colors",
            props.value === level
              ? "bg-fuchsia-500 font-bold text-white"
              : props.isOnDark
                ? "hover:bg-white/15"
                : "hover:bg-muted",
          )}
        >
          {labels[level]}
        </button>
      ))}
    </div>
  )
}
