import { getAuth, getIdToken } from "firebase/auth"
import { useEffect, useState } from "react"

/**
 * 継続特典（aipictors-api の lib/loyalty-tenure.ts と同じ段階）。
 * 2026-12-09 のアップデートから、有料プラン（お試しを除く）を続けた日数で数える。30 日ごとに「◯か月目」が進む
 */
export const LOYALTY_START_DATE_TEXT = "2026年12月9日"

export type LoyaltyPerkKey = "frame" | "protect" | "badge" | "header_frame"

export type LoyaltyStatus = {
  activeDays: number
  months: number
  startedAt: number | null
  coinBonusRate: number
  protectBonus: number
  frameGranted: boolean
  next: { months: number; perk: LoyaltyPerkKey; daysLeft: number } | null
}

export const LOYALTY_MILESTONE_MONTHS = [2, 3, 6, 12] as const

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
