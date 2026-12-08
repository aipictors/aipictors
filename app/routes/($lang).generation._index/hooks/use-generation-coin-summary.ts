import { useLingui } from "@lingui/react/macro"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  getViewerRequestHeaders,
  hasViewerRequestSession,
} from "~/lib/viewer-request-headers"
import { logWarn } from "~/routes/($lang).generation._index/utils/client-diagnostics-logger"
import {
  type CoinSummaryResponse,
  normalizeCoinSummary,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import {
  msUntilNextJstDayChange,
  shouldRefreshCoinSummaryOnFocus,
} from "~/routes/($lang).generation._index/utils/coin-summary-refresh-timing"
import {
  COINS_CHANGED_EVENT,
  fetchCoinSummaryShared,
} from "~/utils/fetch-coin-summary-shared"

/** 最後に残高を読めた時刻（画面に戻ったときに読み直すかの判定に使う） */
let lastCoinSummaryLoadedAt = 0

/**
 * コインの残高を読む（本日の付与があればトーストで伝える）
 */
export function useGenerationCoinSummary(props: { isLoggedIn: boolean }) {
  const { t } = useLingui()
  const [coinSummary, setCoinSummary] =
    useState<CoinSummaryResponse["data"]>(null)

  const initialGrantToastShownRef = useRef(false)

  const loadCoinSummary = async () => {
    if (!props.isLoggedIn && !hasViewerRequestSession()) {
      setCoinSummary(null)
      return
    }

    // ヘッダーのメニューと同時に開くので、同時に出た分は 1 回の通信にまとめる
    const response = await fetchCoinSummaryShared(
      await getViewerRequestHeaders(),
    )

    const json = (await response.json()) as CoinSummaryResponse
    if (!response.ok || json.error || json.data === null) {
      throw new Error(json.error ?? "Failed to load coins")
    }

    lastCoinSummaryLoadedAt = Date.now()
    setCoinSummary(normalizeCoinSummary(json.data))

    if (json.data.granted && !initialGrantToastShownRef.current) {
      initialGrantToastShownRef.current = true
      const grantedCoins =
        json.data.grantedFreeCoins + json.data.grantedPremiumCoins
      toast(
        t`本日の付与コインとして${grantedCoins}コインが付与されました。本日24:00まで有効です。`,
        { position: "top-center" },
      )
    }
  }

  return { coinSummary, loadCoinSummary }
}

/**
 * 画面を開いたとき・生成を頼んだとき・結果が届いたとき・画面に戻ったとき（別のタブで推しを送った・受け取ったなど）・
 * 日付が変わったとき（毎日分の失効・付与）に残高を読み直す
 */
export function useGenerationCoinSummaryRefresh(props: {
  isLoggedIn: boolean
  loadCoinSummary: () => Promise<void>
}) {
  const { isLoggedIn, loadCoinSummary } = props

  useEffect(() => {
    loadCoinSummary().catch((error) => {
      if (error instanceof Error) {
        logWarn({
          source: "GenerationSubmit",
          message: "Failed to load coin summary",
          details: { message: error.message },
        })
      }
    })
  }, [isLoggedIn])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const onTaskRequested = () => {
      loadCoinSummary().catch((error) => {
        if (error instanceof Error) {
          logWarn({
            source: "GenerationSubmit",
            message: "Failed to refresh coin summary after task update",
            details: { message: error.message },
          })
        }
      })
    }

    window.addEventListener("generation:task-requested", onTaskRequested)
    return () => {
      window.removeEventListener("generation:task-requested", onTaskRequested)
    }
  }, [isLoggedIn])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const onResultArrived = () => {
      loadCoinSummary().catch((error) => {
        if (error instanceof Error) {
          logWarn({
            source: "GenerationSubmit",
            message: "Failed to refresh coin summary after result update",
            details: { message: error.message },
          })
        }
      })
    }

    window.addEventListener("generation:result-arrived", onResultArrived)
    return () => {
      window.removeEventListener("generation:result-arrived", onResultArrived)
    }
  }, [isLoggedIn])

  useEffect(() => {
    if (typeof window === "undefined" || !isLoggedIn) {
      return
    }

    const refresh = (reason: string) => {
      loadCoinSummary().catch((error) => {
        if (error instanceof Error) {
          logWarn({
            source: "GenerationSubmit",
            message: `Failed to refresh coin summary (${reason})`,
            details: { message: error.message },
          })
        }
      })
    }

    // 生成画面を開いたまま別のタブ・ページで推しを送る・受け取ると、ボタンの残高が古いままになる
    const onFocus = () => {
      if (document.visibilityState === "hidden") return
      if (
        !shouldRefreshCoinSummaryOnFocus({
          now: Date.now(),
          lastLoadedAt: lastCoinSummaryLoadedAt,
        })
      ) {
        return
      }
      refresh("focus")
    }

    // 開いたまま日付をまたぐと、失効した毎日分が残高に残って見える
    let dayChangeTimer: ReturnType<typeof setTimeout> | null = null
    const scheduleDayChange = () => {
      dayChangeTimer = setTimeout(() => {
        refresh("day-change")
        scheduleDayChange()
      }, msUntilNextJstDayChange(Date.now()))
    }
    scheduleDayChange()

    // 同じタブで推しを送ったとき
    const onCoinsChanged = () => refresh("coins-changed")

    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onFocus)
    window.addEventListener(COINS_CHANGED_EVENT, onCoinsChanged)
    return () => {
      window.removeEventListener("focus", onFocus)
      window.removeEventListener(COINS_CHANGED_EVENT, onCoinsChanged)
      document.removeEventListener("visibilitychange", onFocus)
      if (dayChangeTimer !== null) clearTimeout(dayChangeTimer)
    }
  }, [isLoggedIn])
}
