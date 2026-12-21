import { useLingui } from "@lingui/react/macro"
import {
  toYearlyCampaignOffRate,
  useYearlyCampaign,
} from "~/hooks/use-yearly-campaign"
import { cn } from "~/lib/utils"
import type { BillingInterval } from "~/routes/($lang)._main.plus._index/utils/plan-specs"

type Props = {
  value: BillingInterval
  onChange(value: BillingInterval): void
}

/**
 * プランの月払い・年払いの切り替え
 */
export function BillingIntervalToggle(props: Props) {
  const { t } = useLingui()
  const yearlyCampaign = useYearlyCampaign()

  const options: { value: BillingInterval; label: string; note?: string }[] = [
    { value: "month", label: t`月払い` },
    {
      value: "year",
      label: t`年払い`,
      // キャンペーン中は月払い 12 か月分と比べた割合（どのプランも年額 = 月額 10 か月分なので同じ）
      note: yearlyCampaign.isEligible
        ? t`最大${toYearlyCampaignOffRate(480, 4800)}%オフ`
        : t`2か月分おトク`,
    },
  ]

  return (
    <div className="flex justify-center pb-2">
      <div
        role="radiogroup"
        aria-label={t`支払い方法`}
        className="inline-flex rounded-full border bg-muted/60 p-1"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={props.value === option.value}
            onClick={() => props.onChange(option.value)}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full px-4 font-bold text-sm transition-colors motion-reduce:transition-none",
              props.value === option.value
                ? "bg-background text-foreground shadow"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
            {option.note && (
              <span className="rounded-full bg-fuchsia-600 px-1.5 py-0.5 font-bold text-[10px] text-white">
                {option.note}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
