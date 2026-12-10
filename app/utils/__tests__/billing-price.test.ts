import { describe, expect, test } from "bun:test"
import { USD_APPROX } from "~/utils/approx-local-price"
import { isForeignBilling, toBillingPriceText } from "~/utils/billing-price"

const eur = { currency: "EUR", rate: 0.0057 }

describe("toBillingPriceText", () => {
  test("日本語の表示で円の契約・不明なら null（今まで通りの「◯円」の文）", () => {
    const base = {
      yen: 990,
      locale: "ja",
      isDefaultLocale: true,
      approx: USD_APPROX,
    }
    expect(toBillingPriceText({ ...base, billing: null })).toBeNull()
    expect(
      toBillingPriceText({
        ...base,
        billing: { currency: "jpy", ratePerJpy: 1 },
      }),
    ).toBeNull()
  })

  test("円の契約は海外の人でも円だけ（目安を添えない）", () => {
    expect(
      toBillingPriceText({
        yen: 1980,
        billing: { currency: "jpy", ratePerJpy: 1 },
        locale: "de",
        isDefaultLocale: false,
        approx: eur,
      }),
    ).toBe("¥1,980")
  })

  test("現地通貨の契約は前回の支払いのレートでその通貨（≈）", () => {
    expect(
      toBillingPriceText({
        yen: 990,
        billing: { currency: "krw", ratePerJpy: 8605 / 990 },
        locale: "ko",
        isDefaultLocale: false,
        approx: eur,
      }),
    ).toBe("≈ ₩8,605")
    // 日本語の表示でも現地通貨の契約ならその通貨
    expect(
      toBillingPriceText({
        yen: 480,
        billing: { currency: "czk", ratePerJpy: 69.99 / 480 },
        locale: "en",
        isDefaultLocale: true,
        approx: USD_APPROX,
      }),
    ).toBe("≈ Kč\u00a069.99")
  })

  test("取れない・レートがないときは円に国の通貨の目安を添える", () => {
    const base = { yen: 480, locale: "en", isDefaultLocale: false, approx: eur }
    expect(toBillingPriceText({ ...base, billing: null })).toBe(
      "¥480 (about €2.7)",
    )
    expect(
      toBillingPriceText({
        ...base,
        billing: { currency: "eur", ratePerJpy: null },
      }),
    ).toBe("¥480 (about €2.7)")
  })
})

test("確認の画面の額は、現地通貨の契約でも円を主に目安を添える", () => {
  expect(
    toBillingPriceText({
      yen: 990,
      billing: { currency: "krw", ratePerJpy: 8605 / 990 },
      locale: "ko",
      isDefaultLocale: false,
      approx: eur,
      isYenFirst: true,
    }),
  ).toBe("¥990 (≈ ₩8,605)")
  // 円の契約は円だけのまま
  expect(
    toBillingPriceText({
      yen: 990,
      billing: { currency: "jpy", ratePerJpy: 1 },
      locale: "ko",
      isDefaultLocale: false,
      approx: eur,
      isYenFirst: true,
    }),
  ).toBe("¥990")
})

describe("isForeignBilling", () => {
  test("円以外の契約だけ true", () => {
    expect(isForeignBilling({ currency: "krw", ratePerJpy: 8 })).toBe(true)
    expect(isForeignBilling({ currency: "jpy", ratePerJpy: 1 })).toBe(false)
    expect(isForeignBilling(null)).toBe(false)
  })
})
