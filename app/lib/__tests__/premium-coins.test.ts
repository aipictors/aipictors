import { describe, expect, test } from "bun:test"
import { calcOfferBonusCoins, calcSalePriceYen } from "~/lib/premium-coins"

describe("calcOfferBonusCoins", () => {
  test("判定が取れないときは上乗せなし", () => {
    expect(calcOfferBonusCoins(1000, null)).toEqual({
      firstPurchase: 0,
      member: 0,
    })
  })

  test("はじめての購入は同じ枚数を上乗せ（最大 1,000）", () => {
    expect(
      calcOfferBonusCoins(100, { isFirstPurchase: true, passType: null }),
    ).toEqual({
      firstPurchase: 100,
      member: 0,
    })
    expect(
      calcOfferBonusCoins(10000, { isFirstPurchase: true, passType: null })
        .firstPurchase,
    ).toBe(1000)
  })

  test("プラン加入中は 20%、はじめてと重なる", () => {
    expect(
      calcOfferBonusCoins(1000, { isFirstPurchase: false, passType: "LITE" }),
    ).toEqual({
      firstPurchase: 0,
      member: 200,
    })
    expect(
      calcOfferBonusCoins(1000, { isFirstPurchase: true, passType: "PREMIUM" }),
    ).toEqual({
      firstPurchase: 1000,
      member: 200,
    })
  })
})

describe("calcSalePriceYen", () => {
  const during = Date.UTC(2026, 11, 25)
  const after = Date.UTC(2027, 0, 4, 15)

  test("セール中は 10% 引き、プラン加入中は 15% 引き（円未満は切り捨て）", () => {
    expect(calcSalePriceYen(800, null, during)).toBe(720)
    expect(calcSalePriceYen(800, "LITE", during)).toBe(680)
    expect(calcSalePriceYen(80, null, during)).toBe(72)
    expect(calcSalePriceYen(80, "PREMIUM", during)).toBe(68)
    expect(calcSalePriceYen(8000, "STANDARD", during)).toBe(6800)
    expect(calcSalePriceYen(81, null, during)).toBe(72)
  })

  test("期間外は元の値段", () => {
    expect(calcSalePriceYen(800, "LITE", after)).toBe(800)
    expect(calcSalePriceYen(800, null, Date.UTC(2026, 11, 18, 14))).toBe(800)
  })
})
