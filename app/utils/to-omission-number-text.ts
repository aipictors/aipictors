import { useLingui } from "@lingui/react/macro"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  toSupportedLocale,
  type SupportedLocale,
} from "~/lib/i18n/locales"

const trimDecimals = (value: number): string =>
  value
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/(\.[1-9])0$/, "$1") // 小数点以下2桁を残し、.00や.10を削除

/**
 * 数字を画面の言語の省略表記にする（日本語は「7万」「1.2億」、英語は「70K」「120M」）
 * 「万」をそのまま「K」に置き換えると 7万 が 7K（7千）になってしまうので、日本語以外は Intl の短い書き方を使う
 */
export const formatOmissionNumber = (
  value: number,
  locale: SupportedLocale,
): string => {
  if (value < 10000) {
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  }

  if (locale !== DEFAULT_LOCALE) {
    return new Intl.NumberFormat(getLocaleConfig(locale).intlLocale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value)
  }

  if (value < 100000000) {
    return `${trimDecimals(value / 10000)}万`
  }

  return `${trimDecimals(value / 100000000)}億`
}

/**
 * 数字を省略表記に変換する
 * @param value 数値
 */
export const toOmissionNumberText: (value: number) => string = (
  value: number,
): string => {
  const { i18n } = useLingui()

  return formatOmissionNumber(value, toSupportedLocale(i18n.locale))
}
