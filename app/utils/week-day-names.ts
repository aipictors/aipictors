import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  toSupportedLocale,
} from "~/lib/i18n/locales"

const WEEK_DAYS_JA = ["日", "月", "火", "水", "木", "金", "土"]

/**
 * 日曜から土曜までの短い曜日の名前（日本語は「日」〜「土」、ほかの言語は Intl の short。英語は Sun〜Sat）
 */
export const toWeekDayNames = (locale: string): string[] => {
  const supported = toSupportedLocale(locale)
  if (supported === DEFAULT_LOCALE) return WEEK_DAYS_JA
  const format = new Intl.DateTimeFormat(
    getLocaleConfig(supported).intlLocale,
    {
      weekday: "short",
      timeZone: "UTC",
    },
  )
  // 2023-01-01 は日曜
  return Array.from({ length: 7 }, (_, index) =>
    format.format(new Date(Date.UTC(2023, 0, 1 + index))),
  )
}
