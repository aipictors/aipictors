import { useLingui } from "@lingui/react/macro"
import { GiftIcon } from "lucide-react"
import {
  toYearlyCampaignOffRate,
  useYearlyCampaign,
} from "~/hooks/use-yearly-campaign"

/**
 * 年払いキャンペーン（年末年始など）の帯。期間中で、割引の対象の人にだけ出す
 */
export function YearlyCampaignBanner() {
  const { t } = useLingui()
  const campaign = useYearlyCampaign()

  if (!campaign.isEligible) return null

  const end = new Date(campaign.endTime)
  // 終わりの日は JST の日付で書く
  const endText = new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  }).format(end)
  const offRate = toYearlyCampaignOffRate(480, 4800)

  return (
    <a
      href="#plans"
      className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 px-4 py-3 text-white shadow-lg shadow-rose-500/20 transition-opacity hover:opacity-95"
    >
      <GiftIcon className="size-8 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-extrabold text-base leading-tight md:text-lg">
          {t`年末年始キャンペーン　年払いが最大${offRate}%オフ`}
        </p>
        <p className="mt-0.5 text-white/90 text-xs md:text-sm">
          {t`${endText}まで。はじめての方・以前入っていた方の1年目がおトクになります`}
        </p>
      </div>
      <span className="hidden shrink-0 rounded-full bg-white px-3 py-1.5 font-bold text-rose-600 text-sm md:inline">
        {t`プランを見る`}
      </span>
    </a>
  )
}
