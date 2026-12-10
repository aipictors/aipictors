/**
 * コインの残高の表示。1 万（英語などは 1,000）以上は「9.5万」「95K」のように縮める（正確な数は title）
 */
export const toCompactCoin = (value: number, locale: string): string => {
  const threshold = locale.startsWith("ja") ? 10000 : 1000
  if (Math.abs(value) < threshold) return value.toLocaleString(locale)
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}
