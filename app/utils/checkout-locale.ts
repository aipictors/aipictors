import { DEFAULT_LOCALE, isSupportedLocale } from "~/lib/i18n/locales"
import { markCheckoutStarted } from "~/utils/checkout-recovery-storage"
import { buildLocalePath, getPathLocale } from "~/utils/locale-path"

/**
 * 決済画面（Stripe）から戻る URL は日本語のページ（/plus/success など）に決まっているので、
 * 日本語以外のページから決済へ進んだことを覚えておき、戻ってきたらその言語のページへ移す
 */
const STORAGE_KEY = "aipictors-checkout-locale"

export function rememberCheckoutLocale() {
  // 決済を途中でやめた人への「お手続きの続き」を確かめる間隔を短くする（app/utils/checkout-recovery-storage.ts）
  markCheckoutStarted()
  try {
    const locale = getPathLocale(window.location.pathname)
    if (locale !== DEFAULT_LOCALE) {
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
export function takeEnglishReturnPath(): string | null {
  let locale: string | null = null
  try {
    locale = window.sessionStorage.getItem(STORAGE_KEY)
    if (!isSupportedLocale(locale) || locale === DEFAULT_LOCALE) return null
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch (_error) {
    return null
  }
  const { pathname, search } = window.location
  if (getPathLocale(pathname) !== DEFAULT_LOCALE) return null
  return `${buildLocalePath(locale, pathname)}${search}`
}

/**
 * Stripe の画面（決済・カード変更）を出す言語。今のページが日本語以外なら "en"
 * /api/stripe/* の body に locale として渡す（渡さなくても、サーバーが呼び出し元のページから判断する）
 */
export function getCheckoutLocale(): "ja" | "en" {
  return getPathLocale(window.location.pathname) === DEFAULT_LOCALE
    ? "ja"
    : "en"
}
