import { isSupportedLocale } from "~/i18n/locales"
import {
  buildLocalePath,
  getPathLocale,
  toContentLang,
} from "~/utils/locale-path"

/**
 * 決済画面（Stripe）から戻る URL は日本語のページ（/plus/success など）に決まっているので、
 * 日本語以外のページから決済へ進んだことを覚えておき、戻ってきたらその言語のページへ移す
 */
const STORAGE_KEY = "aipictors-checkout-locale"

export function rememberCheckoutLocale() {
  try {
    const locale = getPathLocale(window.location.pathname)
    if (locale !== "ja") {
      window.sessionStorage.setItem(STORAGE_KEY, locale)
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY)
    }
  } catch (_error) {
    // 覚えておけなければ、日本語のページに戻るだけ
  }
}

/**
 * 日本語以外のページから決済へ進んでいて、今が日本語の URL なら、移る先のその言語の URL を返す（1 回だけ）
 */
export function takeCheckoutReturnPath(): string | null {
  let locale: string | null = null
  try {
    locale = window.sessionStorage.getItem(STORAGE_KEY)
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch (_error) {
    return null
  }
  if (!isSupportedLocale(locale) || locale === "ja") return null
  const { pathname, search } = window.location
  if (getPathLocale(pathname) !== "ja") return null
  return `${buildLocalePath(locale, pathname)}${search}`
}

/**
 * Stripe の画面（決済・カード変更）を出す言語。日本語以外のページなら "en"（API が受け取るのは ja / en）
 * /api/stripe/* の body に locale として渡す（渡さなくても、サーバーが呼び出し元のページから判断する）
 */
export function getCheckoutLocale(): "ja" | "en" {
  return toContentLang(getPathLocale(window.location.pathname))
}
