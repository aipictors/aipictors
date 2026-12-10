import { describe, expect, test } from "bun:test"
import { buildAlternateLocaleUrls } from "~/utils/locale-path"

const SITE_URL = "https://www.aipictors.com"

describe("buildAlternateLocaleUrls", () => {
  test("ジャンルの入口の canonical にはクエリを残さない", () => {
    for (const path of ["/posts/2d", "/posts/2.5d", "/posts/3d"]) {
      expect(
        buildAlternateLocaleUrls(path, SITE_URL, "?page=3&sortType=LIKES_COUNT")
          .canonical,
      ).toBe(`${SITE_URL}${path}`)
    }
    expect(
      buildAlternateLocaleUrls("/en/posts/3d", SITE_URL, "?page=2").canonical,
    ).toBe(`${SITE_URL}/en/posts/3d`)
  })

  test("ほかの一覧のページ番号は残す", () => {
    expect(
      buildAlternateLocaleUrls("/tags/猫", SITE_URL, "?page=2").canonical,
    ).toEndWith("?page=2")
    expect(
      buildAlternateLocaleUrls("/r/posts/2d", SITE_URL, "?page=2").canonical,
    ).toEndWith("/r/posts/2d?page=2")
  })

  test("イベント一覧は開催予定・終了の切り替えを残す", () => {
    expect(
      buildAlternateLocaleUrls(
        "/events",
        SITE_URL,
        "?status=ENDED&page=2&sort=POPULAR",
      ).canonical,
    ).toBe(`${SITE_URL}/events?status=ENDED&page=2`)
    expect(
      buildAlternateLocaleUrls("/en/events", SITE_URL, "?status=ONGOING")
        .canonical,
    ).toBe(`${SITE_URL}/en/events`)
  })
})

describe("検索（古い形も転送せずに描画する）", () => {
  test("?q= も ?tag= も /search/:q も canonical は同じ", () => {
    for (const [path, search] of [
      ["/r/search", "?q=猫"],
      ["/r/search", "?age_limit=&tag=猫"],
      ["/r/search/猫", ""],
    ]) {
      expect(buildAlternateLocaleUrls(path, SITE_URL, search).canonical).toBe(
        `${SITE_URL}/r/search`,
      )
    }
    expect(
      buildAlternateLocaleUrls("/en/search/cat", SITE_URL, "").canonical,
    ).toBe(`${SITE_URL}/en/search`)
    expect(
      buildAlternateLocaleUrls("/search", SITE_URL, "?q=猫").canonical,
    ).toBe(`${SITE_URL}/search`)
  })
})

describe("日本語だけのページ（英語版のない解説記事）", () => {
  test("英語の URL でも canonical は日本語にし、hreflang を出さない", () => {
    const urls = buildAlternateLocaleUrls(
      "/en/guides/generate-and-post",
      SITE_URL,
    )
    expect(urls.isJaOnly).toBe(true)
    expect(urls.hasLocaleAlternates).toBe(false)
    expect(urls.canonical).toBe(`${SITE_URL}/guides/generate-and-post`)
  })

  test("過去のイベントの特設ページも日本語だけ", () => {
    for (const path of [
      "/es/events/aipictors-3rd-anniversary",
      "/en/events/wakiaiai4",
      "/zh-hant/events/halloween-2025",
    ]) {
      const urls = buildAlternateLocaleUrls(path, SITE_URL)
      expect(urls.isJaOnly).toBe(true)
      expect(urls.hasLocaleAlternates).toBe(false)
      expect(urls.canonical).toBe(`${SITE_URL}${path.replace(/^\/[^/]+/, "")}`)
    }
    expect(
      buildAlternateLocaleUrls("/es/events/aipictors-4th-anniversary", SITE_URL)
        .isJaOnly,
    ).toBe(false)
  })

  test("ほかのページは今までどおり", () => {
    const urls = buildAlternateLocaleUrls("/en/prompts/tags/猫耳", SITE_URL)
    expect(urls.isJaOnly).toBe(false)
    expect(urls.canonical).toBe(`${SITE_URL}/en/prompts/tags/猫耳`)
  })
})

