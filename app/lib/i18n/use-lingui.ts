import { type I18nContext, LinguiContext } from "@lingui/react"
import { useContext } from "react"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

let fallbackContext: I18nContext | null = null

/**
 * `@lingui/react/macro` の useLingui が変換されたあとに呼ぶ hook（lingui.config.ts の runtimeConfigModule）。
 * 画面の言語の設定（root の LinguiProvider）の外で描いたとき（単体のテスト・Storybook など）は、
 * 落とさずに元の文（日本語）を出す
 */
export function useLingui(): I18nContext {
  const context = useContext(LinguiContext)
  if (context) return context
  if (fallbackContext === null) {
    const i18n = getLinguiI18n(DEFAULT_LOCALE)
    fallbackContext = { i18n, _: i18n._.bind(i18n) }
  }
  return fallbackContext
}
