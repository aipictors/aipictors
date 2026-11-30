import { describe, expect, test } from "bun:test"
import {
  getLocaleConfig,
  isSupportedLocale,
  LOCALE_PREFIX_PATTERN,
  LOCALES,
  PREFIXED_LOCALE_PATTERN,
  toLocaleFromLang,
  toLocaleFromPathPrefix,
  usesEnglishContent,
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
    expect(toLocaleFromAcceptLanguage("nl-NL,nl;q=0.9,ja;q=0.8,en;q=0.7")).toBe(
      "ja",
    )
    expect(toLocaleFromAcceptLanguage("fr-FR,fr;q=0.9,ja;q=0.8")).toBe("fr")
    expect(toLocaleFromAcceptLanguage("ko-KR,ko;q=0.9,ja;q=0.8")).toBe("ko")
    expect(toLocaleFromAcceptLanguage("zh-TW,zh;q=0.9")).toBe("zh-Hant")
    expect(toLocaleFromAcceptLanguage("zh-CN,zh;q=0.9")).toBe("zh-Hans")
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
      ...LOCALES.slice(2).map((locale) => ({
        hreflang: locale.hreflang,
        href: `${SITE_URL}/${locale.pathPrefix}/events?page=2`,
      })),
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
    const others = LOCALES.slice(2).map((locale) => locale.ogLocale)
    expect(ogLocales("ja")).toEqual(["ja_JP", "en_US", ...others])
    expect(ogLocales("en")).toEqual(["en_US", "ja_JP", ...others])
    expect(ogLocales(undefined)).toEqual(["ja_JP", "en_US", ...others])
    expect(getLocaleConfig("en").ogLocale).toBe("en_US")
  })
})

describe("日本語・英語以外の言語（韓国語・繁体字の中国語など）", () => {
  const robots = (lang?: string) =>
    createMeta({ title: "t", enTitle: "t" }, undefined, lang).find(
      (tag) => "name" in tag && tag.name === "robots",
    )

  test("URL の接頭辞は /ko・/zh-hant、言語のコードは ko・zh-Hant", () => {
    expect(toLocaleFromPathPrefix("ko")).toBe("ko")
    expect(toLocaleFromPathPrefix("zh-hant")).toBe("zh-Hant")
    expect(toLocaleFromPathPrefix("zh-Hant")).toBeNull()
    expect(toLocaleFromLang("zh-hant")).toBe("zh-Hant")
    expect(toLocaleFromLang("zh-Hant")).toBe("zh-Hant")
    expect(toLocaleFromLang(undefined)).toBe("ja")
    expect(buildLocalePath("zh-Hant", "/r/posts/1")).toBe("/zh-hant/r/posts/1")
    expect(buildLocalePath("ja", "/ko/r/posts/1")).toBe("/r/posts/1")
    expect(parseLocalePath("/ko/r/tags/猫").locale).toBe("ko")
  })

  test("日本語・英語で持つ値は、日本語以外のすべての言語で英語", () => {
    expect(usesEnglishContent("ko")).toBe(true)
    expect(usesEnglishContent("zh-hant")).toBe(true)
    expect(usesEnglishContent("en")).toBe(true)
    expect(usesEnglishContent("ja")).toBe(false)
    expect(usesEnglishContent(undefined)).toBe(false)
    expect(usesEnglishContent("r")).toBe(false)
  })

  test("URL を見分ける正規表現の部分", () => {
    expect(LOCALE_PREFIX_PATTERN).toBe(
      "(?:ja|en|zh-hant|ko|zh-hans|ru|es|pt|de|fr|it|id|sv|hi|vi|th)",
    )
    expect(PREFIXED_LOCALE_PATTERN).toBe(
      "(?:en|zh-hant|ko|zh-hans|ru|es|pt|de|fr|it|id|sv|hi|vi|th)",
    )
    expect(toLocaleFromPathPrefix("zh-hans")).toBe("zh-Hans")
    expect(toLocaleFromPathPrefix("pt")).toBe("pt")
    expect(getLocaleConfig("pt").hreflang).toBe("pt-BR")
  })

  test("全言語を検索に載せ、hreflang・og:locale:alternate で互いに案内する", () => {
    for (const lang of ["ko", "zh-hant", "en", "th"]) {
      expect(robots(lang)).toEqual({
        name: "robots",
        content: "index, follow, max-image-preview:large",
      })
    }
    const hreflangs = buildAlternateLocaleUrls(
      "/ko/events",
      SITE_URL,
    ).alternates.map((item) => item.hreflang)
    expect(hreflangs).toHaveLength(17)
    expect(hreflangs.slice(0, 4)).toEqual(["ja", "en", "zh-Hant", "ko"])
    expect(hreflangs.at(-1)).toBe("x-default")
    expect(
      buildAlternateLocaleUrls("/ko/events", SITE_URL).alternates.at(-1)?.href,
    ).toBe(`${SITE_URL}/en/events`)
    expect(buildAlternateLocaleUrls("/ko/events", SITE_URL).canonical).toBe(
      `${SITE_URL}/ko/events`,
    )
    const ogLocales = createMeta({ title: "t" }, undefined, "ko")
      .filter(
        (tag) => "property" in tag && tag.property?.startsWith("og:locale"),
      )
      .map((tag) => ("content" in tag ? tag.content : null))
    expect(ogLocales).toHaveLength(16)
    expect(ogLocales.slice(0, 3)).toEqual(["ko_KR", "ja_JP", "en_US"])
  })
})
