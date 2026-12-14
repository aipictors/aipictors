import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/**
 * 決済画面（Stripe）から戻ったときの結果
 * - paid: コインが付いた
 * - unpaid: コンビニ払いなど、まだ払われていない
 * - pending: 確認中・混み合っていて反映待ち
 * - failed: 確かめられなかった
 */
export type PremiumCoinCheckoutResult = "paid" | "unpaid" | "pending" | "failed"

/**
 * 決済画面から戻ったとき、支払いが済んだかを確かめてコインを反映する（/api/stripe/premium-coins-confirm）。
 * 戻ってきただけでは払われたとは限らないので、結果を見てから知らせる
 */
export const confirmPremiumCoinCheckout = async (
  sessionId: string,
): Promise<PremiumCoinCheckoutResult> => {
  try {
    const headers = await getViewerRequestHeaders({
      includeJsonContentType: true,
    })
    const response = await fetch("/api/stripe/premium-coins-confirm", {
      method: "POST",
      headers,
      body: JSON.stringify({ sessionId }),
    })
    const json = (await response.json()) as {
      error: string | null
      data?: { reflected?: boolean; paymentStatus?: string } | null
    }
    if (response.ok && !json.error && json.data?.reflected === true) {
      return "paid"
    }
    const paymentStatus = json.data?.paymentStatus
    if (paymentStatus === "unpaid") return "unpaid"
    if (paymentStatus === "pending" || paymentStatus === "rate_limited") {
      return "pending"
    }
    return "failed"
  } catch {
    return "failed"
  }
}
