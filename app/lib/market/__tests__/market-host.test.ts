import { describe, expect, test } from "bun:test"
import { resolveMarketHostRoute } from "~/lib/market/market-host"
import { buildAlternateLocaleUrls } from "~/utils/locale-path"

const route = (url: string) => resolveMarketHostRoute(new URL(url))

describe("マーケットのドメインの振り分け", () => {
  test("言語の接頭辞付きのマーケットのページはマーケットで出す", () => {
    expect(route("https://market.aipictors.com/en")).toEqual({ kind: "pass" })
    expect(route("https://market.aipictors.com/en/items")).toEqual({
      kind: "pass",
    })
    expect(route("https://market.aipictors.com/zh-hant/products/12")).toEqual({
      kind: "pass",
    })
    expect(
      route("https://market.aipictors.com/sitemaps/market-en.xml"),
    ).toEqual({ kind: "pass" })
  })
  test("www のページはマーケットから www へ", () => {
    expect(route("https://market.aipictors.com/en/posts")).toEqual({
      kind: "redirect",
      location: "https://www.aipictors.com/en/posts",
    })
  })
  test("www で開いたマーケットのページはマーケットへ（言語のまま）", () => {
    expect(route("https://www.aipictors.com/en/items?tag=a")).toEqual({
      kind: "redirect",
      location: "https://market.aipictors.com/en/items?tag=a",
    })
  })
})

describe("マーケットの一覧の canonical", () => {
  test("カテゴリとタグは残し、並び替え・価格は外す", () => {
    const urls = buildAlternateLocaleUrls(
      "/en/items",
      "https://market.aipictors.com",
      "?category=MANGA&sort=cheap&minPrice=100",
    )
    expect(urls.canonical).toBe(
      "https://market.aipictors.com/en/items?category=MANGA",
    )
  })
})
