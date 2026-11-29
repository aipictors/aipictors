import { parse } from "cookie"
import { isSupportedLocale } from "~/i18n/locales"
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

  const pathLocale = getPathLocale(pathname)

  // 日本語以外を使う人（cookie・ブラウザ言語）が言語のない URL（日本語）を開いたら、その言語へ。
  // 手動で開いている日本語以外の URL はそのまま許可する
  if (locale !== "ja" && pathLocale === "ja") {
    return {
      status: 302,
      headers: {
        Location: `${buildLocalePath(locale, pathname)}${url.search}`,
      },
    }
  }

  // 言語のある URL は、言語切替で別の言語を選んだとき（cookie）だけその言語へ移す。
  // ブラウザ言語だけで移すと、Accept-Language を送らない検索エンジンが各言語版を読めず、
  // 計測ツール（PageSpeed Insights）も /home→/en/home→/home と転送されていた
  if (
    cookieLocale !== null &&
    pathLocale !== "ja" &&
    cookieLocale !== pathLocale
  ) {
    return {
      status: 302,
      headers: {
        Location: `${buildLocalePath(cookieLocale, pathname)}${url.search}`,
      },
    }
  }

  return null // リダイレクト不要の場合は null を返す
}
