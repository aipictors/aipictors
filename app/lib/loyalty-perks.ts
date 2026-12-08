import { getAuth, getIdToken } from "firebase/auth"
import { useEffect, useState } from "react"

/**
 * 継続特典（aipictors-api の lib/loyalty-tenure.ts と同じ段階）。
 * 有料プラン（お試しを除く）を続けた日数で数える（今の契約者は過去から続いている期間も含む）。30 日ごとに「◯か月目」が進む
 */
export type LoyaltyPerkKey = "frame" | "protect" | "coins" | "header_frame"

export type LoyaltyStatus = {
  activeDays: number
  months: number
  startedAt: number | null
  coinBonusRate: number
  protectBonus: number
  frameGranted: boolean
  next: { months: number; perk: LoyaltyPerkKey; daysLeft: number } | null
  /** 過去を含めて一番長く続いた日数（継続の実績バッジ） */
  bestDays?: number
  nextBadge?: { days: number; daysLeft: number } | null
}

/** 継続の実績バッジ（aipictors-system の plan-tenure と同じ） */
export const PLAN_TENURE_BADGES = [
  { days: 30, rank: "ROOKIE" },
  { days: 90, rank: "REGULAR" },
  { days: 180, rank: "MASTER" },
  { days: 365, rank: "LEGEND" },
  { days: 730, rank: "GOD" },
  { days: 1095, rank: "MYTHIC" },
  { days: 1460, rank: "ETERNAL" },
  { days: 1825, rank: "INFINITY" },
] as const

export const LOYALTY_MILESTONE_MONTHS = [2, 3, 6, 12, 18, 24, 36] as const

/** 3 か月目から保護できる枚数に足す数（aipictors-system の LOYALTY_PROTECT_BONUS と同じ） */
export const LOYALTY_PROTECT_BONUS = 50

const loyaltyCache: { userId: string | null; value: LoyaltyStatus | null } = {
  userId: null,
  value: null,
}

/**
 * 自分の継続特典の状態（ログインしていない・取れないときは null）
 */
export function useLoyaltyStatus(enabled = true) {
  const [status, setStatus] = useState<LoyaltyStatus | null>(
    loyaltyCache.value,
  )
  useEffect(() => {
    if (!enabled) return
    let isCancelled = false
    const load = async () => {
      const user = getAuth().currentUser
      if (!user) return
      if (loyaltyCache.userId === user.uid && loyaltyCache.value) {
        setStatus(loyaltyCache.value)
        return
      }
      try {
        const token = await getIdToken(user)
        const response = await fetch("/api/stripe/subscription-loyalty", {
          headers: { authorization: `Bearer ${token}` },
        })
        if (!response.ok) return
        const json = (await response.json()) as { data: LoyaltyStatus | null }
        if (isCancelled || !json.data) return
        loyaltyCache.userId = user.uid
        loyaltyCache.value = json.data
        setStatus(json.data)
      } catch {
        // 表示が出ないだけ
      }
    }
    void load()
    const unsubscribe = getAuth().onAuthStateChanged(() => void load())
    return () => {
      isCancelled = true
      unsubscribe()
    }
  }, [enabled])
  return status
}
