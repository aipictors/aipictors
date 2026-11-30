import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * サーバーで描画しているリクエストの画面の言語。
 * functions/[[path]].ts がリクエストごとの AsyncLocalStorage から返す関数を入れる
 * （サーバーのアプリ本体と入口は同じ isolate なので globalThis で渡す。入口に Apollo などを読ませないため、このファイルは何も読まない）
 */
type RequestLocaleGetter = () => SupportedLocale | undefined

const KEY = "__aipictorsRequestLocale"

export const setRequestLocaleGetter = (getter: RequestLocaleGetter) => {
  ;(globalThis as Record<string, unknown>)[KEY] = getter
}

export const getRequestLocale = (): SupportedLocale | undefined => {
  const getter = (globalThis as Record<string, unknown>)[KEY] as
    | RequestLocaleGetter
    | undefined
  return getter?.()
}
