/**
 * 海外の人に見せる料金の目安を、住んでいる国の通貨で出す（例: ¥480 ≈ €2.9）。
 *
 * 請求は円で、Stripe の決済画面（Adaptive Pricing）が国を判定して現地通貨で払えるようにしている。
 * Stripe のレートは 2〜4% 上乗せなので、ここで出す額はあくまで目安（「≈」を付ける）。
 * 国は Cloudflare の判定（request.cf.country）で決め、表示言語では決めない。
 * Adaptive Pricing の対象外の国や、国がわからないときは米ドルの目安にする。
 */

/** 目安に使う通貨と、1 円あたりの額 */
export type ApproxCurrency = {
  currency: string
  /** 1 円 = rate 通貨 */
  rate: number
}

/** 為替 API が使えないときの予備のレート（1 円あたり。2026-12-10 時点。大きく動いたら直す） */
export const FALLBACK_RATES_PER_JPY: Record<string, number> = {
  USD: 0.0063,
  EUR: 0.0057,
  GBP: 0.0048,
  KRW: 8.2,
  CNY: 0.041,
  TWD: 0.2,
  HKD: 0.049,
  SGD: 0.008,
  THB: 0.21,
  MYR: 0.026,
  IDR: 114,
  PHP: 0.4,
  VND: 161,
  INR: 0.57,
  AUD: 0.0094,
  NZD: 0.011,
  CAD: 0.0089,
  MXN: 0.12,
  BRL: 0.035,
  CHF: 0.0053,
  SEK: 0.064,
  NOK: 0.061,
  DKK: 0.043,
  PLN: 0.025,
  CZK: 0.14,
  HUF: 2.1,
  RON: 0.031,
  TRY: 0.32,
  AED: 0.023,
  SAR: 0.023,
  ILS: 0.02,
  ZAR: 0.11,
}

/** 米ドルの目安（国がわからない・対象外のとき） */
export const USD_APPROX: ApproxCurrency = {
  currency: "USD",
  rate: FALLBACK_RATES_PER_JPY.USD,
}

const EURO_COUNTRIES = [
  "AT",
  "BE",
  "HR",
  "CY",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PT",
  "SK",
  "SI",
  "ES",
  "AD",
  "MC",
  "SM",
  "VA",
  "ME",
]

/**
 * 国 → 目安の通貨。Stripe の Adaptive Pricing の対象国すべて（ユーロ圏は EURO_COUNTRIES）
 * （https://docs.stripe.com/payments/currencies/localize-prices/adaptive-pricing#supported-currencies）。
 * 日本（JP）は円だけで足りるので入れない（日本語以外の表示なら米ドルの目安のまま）。
 * 為替 API にも予備の表にもレートがない通貨は、円＋米ドルの目安に戻る（toApproxCurrency）
 */
const COUNTRY_TO_CURRENCY: Record<string, string> = {
  ...Object.fromEntries(EURO_COUNTRIES.map((country) => [country, "EUR"])),
  AG: "XCD",
  AW: "AWG",
  BS: "BSD",
  BB: "BBD",
  BZ: "BZD",
  BM: "BMD",
  CA: "CAD",
  KY: "KYD",
  CR: "CRC",
  DM: "XCD",
  DO: "DOP",
  GD: "XCD",
  GT: "GTQ",
  HT: "HTG",
  HN: "HNL",
  MX: "MXN",
  JM: "JMD",
  PA: "USD",
  KN: "XCD",
  LC: "XCD",
  VC: "XCD",
  TT: "TTD",
  US: "USD",
  BR: "BRL",
  BO: "BOB",
  CO: "COP",
  CL: "CLP",
  FK: "FKP",
  GY: "GYD",
  PY: "PYG",
  PE: "PEN",
  UY: "UYU",
  AL: "ALL",
  BA: "BAM",
  CZ: "CZK",
  DK: "DKK",
  GI: "GIP",
  HU: "HUF",
  IS: "ISK",
  MD: "MDL",
  MK: "MKD",
  NO: "NOK",
  PL: "PLN",
  RO: "RON",
  RS: "RSD",
  SE: "SEK",
  CH: "CHF",
  UA: "UAH",
  GB: "GBP",
  AF: "AFN",
  AM: "AMD",
  AZ: "AZN",
  BD: "BDT",
  BN: "BND",
  KH: "KHR",
  CN: "CNY",
  GE: "GEL",
  HK: "HKD",
  IN: "INR",
  ID: "IDR",
  IL: "ILS",
  KZ: "KZT",
  KG: "KGS",
  MO: "MOP",
  MY: "MYR",
  MV: "MVR",
  MN: "MNT",
  NP: "NPR",
  PK: "PKR",
  PH: "PHP",
  QA: "QAR",
  SA: "SAR",
  SG: "SGD",
  KR: "KRW",
  LK: "LKR",
  TW: "TWD",
  TJ: "TJS",
  TH: "THB",
  TR: "TRY",
  AE: "AED",
  UZ: "UZS",
  VN: "VND",
  YE: "YER",
  AU: "AUD",
  PF: "XPF",
  NC: "XPF",
  NZ: "NZD",
  WF: "XPF",
  AO: "AOA",
  DZ: "DZD",
  BJ: "XOF",
  BW: "BWP",
  BF: "XOF",
  BI: "BIF",
  CM: "XAF",
  CV: "CVE",
  CF: "XAF",
  TD: "XAF",
  CI: "XOF",
  DJ: "DJF",
  GQ: "XAF",
  GA: "XAF",
  GM: "GMD",
  GN: "GNF",
  GW: "XOF",
  KE: "KES",
  LR: "LRD",
  MG: "MGA",
  ML: "XOF",
  MU: "MUR",
  MA: "MAD",
  MZ: "MZN",
  NA: "NAD",
  NE: "XOF",
  CG: "XAF",
  RW: "RWF",
  SH: "SHP",
  ST: "STN",
  SN: "XOF",
  ZA: "ZAR",
  TZ: "TZS",
  TG: "XOF",
  UG: "UGX",
  ZM: "ZMW",
}

