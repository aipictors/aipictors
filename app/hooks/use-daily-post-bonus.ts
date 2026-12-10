import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type { DailyPostBonusStatus } from "~/routes/api.daily-post-bonus.status/route"

/** 画面を移るたびに読み直さないよう、同じ状態を 60 秒使い回す（投稿直後の読み直し = reloadKey が 0 でないときは使わない） */
const CACHE_MS = 60_000
let cache: {
  userId: string | null
  at: number
  data: DailyPostBonusStatus
} | null = null

/**
 * 毎日の投稿ボーナスの状態（今日の達成・連続日数）
 * - /api/daily-post-bonus/status を使う。止めている間（enabled が false）と読めなかったときは null
 * - reloadKey が変わると読み直す（投稿完了の画面で、付与の確認待ちを読み直す）
 */
export function useDailyPostBonus(reloadKey = 0) {
  const authContext = useContext(AuthContext)
  const [status, setStatus] = useState<DailyPostBonusStatus | null>(null)

  useEffect(() => {
    // reloadKey は変わったときに読み直すためだけに依存へ入れている
    void reloadKey
    if (authContext.isLoading || authContext.isNotLoggedIn) {
      setStatus(null)
      return
    }
    let isCancelled = false
    if (
      reloadKey === 0 &&
      cache !== null &&
      cache.userId === authContext.userId &&
      Date.now() - cache.at < CACHE_MS
    ) {
      setStatus(cache.data.enabled ? cache.data : null)
      return
    }
    const load = async () => {
      try {
        const response = await fetch("/api/daily-post-bonus/status", {
          method: "POST",
          headers: await getViewerRequestHeaders({
            includeJsonContentType: true,
          }),
          body: "{}",
        })
        const json = (await response.json().catch(() => null)) as {
          data: DailyPostBonusStatus | null
        } | null
        if (isCancelled) return
        const data = json?.data ?? null
        if (data !== null) {
          cache = { userId: authContext.userId ?? null, at: Date.now(), data }
        }
        setStatus(data !== null && data.enabled ? data : null)
      } catch {
        if (!isCancelled) setStatus(null)
      }
    }
    void load()
    return () => {
      isCancelled = true
    }
  }, [
    authContext.isLoading,
    authContext.isNotLoggedIn,
    authContext.userId,
    reloadKey,
  ])

  return status
}
