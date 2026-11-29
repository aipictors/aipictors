import { describe, expect, test } from "bun:test"
import { createCatalogI18n } from "~/lib/i18n/__tests__/catalog-i18n"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  formatCoins,
  formatRemaining,
  PLAN_CATEGORY_LABELS,
  planCategoryLabel,
  RequestsApiError,
  requestErrorMessage,
  requestStatusLabel,
} from "~/lib/requests-api"

const ja = getLinguiI18n("ja")
const en = createCatalogI18n("en")

const now = () => Math.floor(Date.now() / 1000)

describe("requestErrorMessage", () => {
  test("日本語がデフォルトのまま", () => {
    const error = new RequestsApiError("INSUFFICIENT_COINS", 400)
    expect(requestErrorMessage(error, ja)).toBe("コインが足りません")
  })

  test("英語を返す", () => {
    const error = new RequestsApiError("INSUFFICIENT_COINS", 400)
    expect(requestErrorMessage(error, en)).toBe("Not enough coins")
  })

  test("知らないコードは汎用の文言", () => {
    expect(requestErrorMessage(new Error("x"), ja)).toBe(
      "うまくいきませんでした。時間をおいてお試しください",
    )
    expect(requestErrorMessage(new Error("x"), en)).toBe(
      "Something went wrong. Please try again later",
    )
  })
})

describe("labels", () => {
  test("カテゴリと状態の日本語は変わらない", () => {
    expect(planCategoryLabel("ICON", ja)).toBe("アイコン")
    expect(requestStatusLabel("PENDING", ja)).toBe("承諾待ち")
  })

  test("英語のラベルが全部そろっている", () => {
    for (const category of Object.keys(PLAN_CATEGORY_LABELS)) {
      expect(planCategoryLabel(category, en)).not.toMatch(
        /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
      )
    }
    expect(planCategoryLabel("ICON", en)).toBe("Icon")
    expect(planCategoryLabel("UNKNOWN", en)).toBe("UNKNOWN")
    expect(requestStatusLabel("ACCEPTED", en)).toBe("In progress")
    expect(requestStatusLabel("ACCEPTED", ja)).toBe("制作中")
  })
})

describe("formatRemaining", () => {
  test("日本語", () => {
    expect(formatRemaining(now() + 86400 * 2 + 60, ja)).toBe("あと 2 日")
    expect(formatRemaining(now() + 3600 * 5 + 60, ja)).toBe("あと 5 時間")
    expect(formatRemaining(now() - 10, ja)).toBe("期限を過ぎています")
    expect(formatRemaining(null, ja)).toBe("")
  })

  test("英語（単数・複数）", () => {
    expect(formatRemaining(now() + 86400 * 2 + 60, en)).toBe("2 days left")
    expect(formatRemaining(now() + 86400 + 60, en)).toBe("1 day left")
    expect(formatRemaining(now() + 3600 + 60, en)).toBe("1 hour left")
    expect(formatRemaining(now() - 10, en)).toBe("Past due")
  })
})

test("formatCoins", () => {
  expect(formatCoins(12345)).toBe("12,345")
  expect(formatCoins(12345, "en")).toBe("12,345")
})
