import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { getPathLocale } from "~/utils/locale-path"

/**
 * Stripe の画面（決済・カード変更）に渡す表示言語
 * 画面が body の locale で明示していればそれを、なければ呼び出し元のページ（Referer）が日本語かどうかで決める
 * （日本語以外の言語は英語）。
 * どちらも分からなければ null（Stripe に任せる = 今までどおり）
 */
export const getCheckoutLocale = (
  request: { url: string; headers: { get(name: string): string | null } },
  bodyLocale?: unknown,
): "en" | "ja" | null => {
  if (bodyLocale === "en" || bodyLocale === "ja") return bodyLocale
  const referer = request.headers.get("referer")
  if (!referer) return null
  try {
    const url = new URL(referer)
    if (url.host !== new URL(request.url).host) return null
    return getPathLocale(url.pathname) === DEFAULT_LOCALE ? "ja" : "en"
  } catch {
    return null
  }
}
