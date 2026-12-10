import { describe, expect, test } from "bun:test"
import { parseJpyRates } from "~/lib/server/jpy-rates.server"
import {
  FALLBACK_RATES_PER_JPY,
  isLocalPricingCountry,
  toApproxCurrency,
  toApproxCurrencyCode,
  toApproxPriceText,
  toLocalPriceText,
} from "~/utils/approx-local-price"

describe("toApproxCurrencyCode", () => {
  test("国で通貨を決める", () => {
    expect(toApproxCurrencyCode("DE")).toBe("EUR")
    expect(toApproxCurrencyCode("fr")).toBe("EUR")
    expect(toApproxCurrencyCode("KR")).toBe("KRW")
    expect(toApproxCurrencyCode("GB")).toBe("GBP")
    expect(toApproxCurrencyCode("US")).toBe("USD")
    expect(toApproxCurrencyCode("TW")).toBe("TWD")
    expect(toApproxCurrencyCode("AL")).toBe("ALL")
    expect(toApproxCurrencyCode("BA")).toBe("BAM")
    expect(toApproxCurrencyCode("SN")).toBe("XOF")
    expect(toApproxCurrencyCode("PA")).toBe("USD")
  })

  test("日本・対象外・わからない国は米ドル", () => {
    expect(toApproxCurrencyCode("JP")).toBe("USD")
    expect(toApproxCurrencyCode("NG")).toBe("USD")
    expect(toApproxCurrencyCode("XX")).toBe("USD")
    expect(toApproxCurrencyCode("T1")).toBe("USD")
    expect(toApproxCurrencyCode(null)).toBe("USD")
    expect(toApproxCurrencyCode(undefined)).toBe("USD")
  })
})

describe("toApproxCurrency", () => {
  test("取れたレートを使う", () => {
    expect(toApproxCurrency("EUR", { EUR: 0.006 })).toEqual({
      currency: "EUR",
      rate: 0.006,
    })
  })

  test("取れなければ予備のレート", () => {
    expect(toApproxCurrency("EUR", null)).toEqual({
      currency: "EUR",
      rate: FALLBACK_RATES_PER_JPY.EUR,
    })
    expect(toApproxCurrency("KRW", { EUR: 0.006, KRW: -1 }).rate).toBe(
      FALLBACK_RATES_PER_JPY.KRW,
    )
  })

  test("レートも予備もない通貨は米ドル", () => {
    expect(toApproxCurrency("ISK", null)).toEqual({
      currency: "USD",
      rate: FALLBACK_RATES_PER_JPY.USD,
    })
    expect(toApproxCurrency("ISK", { ISK: 0.8 })).toEqual({
      currency: "ISK",
      rate: 0.8,
    })
  })
})

describe("toApproxPriceText", () => {
  test("その通貨の書式で、表示言語に合わせる", () => {
    const eur = { currency: "EUR", rate: 0.006 }
    expect(toApproxPriceText(480, eur, "en")).toBe("about €2.9")
    expect(toApproxPriceText(480, eur, "de")).toBe("≈ 2,9\u00a0€")
    expect(toApproxPriceText(1980, eur, "fr")).toBe("≈ 12\u00a0€")
  })

  test("小数のない通貨と大きな額は上 2 桁に丸める", () => {
    const krw = { currency: "KRW", rate: 9.2 }
    expect(toApproxPriceText(480, krw, "ko")).toBe("≈ ₩4,400")
    expect(toApproxPriceText(80, krw, "ko")).toBe("≈ ₩740")
    expect(
      toApproxPriceText(3980, { currency: "GBP", rate: 0.0047 }, "en"),
    ).toBe("about £19")
  })
})

describe("parseJpyRates", () => {
  test("open.er-api.com の形から数値のレートだけ取り出す", () => {
    expect(
      parseJpyRates({
        result: "success",
        base_code: "JPY",
        rates: { JPY: 1, EUR: 0.0055, BAD: "x", ZZZ: 0 },
      }),
    ).toEqual({ JPY: 1, EUR: 0.0055 })
  })

  test("失敗・基準が円でない応答は null", () => {
    expect(parseJpyRates({ result: "error" })).toBeNull()
    expect(
      parseJpyRates({ result: "success", base_code: "USD", rates: { EUR: 1 } }),
    ).toBeNull()
    expect(parseJpyRates(null)).toBeNull()
  })
})

describe("isLocalPricingCountry", () => {
  test("Adaptive Pricing の対象の国は現地通貨だけで見せる", () => {
    expect(isLocalPricingCountry("DE")).toBe(true)
    expect(isLocalPricingCountry("kr")).toBe(true)
    expect(isLocalPricingCountry("US")).toBe(true)
    expect(isLocalPricingCountry("GB")).toBe(true)
    expect(isLocalPricingCountry("AL")).toBe(true)
    expect(isLocalPricingCountry("BA")).toBe(true)
    expect(isLocalPricingCountry("SN")).toBe(true)
  })

  test("日本・対象外・わからない国は円のまま", () => {
    expect(isLocalPricingCountry("JP")).toBe(false)
    expect(isLocalPricingCountry("NG")).toBe(false)
    expect(isLocalPricingCountry("XX")).toBe(false)
    expect(isLocalPricingCountry(null)).toBe(false)
  })
})

describe("toLocalPriceText", () => {
  test("記号つきの金額だけ（about・≈ を付けない）", () => {
    const eur = { currency: "EUR", rate: 0.006 }
    expect(toLocalPriceText(480, eur, "en")).toBe("€2.9")
    expect(toLocalPriceText(480, eur, "de")).toBe("2,9\u00a0€")
    expect(toLocalPriceText(0, eur, "en")).toBe("€0")
    expect(toLocalPriceText(480, { currency: "KRW", rate: 9.2 }, "ko")).toBe(
      "₩4,400",
    )
  })
})
