import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type { FirstStepsStatus } from "~/routes/api.first-steps/route"

/** 画面を移るたびに読み直さないよう、同じ状態を 60 秒使い回す */
const CACHE_MS = 60_000
/** 登録から日がたった人・全部済んだ人は、このブラウザでは二度と聞かない */
const DONE_KEY = (userId: string) => `aip-first-steps-done:${userId}`
const DISMISS_KEY = (userId: string) => `aip-first-steps-dismissed:${userId}`

let cache: { userId: string; at: number; data: FirstStepsStatus } | null = null
let inflight: {
  userId: string
  promise: Promise<FirstStepsStatus | null>
} | null = null

const readFlag = (key: string) => {
  try {
    return window.localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

const writeFlag = (key: string) => {
  try {
    window.localStorage.setItem(key, String(Date.now()))
  } catch {}
}

const fetchFirstSteps = async (userId: string) => {
  if (inflight?.userId === userId) return inflight.promise
  const promise = (async () => {
    try {
      const response = await fetch("/api/first-steps", {
        method: "POST",
        headers: await getViewerRequestHeaders({
          includeJsonContentType: true,
        }),
        body: "{}",
      })
      const json = (await response.json().catch(() => null)) as {
        data: FirstStepsStatus | null
      } | null
      return json?.data ?? null
    } catch {
      return null
    } finally {
      inflight = null
    }
  })()
  inflight = { userId, promise }
  return promise
}

const isAllDone = (data: FirstStepsStatus) =>
  data.steps !== undefined && Object.values(data.steps).every(Boolean)

/**
 * 登録したばかりの人の「はじめの一歩」の進み具合。対象外（登録から 14 日より後）・全部済んだ・閉じた人は null。
 * 対象外と全部済んだことはブラウザに覚えて、次からは問い合わせない（ほとんどのログイン中の人は 1 回だけ）
 */
export function useFirstSteps() {
  const authContext = useContext(AuthContext)
  const userId = authContext.isLoggedIn ? authContext.userId : null
  const [status, setStatus] = useState<FirstStepsStatus | null>(null)

  useEffect(() => {
    if (userId === null) {
      setStatus(null)
      return
    }
    if (readFlag(DONE_KEY(userId)) || readFlag(DISMISS_KEY(userId))) {
      setStatus(null)
      return
    }
    if (
      cache !== null &&
      cache.userId === userId &&
      Date.now() - cache.at < CACHE_MS
    ) {
      setStatus(cache.data.eligible ? cache.data : null)
      return
    }
    let isCancelled = false
    void fetchFirstSteps(userId).then((data) => {
      if (isCancelled || data === null) return
      cache = { userId, at: Date.now(), data }
      if (!data.eligible || isAllDone(data)) {
        writeFlag(DONE_KEY(userId))
        // 全部済んだ回は、最後の一つに印が付いたところを見せるため 1 回だけ出す
        setStatus(data.eligible ? data : null)
        return
      }
      setStatus(data)
    })
    return () => {
      isCancelled = true
    }
  }, [userId])

  const dismiss = () => {
    if (userId !== null) writeFlag(DISMISS_KEY(userId))
    setStatus(null)
  }

  return { status, dismiss }
}
