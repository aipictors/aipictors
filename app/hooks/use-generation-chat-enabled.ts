import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/** 1 回の画面表示で 1 回だけ聞く（切り替えの部品がいくつあっても） */
let cached: { key: string; promise: Promise<boolean> } | null = null

const fetchEnabled = (key: string) => {
  if (cached?.key === key) return cached.promise
  const promise = (async () => {
    try {
      // 未ログインだと getViewerRequestHeaders は「Login required」で投げる。そのときはヘッダーなしで聞く
      // （サーバーは未ログインでも公開中かを答える。投げたままだと未ログインの人に入口が出なかった）
      const headers = await getViewerRequestHeaders().catch(
        () => ({}) as Record<string, string>,
      )
      const response = await fetch("/api/generation/chat/usage", { headers })
      const json = (await response.json().catch(() => null)) as {
        data?: { enabled?: boolean } | null
      } | null
      return response.ok && json?.data?.enabled === true
    } catch {
      return false
    }
  })()
  cached = { key, promise }
  return promise
}

/**
 * 「対話で作る」の機能フラグ（aipictors-api の GENERATION_CHAT_ENABLED など）。
 * 止めたとき・読めないときは false（入口を出さない。従来の生成画面はそのまま）
 */
export function useGenerationChatEnabled() {
  const auth = useContext(AuthContext)
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    if (auth.isLoading) return
    let isCancelled = false
    void fetchEnabled(auth.isLoggedIn ? "in" : "out").then((value) => {
      if (!isCancelled) setEnabled(value)
    })
    return () => {
      isCancelled = true
    }
  }, [auth.isLoading, auth.isLoggedIn])
  return enabled
}
