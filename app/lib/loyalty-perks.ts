import { getAuth, getIdToken, type User } from "firebase/auth"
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
  /** 今のプラン */
  currentPlan?: LoyaltyPlan | null
  /** 今のプランの段での累計 */
  planDays?: number
  planMonths?: number
  /** プランごとの累計と次の段 */
  ladders?: Record<
    LoyaltyPlan,
    { days: number; months: number; next: { months: number; daysLeft: number } | null }
  >
}

export type LoyaltyPlan = "LITE" | "STANDARD" | "PREMIUM"

/**
 * プランごとの段（aipictors-api lib/loyalty-tenure.ts の LOYALTY_LADDERS と同じ。各段はその月までの合計）。
 * 上のプランの日は下のプランにも数える。いくつかの段に届いていれば、いちばん良い特典が効く
 */
export const LOYALTY_LADDER_TABLE: {
  months: number
  LITE: { coin: number; protect: number }
  STANDARD: { coin: number; protect: number }
  PREMIUM: { coin: number; protect: number }
  frame?: string
}[] = [
  { months: 2, LITE: { coin: 0, protect: 0 }, STANDARD: { coin: 5, protect: 0 }, PREMIUM: { coin: 5, protect: 0 }, frame: "loyalty-laurel" },
  { months: 3, LITE: { coin: 0, protect: 30 }, STANDARD: { coin: 5, protect: 50 }, PREMIUM: { coin: 10, protect: 100 } },
  { months: 6, LITE: { coin: 5, protect: 30 }, STANDARD: { coin: 10, protect: 50 }, PREMIUM: { coin: 10, protect: 150 } },
  { months: 12, LITE: { coin: 5, protect: 30 }, STANDARD: { coin: 10, protect: 50 }, PREMIUM: { coin: 10, protect: 200 }, frame: "loyalty-crown" },
  { months: 18, LITE: { coin: 5, protect: 50 }, STANDARD: { coin: 10, protect: 100 }, PREMIUM: { coin: 10, protect: 250 } },
  { months: 24, LITE: { coin: 5, protect: 50 }, STANDARD: { coin: 10, protect: 100 }, PREMIUM: { coin: 10, protect: 250 }, frame: "loyalty-star" },
  { months: 36, LITE: { coin: 5, protect: 80 }, STANDARD: { coin: 10, protect: 150 }, PREMIUM: { coin: 10, protect: 300 }, frame: "loyalty-rainbow" },
]

/** 継続の実績バッジのシリーズ */
export const PLAN_TENURE_BADGE_SERIES = [
  { plan: "LITE", prefix: "plan-tenure" },
  { plan: "STANDARD", prefix: "standard-tenure" },
  { plan: "PREMIUM", prefix: "premium-tenure" },
] as const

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

const loyaltyCache: {
  userId: string | null
  value: LoyaltyStatus | null
  /** 取りに行っている途中の分（生成画面では 2〜3 か所が同時に呼び、同じ要求が並んでいた） */
  pending: { userId: string; promise: Promise<LoyaltyStatus | null> } | null
} = {
  userId: null,
  value: null,
  pending: null,
}

const fetchLoyaltyStatus = (user: User): Promise<LoyaltyStatus | null> => {
  if (loyaltyCache.pending?.userId === user.uid) {
    return loyaltyCache.pending.promise
  }
  const promise = (async () => {
    try {
      const token = await getIdToken(user)
      const response = await fetch("/api/stripe/subscription-loyalty", {
        headers: { authorization: `Bearer ${token}` },
      })
      if (!response.ok) return null
      const json = (await response.json()) as { data: LoyaltyStatus | null }
      if (json.data) {
        loyaltyCache.userId = user.uid
        loyaltyCache.value = json.data
      }
      return json.data
    } catch {
      // 表示が出ないだけ
      return null
    } finally {
      loyaltyCache.pending = null
    }
  })()
  loyaltyCache.pending = { userId: user.uid, promise }
  return promise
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
      const value = await fetchLoyaltyStatus(user)
      if (!isCancelled && value) setStatus(value)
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
