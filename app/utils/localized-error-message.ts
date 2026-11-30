import type { I18n } from "@lingui/core"
import { containsJapanese } from "~/hooks/use-content-text"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * API などから受け取ったエラーの文を画面に出すときの文。API の文は日本語のことが多いので、
 * 日本語以外の画面で日本語を含む文は出さずに fallback（画面の言語の文）にする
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
  if (i18n.locale !== DEFAULT_LOCALE && containsJapanese(message)) {
    return fallback
  }
  return message
}
