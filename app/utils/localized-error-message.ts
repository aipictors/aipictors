import type { I18n } from "@lingui/core"
import { containsJapanese } from "~/utils/contains-japanese"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  isScreenLanguageMessage,
  knownServerError,
  serverErrorFallbackMessage,
} from "~/lib/server-error-messages"
import { getPathLocale } from "~/utils/locale-path"

/**
 * API などから受け取ったエラーの文を画面に出すときの文。必ず画面の言語の文を返す。
 * 知っている文は訳し、画面の言語でない文は出さずに fallback（画面の言語の文）にする
 */
export const toLocalizedErrorMessage = (
  i18n: I18n,
  error: unknown,
  fallback: string,
) => {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : ""
  if (message.trim() === "") return fallback
  // GraphQL のエラーは lib/client.ts で画面の言語にしてある
  if (error instanceof Error && error.name === "ApolloError") return message
  if (i18n.locale === DEFAULT_LOCALE && containsJapanese(message)) {
    return message
  }
  const descriptor = knownServerError(message)
  if (descriptor !== null) return i18n._(descriptor)
  return isScreenLanguageMessage(i18n.locale, message) ? message : fallback
}

/**
 * toLocalizedErrorMessage を、言語を URL から決めて使う（ボタンを押したあとの処理など、ブラウザだけで動く所用）。
 * fallback を省くと「エラーが発生しました…」の文になる
 */
export const toDisplayErrorMessage = (error: unknown, fallback?: string) => {
  const locale =
    typeof window === "undefined"
      ? DEFAULT_LOCALE
      : getPathLocale(window.location.pathname)
  const i18n = getLinguiI18n(locale)
  return toLocalizedErrorMessage(
    i18n,
    error,
    fallback ?? i18n._(serverErrorFallbackMessage),
  )
}
