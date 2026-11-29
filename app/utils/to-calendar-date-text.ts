import { getLocaleConfig, type SupportedLocale } from "~/lib/i18n/locales"

/**
 * 年・月・日の数を画面の言語の書式に（日本語は「2026年11月28日」「11月28日」「2026年11月」「11月」、
 * 英語は「November 28, 2026」など）。year・day を省くと、その部分を出さない。
 * 集計の日付など、時差のない暦の日付に使う（UTC で組み立てて UTC で書く）
 */
export const toCalendarDateText = (
  locale: SupportedLocale,
  date: { year?: number; month: number; day?: number },
  options: Pick<Intl.DateTimeFormatOptions, "weekday"> = {},
): string =>
  new Intl.DateTimeFormat(getLocaleConfig(locale).intlLocale, {
    timeZone: "UTC",
    year: date.year === undefined ? undefined : "numeric",
    month: "long",
    day: date.day === undefined ? undefined : "numeric",
    ...options,
  }).format(
    new Date(Date.UTC(date.year ?? 2000, date.month - 1, date.day ?? 1)),
  )

/** 曜日の短い名前（日本語は「土」、英語は「Sat」） */
export const toWeekdayText = (locale: SupportedLocale, date: Date): string =>
  new Intl.DateTimeFormat(getLocaleConfig(locale).intlLocale, {
    weekday: "short",
  }).format(date)
