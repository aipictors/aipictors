import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { toDateText } from "~/utils/to-date-text"

/**
 * お試しの終わりの日付。日本語は日本時間、ほかの言語は見ている人の地域の時刻で出す
 */
export const toTrialDateText = (
  unixSeconds: number,
  locale: SupportedLocale,
) =>
  locale === DEFAULT_LOCALE
    ? toDateText(unixSeconds)
    : new Date(unixSeconds * 1000).toLocaleDateString(
        getLocaleConfig(locale).intlLocale,
        { year: "numeric", month: "long", day: "numeric" },
      )
