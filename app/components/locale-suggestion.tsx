import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { GlobeIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useLocaleSwitch } from "~/hooks/use-locale-switch"
import { getLocaleConfig, type SupportedLocale } from "~/lib/i18n/locales"
import {
  parseLocalePath,
  toLocaleFromAcceptLanguage,
} from "~/utils/locale-path"

/** 「〇〇語で見る」（案内する言語で書く。その言語の訳はまだ読んでいないので、ここに持つ） */
const VIEW_IN_LABELS: Record<SupportedLocale, string> = {
  ja: "日本語で見る",
  en: "View in English",
  "zh-Hant": "以繁體中文檢視",
  ko: "한국어로 보기",
  "zh-Hans": "以简体中文查看",
  ru: "Смотреть на русском",
  es: "Ver en español",
  pt: "Ver em português",
  de: "Auf Deutsch ansehen",
  fr: "Voir en français",
  it: "Visualizza in italiano",
  id: "Lihat dalam Bahasa Indonesia",
  sv: "Visa på svenska",
  hi: "हिन्दी में देखें",
  vi: "Xem bằng tiếng Việt",
  th: "ดูเป็นภาษาไทย",
}

const DISMISSED_KEY = "aip-locale-suggestion-dismissed"

/** アプリから開くページ（審査に影響するので出さない） */
const isAppPage = (pathname: string) =>
  /^\/(?:app|flutter|generation\/studio)(?:\/|$)/.test(parseLocalePath(pathname).remainder)

/**
 * ブラウザの言語と今のページの言語が違うとき（日本語のブラウザで共有された /en のページを開いたなど）、
 * その言語で見るかを控えめに案内する。言語を選んだ人（cookie）・一度閉じた人には出さない。
 * hydration の後だけ描画し、画面の下に重ねて出す（レイアウトをずらさない）。検索エンジンの HTML には出ない
 */
export function LocaleSuggestion() {
  const { t } = useLingui()
  const { pathname } = useLocation()
  const { locale, hrefFor, onLinkClick } = useLocaleSwitch()
  const [suggested, setSuggested] = useState<SupportedLocale | null>(null)

  useEffect(() => {
    setSuggested(null)
    if (/(?:^|;\s*)locale=/.test(document.cookie) || isAppPage(pathname)) {
      return
    }
    try {
      if (window.localStorage.getItem(DISMISSED_KEY)) return
    } catch {
      return
    }
    const languages = navigator.languages?.length
      ? navigator.languages.join(",")
      : navigator.language
    const browserLocale = toLocaleFromAcceptLanguage(languages)
    if (browserLocale !== locale) {
      setSuggested(browserLocale)
    }
  }, [locale, pathname])

  if (suggested === null) return null

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1")
    } catch {
      // 保存できなくても、この画面では閉じる
    }
    setSuggested(null)
  }

  const { hreflang } = getLocaleConfig(suggested)

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--aip-tabbar-h,0px)+12px)] z-40 flex justify-center px-3 md:justify-start md:pl-4">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border bg-background/95 py-1 pr-1 pl-3 text-sm shadow-lg backdrop-blur">
        <GlobeIcon
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground"
        />
        <a
          href={hrefFor(suggested)}
          hrefLang={hreflang}
          lang={hreflang}
          onClick={(event) => {
            onLinkClick(suggested)(event)
            setSuggested(null)
          }}
          className="rounded-full px-1.5 py-1 font-medium underline-offset-2 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {VIEW_IN_LABELS[suggested]}
        </a>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t`閉じる`}
          className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  )
}
