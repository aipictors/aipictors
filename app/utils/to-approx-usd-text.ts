import {
  FALLBACK_RATES_PER_JPY,
  toApproxPriceText,
  USD_APPROX,
} from "~/utils/approx-local-price"

/**
 * 円をドルの目安にする割合（予備のレート表と同じ）。画面では国ごとの通貨の目安（use-approx-price-text）を使う
 */
export const USD_PER_JPY = FALLBACK_RATES_PER_JPY.USD

/**
 * 米ドルの料金の目安（例: about $12）。10 ドル未満は小数 1 桁まで。
 * 英語以外の言語では言葉を使わずに「≈ $12」（訳の文に埋め込むので、英語の about が混ざらないように）。
 * 国がわからない文（使い方ガイドなど）用。画面の料金は useApproxPriceText で住んでいる国の通貨にする
 */
export const toApproxUsdText = (yen: number, locale = "en"): string =>
  toApproxPriceText(yen, USD_APPROX, locale)
