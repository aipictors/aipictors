import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { AuthContext } from "~/contexts/auth-context"
import type { CheckoutPassType } from "~/hooks/use-pass-checkout"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type { BillingInterval } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import type { PrepaidPassStatus } from "~/routes/api.stripe.prepaid-pass/route"
import {
  getCheckoutLocale,
  rememberCheckoutLocale,
} from "~/utils/checkout-locale"

// 同じ画面の複数の場所で使うので、1 回取った結果を使い回す
let cachedStatus: PrepaidPassStatus | null = null
let pendingStatus: Promise<PrepaidPassStatus | null> | null = null

const fetchStatus = async () => {
  const headers = await getViewerRequestHeaders()
  const response = await fetch("/api/stripe/prepaid-pass", { headers })
  const json = (await response.json().catch(() => null)) as {
    data: PrepaidPassStatus | null
  } | null
  return json?.data ?? null
}

/**
 * 自動更新なしのプラン（PayPay などの 1 回払いで買う 1 か月・1 年のパス）
 * Stripe の PayPay は自動更新の支払いに使えないため、プランの期間を 1 回払いで買えるようにしている
 */
export function usePrepaidPass() {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  // サーバーのエラー文は日本語なので、ほかの言語では固定の文を出す
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE

  const [status, setStatus] = useState<PrepaidPassStatus | null>(cachedStatus)

  const [loadingKey, setLoadingKey] = useState<string | null>(null)

  useEffect(() => {
    if (authContext.isLoading || authContext.isNotLoggedIn) return
    if (cachedStatus) return
    pendingStatus = pendingStatus ?? fetchStatus().catch(() => null)
    pendingStatus.then((value) => {
      cachedStatus = value
      setStatus(value)
    })
  }, [authContext.isLoading, authContext.isNotLoggedIn])

  const startCheckout = async (
    passType: CheckoutPassType,
    interval: BillingInterval,
  ) => {
    setLoadingKey(`${passType}:${interval}`)
    try {
      const headers = await getViewerRequestHeaders({
        includeJsonContentType: true,
      })
      const response = await fetch("/api/stripe/prepaid-pass", {
        method: "POST",
        headers,
        body: JSON.stringify({
          passType,
          interval,
          locale: getCheckoutLocale(),
        }),
      })
      const json = (await response.json().catch(() => null)) as {
        error: string | null
        data: { url: string } | null
      } | null
      if (!response.ok || !json?.data?.url) {
        toast(
          (isDefaultLocale ? json?.error : null) ??
            t`決済画面を開けませんでした。`,
        )
        return
      }
      rememberCheckoutLocale()
      window.location.assign(json.data.url)
    } catch (error) {
      toast(
        toDisplayErrorMessage(error, t`エラーが発生しました。`),
      )
    } finally {
      setLoadingKey(null)
    }
  }

  return {
    status,
    isLoggedIn: authContext.isLoggedIn,
    startCheckout,
    isLoading: loadingKey !== null,
    isLoadingFor: (passType: CheckoutPassType, interval: BillingInterval) =>
      loadingKey === `${passType}:${interval}`,
  }
}
