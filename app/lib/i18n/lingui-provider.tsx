import { I18nProvider } from "@lingui/react"
import { type ReactNode, useEffect, useState } from "react"
import {
  getLinguiI18n,
  isLinguiCatalogReady,
  loadLinguiCatalog,
} from "~/lib/i18n/lingui"
import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * 画面の文言（Lingui）を今の言語にする。
 * 最初の描画の前に訳は読んであるので、画面の中で言語を切り替えたときだけ、読み終えてから描き直す
 */
export function LinguiProvider(props: {
  locale: SupportedLocale
  children: ReactNode
}) {
  const [, setLoadedLocale] = useState<SupportedLocale | null>(null)

  useEffect(() => {
    if (isLinguiCatalogReady(props.locale)) return
    let isCancelled = false
    loadLinguiCatalog(props.locale)
      .then(() => {
        if (!isCancelled) setLoadedLocale(props.locale)
      })
      .catch(() => {})
    return () => {
      isCancelled = true
    }
  }, [props.locale])

  return (
    <I18nProvider i18n={getLinguiI18n(props.locale)}>
      {props.children}
    </I18nProvider>
  )
}
