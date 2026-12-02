import { useLingui } from "@lingui/react/macro"
import {
  GACHA_RARITIES,
  type GachaRarity,
} from "~/components/gacha/gacha-direction"
import { cn } from "~/lib/utils"

type Props = {
  /** 持っている枠のレアリティ（重複あり。数を数える） */
  rarities: GachaRarity[]
  value: GachaRarity | null
  onChange(value: GachaRarity | null): void
  className?: string
}

/**
 * ガチャの枠をレアリティで絞り込むチップ。持っているレアリティだけ、高い順に件数つきで出す
 */
export function FrameRarityFilter(props: Props) {
  const { t } = useLingui()
  const counts = new Map<GachaRarity, number>()
  for (const rarity of props.rarities) {
    counts.set(rarity, (counts.get(rarity) ?? 0) + 1)
  }
  const options = [...GACHA_RARITIES].reverse().filter((r) => counts.has(r))

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1", props.className)}
      role="group"
      aria-label={t`レアリティで絞り込む`}
    >
      <span className="mr-1 text-muted-foreground text-xs">{t`レアリティ`}</span>
      <RarityChip
        isSelected={props.value === null}
        onClick={() => props.onChange(null)}
      >
        {t`すべて`}
      </RarityChip>
      {options.map((rarity) => (
        <RarityChip
          key={rarity}
          isSelected={props.value === rarity}
          onClick={() => props.onChange(props.value === rarity ? null : rarity)}
        >
          <span className="font-bold">{rarity}</span>
          <span className="tabular-nums opacity-70">{counts.get(rarity)}</span>
        </RarityChip>
      ))}
    </div>
  )
}

function RarityChip(props: {
  isSelected: boolean
  onClick(): void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={props.isSelected}
      onClick={props.onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors",
        props.isSelected
          ? "border-foreground bg-foreground text-background"
          : "text-muted-foreground hover:bg-muted",
      )}
    >
      {props.children}
    </button>
  )
}
