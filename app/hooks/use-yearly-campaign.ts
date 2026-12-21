import { useEffect, useState } from "react"
import { useFirstMonthOffer } from "~/hooks/use-first-month-offer"

/**
 * 期間限定の年払いキャンペーン（年末年始など）
 * 決済のときに aipictors-api（lib/yearly-campaign.ts）がクーポンを付ける。期間・割引率はそちらとそろえる
 * 止め方: isEnabled を false にする（API 側は YEARLY_CAMPAIGN_COUPON_ID を空に）
 */
export const YEARLY_CAMPAIGN = {
  isEnabled: false,
  // JST
  startTime: "2026-12-25T00:00:00+09:00",
  endTime: "2027-01-11T23:59:59+09:00",
  /** 通常の年額からさらに引く割合（%） */
  percentOff: 20,
} as const

const isInPeriod = (now: number) =>
  YEARLY_CAMPAIGN.isEnabled &&
  now >= Date.parse(YEARLY_CAMPAIGN.startTime) &&
  now <= Date.parse(YEARLY_CAMPAIGN.endTime)

/**
 * キャンペーン中の 1 年目の年額（円・切り捨て。Stripe の percent_off と同じ丸め）
 */
export const toYearlyCampaignPrice = (yearlyPrice: number) =>
  Math.floor((yearlyPrice * (100 - YEARLY_CAMPAIGN.percentOff)) / 100)

/**
 * 月払い 12 か月分と比べて何 % 安いか（表示用・切り捨て）
 */
export const toYearlyCampaignOffRate = (
  monthlyPrice: number,
  yearlyPrice: number,
) =>
  Math.floor(
    (1 - toYearlyCampaignPrice(yearlyPrice) / (monthlyPrice * 12)) * 100,
  )

/**
 * isActive: キャンペーン期間中（帯を出す）
 * isEligible: この人の年払いが割引になる（ログインしていない人・今プランに入っていない人）
 */
export function useYearlyCampaign() {
  // サーバーとブラウザで時刻がずれて表示が変わらないよう、期間の判定は表示のあとにする
  const [isActive, setIsActive] = useState(false)
  const isFreeUser = useFirstMonthOffer()

  useEffect(() => {
    setIsActive(isInPeriod(Date.now()))
  }, [])

  return {
    isActive,
    isEligible: isActive && isFreeUser,
    percentOff: YEARLY_CAMPAIGN.percentOff,
    endTime: YEARLY_CAMPAIGN.endTime,
  }
}
