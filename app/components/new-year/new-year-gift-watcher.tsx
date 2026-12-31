import { useLingui } from "@lingui/react/macro"
import { useContext, useEffect, useRef } from "react"
import { toast } from "sonner"
import { NEW_YEAR_AT } from "~/components/new-year/new-year-clock"
import { AuthContext } from "~/contexts/auth-context"
import { useNavigate } from "~/lib/app/locale-router"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type { NewYearGiftResult } from "~/routes/api.new-year-gift/route"

/** お年玉の終わり（日本時間の 2027/1/6 0:00。aipictors-api の lib/new-year-gift.ts と同じ） */
const GIFT_END_AT = Date.parse("2027-01-06T00:00:00+09:00")

const toStorageKey = (userId: string) => `aip-otoshidama-2027:${userId}`

/**
 * お年玉: 期間中にログインして開いた人が 1 回だけ受け取り、知らせを出す。
 * 年越しの前から開いていた人は、花火が終わったころに受け取る
 */
export function NewYearGiftWatcher() {
  const { t } = useLingui()
  const { userId } = useContext(AuthContext)
  const navigate = useNavigate()

  const notifyRef = useRef<(coins: number) => void>(() => {})
  notifyRef.current = (coins) => {
    toast(t`🎍 お年玉 ${coins} フリーコインをプレゼント！`, {
      description: t`1月31日まで使えます。今日の運勢もおみくじで占ってみてください。`,
      duration: 15_000,
      action: {
        label: t`おみくじを引く`,
        onClick: () => navigate("/omikuji"),
      },
    })
  }

  useEffect(() => {
    if (userId === null || Date.now() >= GIFT_END_AT) return
    const storageKey = toStorageKey(userId)
    try {
      if (window.localStorage.getItem(storageKey) !== null) return
    } catch {
      // 読めなければ、サーバーの記録だけで 1 回に絞る
    }
    const claim = async () => {
      try {
        const response = await fetch("/api/new-year-gift", {
          method: "POST",
          headers: await getViewerRequestHeaders({
            includeJsonContentType: true,
          }),
          body: "{}",
        })
        const json = (await response.json().catch(() => null)) as {
          data: NewYearGiftResult | null
        } | null
        const result = json?.data ?? null
        if (result === null || result.state === "closed") return
        try {
          window.localStorage.setItem(storageKey, result.state)
        } catch {
          // 保存できなくても、二重には付かない
        }
        if (result.state === "granted") notifyRef.current(result.coins)
      } catch {
        // 次に開いたときにもう一度
      }
    }
    const untilStart = NEW_YEAR_AT - Date.now()
    // 年越しの瞬間に開いている人の通信が集まらないように散らす
    const delay =
      untilStart > 0 ? untilStart + 22_000 + Math.random() * 60_000 : 1500
    const timer = setTimeout(claim, delay)
    return () => clearTimeout(timer)
  }, [userId])

  return null
}
