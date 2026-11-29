import { loadCatalog } from "~/i18n/catalog-loader"
import { isSupportedLocale, type SupportedLocale } from "~/i18n/locales"
import { buildLocalePath } from "~/utils/locale-path"

/**
 * 言語を切り替える。選んだ言語を cookie に残し（言語のない URL を開いたときもその言語にする）、
 * 翻訳ファイルを読んでから同じページのその言語の URL へ移る
 */
export const switchLocale = (value: string, navigate: (to: string) => void) => {
  if (!isSupportedLocale(value)) return
  const locale: SupportedLocale = value
  document.cookie = `locale=${locale}; path=/; max-age=31536000; SameSite=Lax`
  const { pathname, search, hash } = window.location
  const next = `${buildLocalePath(locale, pathname)}${search}${hash}`
  if (`${pathname}${search}${hash}` === next) return
  void loadCatalog(locale).then(() => navigate(next))
}