describe("英語版のある解説記事（日本語と英語だけ）", () => {
  test("英語の URL は canonical を自分にし、hreflang は ja・en・x-default（英語）", () => {
    for (const path of ["/en/guides/prompt-basics", "/en/guides"]) {
      const urls = buildAlternateLocaleUrls(path, SITE_URL)
      expect(urls.isJaOnly).toBe(false)
      expect(urls.canonical).toBe(`${SITE_URL}${path}`)
      expect(urls.hasLocaleAlternates).toBe(true)
      expect(urls.alternates).toEqual([
        { hreflang: "ja", href: `${SITE_URL}${path.slice(3)}` },
        { hreflang: "en", href: `${SITE_URL}${path}` },
        { hreflang: "x-default", href: `${SITE_URL}${path}` },
      ])
    }
  })

  test("日本語の URL は canonical を自分にし、英語版を hreflang で案内する", () => {
    const urls = buildAlternateLocaleUrls("/guides/danbooru-tags", SITE_URL)
    expect(urls.canonical).toBe(`${SITE_URL}/guides/danbooru-tags`)
    expect(urls.hasLocaleAlternates).toBe(true)
    expect(urls.alternates.map((item) => item.hreflang)).toEqual([
      "ja",
      "en",
      "x-default",
    ])
  })

  test("ほかの言語の URL は canonical を英語の URL にし、hreflang を出さない", () => {
    const urls = buildAlternateLocaleUrls("/ko/guides/prompt-basics", SITE_URL)
    expect(urls.canonical).toBe(`${SITE_URL}/en/guides/prompt-basics`)
    expect(urls.hasLocaleAlternates).toBe(false)
  })
})

describe("作品の詳細ページ（訳のある言語版だけ検索に載せる）", () => {
  test("載せる言語を渡されなければ hreflang を出さない（R18 の作品ページなど）", () => {
    for (const path of [
      "/posts/123",
      "/en/posts/123",
      "/r/posts/123",
      "/en/r/posts/123",
    ]) {
      expect(buildAlternateLocaleUrls(path, SITE_URL).hasLocaleAlternates).toBe(
        false,
      )
    }
  })

  test("訳のある言語版だけを hreflang で案内する", () => {
    const urls = buildAlternateLocaleUrls("/de/posts/123", SITE_URL, "", [
      "ja",
      "en",
      "de",
    ])
    expect(urls.hasLocaleAlternates).toBe(true)
    expect(urls.canonical).toBe(`${SITE_URL}/de/posts/123`)
    expect(urls.alternates).toEqual([
      { hreflang: "ja", href: `${SITE_URL}/posts/123` },
      { hreflang: "en", href: `${SITE_URL}/en/posts/123` },
      { hreflang: "de", href: `${SITE_URL}/de/posts/123` },
      { hreflang: "x-default", href: `${SITE_URL}/en/posts/123` },
    ])
  })

  test("訳のない言語版（noindex）と、ほかの言語版がない作品は hreflang を出さない", () => {
    expect(
      buildAlternateLocaleUrls("/ko/posts/123", SITE_URL, "", ["ja", "en"])
        .hasLocaleAlternates,
    ).toBe(false)
    expect(
      buildAlternateLocaleUrls("/posts/123", SITE_URL, "", ["ja"])
        .hasLocaleAlternates,
    ).toBe(false)
  })

  test("英語版のない作品の x-default は日本語版", () => {
    const urls = buildAlternateLocaleUrls("/posts/123", SITE_URL, "", [
      "ja",
      "ko",
    ])
    expect(urls.alternates.at(-1)).toEqual({
      hreflang: "x-default",
      href: `${SITE_URL}/posts/123`,
    })
  })

  test("作品の一覧などは全言語の hreflang を出す", () => {
    for (const path of [
      "/posts",
      "/posts/2d",
      "/en",
      "/tags/猫",
      "/es/rankings",
    ]) {
      const urls = buildAlternateLocaleUrls(path, SITE_URL)
      expect(urls.hasLocaleAlternates).toBe(true)
      expect(urls.alternates).toHaveLength(17)
    }
    expect(
      buildAlternateLocaleUrls("/guides/enjoy-together", SITE_URL)
        .hasLocaleAlternates,
    ).toBe(false)
  })
})
