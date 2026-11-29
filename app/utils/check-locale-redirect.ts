import { parse } from "cookie"
import { DEFAULT_LOCALE, isSupportedLocale } from "~/lib/i18n/locales"
import {
  buildLocalePath,
  getPathLocale,
  normalizeLocalePath,
  toLocaleFromAcceptLanguage,
  type SupportedLocale,
} from "~/utils/locale-path"

type LocaleRedirect = {
  status: number
  headers: {
    Location: string
  }
}

export function checkLocaleRedirect(request: Request): LocaleRedirect | null {
  const cookieHeader = request.headers.get("Cookie")
  const cookies = cookieHeader ? parse(cookieHeader) : {}
  const cookieLocale = isSupportedLocale(cookies.locale) ? cookies.locale : null

  // ユーザーが言語切替で保存した cookie を最優先にし、未設定時のみブラウザ言語を使う
  const locale: SupportedLocale =
    cookieLocale ??
    toLocaleFromAcceptLanguage(request.headers.get("Accept-Language"))

  const url = new URL(request.url)
  const pathname = url.pathname
  const normalizedPathname = normalizeLocalePath(pathname)

  // /ja/… や末尾のスラッシュは、どの人にも同じ URL へ移すので恒久的な転送にする
  // （一時的な転送だと検索エンジンが元の URL を残し、評価がまとまらない）
  if (pathname !== normalizedPathname) {
    return {
      status: 301,
      headers: {
        Location: `${normalizedPathname}${url.search}`,
      },
    }
  }

  // 日本語以外の言語を選んでいる人（cookie かブラウザ言語）だけ、その言語の URL へ移す。
  // 日本語のブラウザで開いている URL はそのまま許可する
  if (locale !== DEFAULT_LOCALE && getPathLocale(pathname) !== locale) {
    return {
      status: 302,
      headers: {
        Location: `${buildLocalePath(locale, pathname)}${url.search}`,
      },
    }
  }

  // 日本語以外の URL も、言語切替で日本語を選んだとき（cookie）だけ日本語へ戻す。
  // ブラウザ言語だけで戻すと、Accept-Language を送らない検索エンジンが英語版を読めず、
  // 計測ツール（PageSpeed Insights）も /home→/en/home→/home と転送されていた
  if (
    cookieLocale === DEFAULT_LOCALE &&
    getPathLocale(pathname) !== DEFAULT_LOCALE
  ) {
    return {
      status: 302,
      headers: {
        Location: `${buildLocalePath(DEFAULT_LOCALE, pathname)}${url.search}`,
      },
    }
  }

  return null // リダイレクト不要の場合は null を返す
}
