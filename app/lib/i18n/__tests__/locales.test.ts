import { describe, expect, test } from "bun:test"
import {
  getLocaleConfig,
  isSupportedLocale,
  LOCALES,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"
import { createMeta } from "~/utils/create-meta"
import {
  buildAlternateLocaleUrls,
  buildLocalePath,
  parseLocalePath,
  toLocaleFromAcceptLanguage,
} from "~/utils/locale-path"

const SITE_URL = "https://www.aipictors.com"

describe("言語の一覧", () => {
  test("言語のコードと URL の接頭辞は重ならない", () => {
    const codes = LOCALES.map((locale) => locale.code)
    const prefixes = LOCALES.map((locale) => locale.pathPrefix).filter(Boolean)
    expect(new Set(codes).size).toBe(codes.length)
    expect(new Set(prefixes).size).toBe(prefixes.length)
  })

  test("訳がないときの代わりの言語は一覧にある言語", () => {
    for (const locale of LOCALES) {
      for (const fallback of locale.fallbacks) {
        expect(isSupportedLocale(fallback)).toBe(true)
      }
    }
  })

  test("URL の接頭辞から言語を読む（/ja は日本語、ほかの語は言語ではない）", () => {
    expect(toLocaleFromPathPrefix("en")).toBe("en")
    expect(toLocaleFromPathPrefix("ja")).toBe("ja")
    expect(toLocaleFromPathPrefix("posts")).toBeNull()
    expect(toLocaleFromPathPrefix(undefined)).toBeNull()
  })

  test("日本語は接頭辞なし、英語は /en", () => {
    expect(buildLocalePath("ja", "/en/r/posts/1")).toBe("/r/posts/1")
    expect(buildLocalePath("en", "/r/posts/1")).toBe("/en/r/posts/1")
    expect(parseLocalePath("/en/r/tags/猫")).toEqual({
      locale: "en",
      isSensitive: true,
      remainder: "/tags/猫",
    })
  })

  test("ブラウザの言語は対応している言語のうち先にあるもの。どれもなければ英語、指定がなければ日本語", () => {
    expect(toLocaleFromAcceptLanguage("ko-KR,ko;q=0.9,ja;q=0.8,en;q=0.7")).toBe(
      "ja",
    )
    expect(toLocaleFromAcceptLanguage("zh-TW,zh;q=0.9")).toBe("en")
    expect(toLocaleFromAcceptLanguage("en-US,ja;q=0.5")).toBe("en")
    expect(toLocaleFromAcceptLanguage("")).toBe("ja")
  })
})

describe("hreflang", () => {
  test("各言語版と x-default（英語）を出す", () => {
    expect(
      buildAlternateLocaleUrls("/en/events", SITE_URL, "?page=2").alternates,
    ).toEqual([
      { hreflang: "ja", href: `${SITE_URL}/events?page=2` },
      { hreflang: "en", href: `${SITE_URL}/en/events?page=2` },
      { hreflang: "x-default", href: `${SITE_URL}/en/events?page=2` },
    ])
  })
})

describe("og:locale", () => {
  const ogLocales = (lang?: string) =>
    createMeta({ title: "t", enTitle: "t" }, undefined, lang)
      .filter(
        (tag) =>
          "property" in tag &&
          (tag.property === "og:locale" ||
            tag.property === "og:locale:alternate"),
      )
      .map((tag) => ("content" in tag ? tag.content : null))

  test("今の言語と、ほかの言語を alternate に出す", () => {
    expect(ogLocales("ja")).toEqual(["ja_JP", "en_US"])
    expect(ogLocales("en")).toEqual(["en_US", "ja_JP"])
    expect(ogLocales(undefined)).toEqual(["ja_JP", "en_US"])
    expect(getLocaleConfig("en").ogLocale).toBe("en_US")
  })
})
