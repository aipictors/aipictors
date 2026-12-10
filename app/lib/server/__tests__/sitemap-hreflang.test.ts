import { describe, expect, test } from "bun:test"
import {
  INTL_SITEMAP_LOCALES,
  PRIMARY_SITEMAP_LOCALES,
  SITE_URL,
  toUrlSetXml,
} from "~/lib/server/sitemap.server"

const locs = (xml: string) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])

const hreflangsOfFirstUrl = (xml: string) =>
  [
    ...(xml.match(/<url>.*?<\/url>/)?.[0] ?? "").matchAll(
      /hreflang="([^"]+)"/g,
    ),
  ].map((match) => match[1])

describe("toUrlSetXml", () => {
  test("全言語の URL を互いの別言語版として載せる", () => {
    const xml = toUrlSetXml([{ loc: `${SITE_URL}/tags/cat` }])
    expect(locs(xml)).toHaveLength(16)
    expect(xml).toContain(`<loc>${SITE_URL}/tags/cat</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/en/tags/cat</loc>`)
    expect(xml).toContain(`<loc>${SITE_URL}/zh-hant/tags/cat</loc>`)
    const hreflangs = hreflangsOfFirstUrl(xml)
    expect(hreflangs).toHaveLength(17)
    expect(hreflangs).toContain("pt-BR")
    expect(hreflangs.at(-1)).toBe("x-default")
  })

  test("ファイルに載せる言語を分けても、hreflang には全部の言語版を出す", () => {
    const primary = toUrlSetXml([{ loc: `${SITE_URL}/tags/cat` }], {
      locales: PRIMARY_SITEMAP_LOCALES,
    })
    const intl = toUrlSetXml([{ loc: `${SITE_URL}/tags/cat` }], {
      locales: INTL_SITEMAP_LOCALES,
    })
    expect(locs(primary)).toEqual([
      `${SITE_URL}/tags/cat`,
      `${SITE_URL}/en/tags/cat`,
    ])
    expect(locs(intl)).toHaveLength(14)
    expect(locs(intl)).not.toContain(`${SITE_URL}/tags/cat`)
    expect(hreflangsOfFirstUrl(primary)).toEqual(hreflangsOfFirstUrl(intl))
  })

  test("訳のある言語版だけ載せる（訳のないタグは日本語の URL だけ）", () => {
    const xml = toUrlSetXml([
      { loc: `${SITE_URL}/tags/cat`, locales: ["ja", "en", "ko"] },
      { loc: `${SITE_URL}/tags/%E3%83%AD%E3%83%AA`, locales: ["ja"] },
    ])
    expect(locs(xml)).toEqual([
      `${SITE_URL}/tags/cat`,
      `${SITE_URL}/en/tags/cat`,
      `${SITE_URL}/ko/tags/cat`,
      `${SITE_URL}/tags/%E3%83%AD%E3%83%AA`,
    ])
    expect(hreflangsOfFirstUrl(xml)).toEqual(["ja", "en", "ko", "x-default"])
    expect(xml.split("<url>").at(-1)).not.toContain("hreflang")
  })

  test("R18・日本語だけのページは日本語の URL だけ", () => {
    const xml = toUrlSetXml([
      { loc: `${SITE_URL}/r/rankings` },
      { loc: `${SITE_URL}/guides/generate-and-post` },
    ])
    expect(locs(xml)).toEqual([
      `${SITE_URL}/r/rankings`,
      `${SITE_URL}/guides/generate-and-post`,
    ])
    expect(xml).not.toContain("hreflang")
  })

  test("英語版のある解説記事は日本語と英語の URL だけ", () => {
    const xml = toUrlSetXml([{ loc: `${SITE_URL}/guides/prompt-basics` }])
    expect(locs(xml)).toEqual([
      `${SITE_URL}/guides/prompt-basics`,
      `${SITE_URL}/en/guides/prompt-basics`,
    ])
    expect(hreflangsOfFirstUrl(xml)).toEqual(["ja", "en", "x-default"])
  })

  test("XML として読める", () => {
    const xml = toUrlSetXml([
      { loc: `${SITE_URL}/tags/a&b`, locales: ["ja", "en"] },
    ])
    expect(xml).toContain(`<loc>${SITE_URL}/tags/a&amp;b</loc>`)
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/)
  })
})

describe("作品の詳細ページ", () => {
  test("載せる言語がなければ日本語の URL だけで hreflang を付けない", () => {
    const xml = toUrlSetXml([{ loc: `${SITE_URL}/posts/123` }])
    expect(locs(xml)).toEqual([`${SITE_URL}/posts/123`])
    expect(xml).not.toContain("hreflang")
  })

  test("タイトルの訳がある言語版だけ、画像のタイトルもその言語の訳", () => {
    const xml = toUrlSetXml([
      {
        loc: `${SITE_URL}/posts/123`,
        locales: ["ja", "en", "de"],
        images: [
          {
            loc: "https://example.com/a.webp",
            title: "夕焼け",
            titles: { en: "Sunset", de: "Sonnenuntergang" },
          },
        ],
      },
    ])
    expect(locs(xml)).toEqual([
      `${SITE_URL}/posts/123`,
      `${SITE_URL}/en/posts/123`,
      `${SITE_URL}/de/posts/123`,
    ])
    expect(xml).not.toContain("/ko/posts/")
    expect(xml).toContain("<image:title>夕焼け</image:title>")
    expect(xml).toContain("<image:title>Sunset</image:title>")
    expect(xml).toContain("<image:title>Sonnenuntergang</image:title>")
    expect(hreflangsOfFirstUrl(xml)).toEqual(["ja", "en", "de", "x-default"])
  })

  test("1 ファイルは 5 万 URL・50MB まで", () => {
    const xml = toUrlSetXml(
      Array.from({ length: 60_000 }, (_, index) => ({
        loc: `${SITE_URL}/posts/${index}`,
        locales: ["ja" as const],
      })),
    )
    expect(locs(xml)).toHaveLength(50_000)
    const large = toUrlSetXml(
      Array.from({ length: 4000 }, (_, index) => ({
        loc: `${SITE_URL}/tags/t${index}`,
      })),
    )
    expect(locs(large).length).toBeLessThan(50_000)
    expect(new TextEncoder().encode(large).length).toBeLessThan(
      50 * 1024 * 1024,
    )
  })
})
