import { useLocation, useNavigate } from "@remix-run/react"
import type { MouseEvent } from "react"
import { useLocale } from "~/hooks/use-locale"
import {
  getLocaleConfig,
  type LocaleConfig,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { buildLocalePath } from "~/utils/locale-path"

/**
 * 言語の切り替えの一覧に並べる順。日本語・英語を先頭に、利用者の多い順（同じ文字の言語は隣に）。
 * 2 列で左から右へ読む
 */
export const LOCALE_MENU_ORDER = [
  "ja",
  "en",
  "zh-Hant",
  "zh-Hans",
  "ko",
  "es",
  "pt",
  "fr",
  "de",
  "it",
  "ru",
  "id",
  "vi",
  "th",
  "hi",
  "sv",
] as const satisfies readonly SupportedLocale[]

/** 言語を選んだことを覚える cookie（app/utils/check-locale-redirect.ts が転送より優先する） */
export const saveLocaleCookie = (locale: SupportedLocale) => {
  document.cookie = `locale=${locale}; path=/; max-age=31536000; SameSite=Lax`
}

/**
 * 今のページのほかの言語の URL と、選んだときの処理（cookie を保存して同じページのその言語へ移る）
 */
export const useLocaleSwitch = () => {
  const locale = useLocale()
  const location = useLocation()
  const navigate = useNavigate()
  const current = `${location.pathname}${location.search}${location.hash}`

  const hrefFor = (code: SupportedLocale) =>
    `${buildLocalePath(code, location.pathname)}${location.search}${location.hash}`

  const select = (code: SupportedLocale) => {
    saveLocaleCookie(code)
    const href = hrefFor(code)
    if (href !== current) {
      navigate(href)
    }
  }

  /** a の onClick。新しいタブで開く操作はそのまま（その時も cookie は保存する） */
  const onLinkClick = (code: SupportedLocale) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      saveLocaleCookie(code)
      return
    }
    event.preventDefault()
    select(code)
  }

  const items: LocaleConfig[] = LOCALE_MENU_ORDER.map(getLocaleConfig)

  return { locale, items, hrefFor, select, onLinkClick }
}