/** 国コード（Cloudflare の判定。XX・T1 などのわからない値もある）から目安の通貨を決める */
export const toApproxCurrencyCode = (
  country: string | null | undefined,
): string => {
  const code = country?.trim().toUpperCase() ?? ""
  return COUNTRY_TO_CURRENCY[code] ?? "USD"
}

/**
 * 料金を現地通貨だけで見せる国か（Stripe の Adaptive Pricing で決済画面もその通貨になる国）。
 * 日本・対象外・わからない国は false（決済は円なので、円の料金に米ドルの目安を添える）
 */
export const isLocalPricingCountry = (
  country: string | null | undefined,
): boolean => {
  const code = country?.trim().toUpperCase() ?? ""
  return code !== "JP" && COUNTRY_TO_CURRENCY[code] !== undefined
}

/** 為替 API の結果（1 円あたり）から目安を作る。取れなかった通貨は予備のレート、それもなければ米ドル */
export const toApproxCurrency = (
  currency: string,
  rates?: Record<string, number> | null,
): ApproxCurrency => {
  const live = rates?.[currency]
  if (typeof live === "number" && Number.isFinite(live) && live > 0) {
    return { currency, rate: live }
  }
  const fallback = FALLBACK_RATES_PER_JPY[currency]
  if (fallback !== undefined) return { currency, rate: fallback }
  return currency === "USD" ? USD_APPROX : toApproxCurrency("USD", rates)
}

/** 目安らしく丸める（10 未満は小数 1 桁、100 未満は整数、それより大きいときは上 2 桁） */
const roundApprox = (value: number, fractionDigits: number): number => {
  if (value < 10 && fractionDigits > 0) return Number(value.toFixed(1))
  if (value < 100) return Math.round(value)
  const magnitude = 10 ** (Math.floor(Math.log10(value)) - 1)
  return Math.round(value / magnitude) * magnitude
}

const formatterCache = new Map<string, Intl.NumberFormat>()

const getFormatter = (locale: string, currency: string) => {
  const key = `${locale}:${currency}`
  const cached = formatterCache.get(key)
  if (cached) return cached
  let formatter: Intl.NumberFormat
  try {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    })
  } catch {
    formatter = new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    })
  }
  formatterCache.set(key, formatter)
  return formatter
}

const zeroDecimalCache = new Map<string, boolean>()

/** 小数を使わない通貨（KRW・VND など）か。Intl の既定の小数の桁で見る */
const isZeroDecimal = (currency: string) => {
  const cached = zeroDecimalCache.get(currency)
  if (cached !== undefined) return cached
  let zero = false
  try {
    zero =
      new Intl.NumberFormat("en", {
        style: "currency",
        currency,
      }).resolvedOptions().maximumFractionDigits === 0
  } catch {}
  zeroDecimalCache.set(currency, zero)
  return zero
}

/**
 * 円の額を目安の通貨の金額にする（例: en は「€2.9」、de は「2,9 €」）。書式（記号の位置・区切り）は表示言語に合わせる。
 * 現地通貨だけで料金を見せる国（isLocal）では、これを円の代わりに出す
 */
export const toLocalPriceText = (
  yen: number,
  approx: ApproxCurrency = USD_APPROX,
  locale = "en",
): string => {
  const formatter = getFormatter(locale, approx.currency)
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 0
  const amount = roundApprox(
    yen * approx.rate,
    isZeroDecimal(approx.currency) ? 0 : fractionDigits,
  )
  return formatter.format(amount)
}

/**
 * 円の額を目安の通貨の文にする（例: en は「about €2.9」、ほかの言語は「≈ 2,9 €」）。
 * 英語以外の言語では言葉を使わずに「≈」だけ（訳の文に埋め込むので、英語の about が混ざらないように）
 */
export const toApproxPriceText = (
  yen: number,
  approx: ApproxCurrency = USD_APPROX,
  locale = "en",
): string => {
  const text = toLocalPriceText(yen, approx, locale)
  return locale === "en" ? `about ${text}` : `≈ ${text}`
}
