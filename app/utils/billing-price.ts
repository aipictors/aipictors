import {
  type ApproxCurrency,
  toApproxPriceText,
} from "~/utils/approx-local-price"

/** 契約中の自動更新が請求される通貨（API の billing-currency）。取れなければ null */
export type SubscriptionBilling = {
  /** jpy か、Adaptive Pricing の現地通貨（小文字） */
  currency: string
  /** 直近の支払いからの 1 円あたりのレート（現地通貨の契約で支払いがまだなら null） */
  ratePerJpy: number | null
}

/**
 * プラン変更・次回の請求など、Stripe の決済画面を通らずに請求する金額の出し方。
 * - 円の契約: 円（海外の人でも。実際に円で請求されるので目安を添えない）
 * - 現地通貨の契約: その通貨の額。請求のたびに Stripe がそのときのレートで決めるので、前回の支払いのレートでの目安（≈）
 * - 取れない・現地通貨のレートがない: 円に、見ている人の国の通貨の目安を添える
 * 日本語の表示で円の契約（または不明）のときは null（今まで通り「◯円」の文を使う）
 */
export const toBillingPriceText = (props: {
  yen: number
  billing: SubscriptionBilling | null
  locale: string
  isDefaultLocale: boolean
  /** 見ている人の国の通貨の目安（use-approx-price-text） */
  approx: ApproxCurrency
  /**
   * 現地通貨の契約でも、確定している円の額を主に出して現地通貨の目安を添える（例「¥990 (≈ ₩8,605)」）。
   * プラン変更の確認で、今お支払いする額・更新時の額に使う（確定前に見せる額＝請求の基になる額にする）
   */
  isYenFirst?: boolean
}): string | null => {
  const { yen, billing, locale, isDefaultLocale, approx, isYenFirst } = props
  const isJpy = billing === null || billing.currency.toLowerCase() === "jpy"
  if (isDefaultLocale && isJpy) return null
  const yenText = `¥${yen.toLocaleString("en-US")}`
  if (billing !== null && isJpy) return yenText
  if (billing !== null && billing.ratePerJpy !== null) {
    const currency = billing.currency.toUpperCase()
    try {
      const text = new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
      }).format(yen * billing.ratePerJpy)
      return isYenFirst ? `${yenText} (≈ ${text})` : `≈ ${text}`
    } catch {
      // 知らない通貨は円で出す
    }
  }
  return approx.currency === "JPY"
    ? yenText
    : `${yenText} (${toApproxPriceText(yen, approx, locale)})`
}

/** 現地通貨で請求される契約か（確認の画面に「請求時のレートで換算」の一言を出す） */
export const isForeignBilling = (billing: SubscriptionBilling | null) =>
  billing !== null && billing.currency.toLowerCase() !== "jpy"
