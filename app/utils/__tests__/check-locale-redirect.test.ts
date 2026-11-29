import { describe, expect, test } from "bun:test"
import { checkLocaleRedirect } from "~/utils/check-locale-redirect"
import { toLocaleFromAcceptLanguage } from "~/utils/locale-path"

function createMockRequest(url: string, headers: Record<string, string> = {}) {
  const normalizedHeaders = new Map(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]),
  )

  return {
    url,
    headers: {
      get(key: string) {
        return normalizedHeaders.get(key.toLowerCase()) ?? null
      },
    },
  } as Request
}

describe("checkLocaleRedirect", () => {
  test("英語ブラウザ設定で /en へのリダイレクトが行われる", () => {
    const request = createMockRequest("http://example.com/", {
      "Accept-Language": "en-US,en;q=0.9",
    })
    const result = checkLocaleRedirect(request)

    expect(result).not.toBeNull()
    expect(result?.status).toBe(302)
  })

  test("/ja/… と末尾のスラッシュは恒久的な転送（301）で正規の URL へ", () => {
    for (const [url, location] of [
      ["http://example.com/ja/posts/1", "/posts/1"],
      ["http://example.com/posts/1/", "/posts/1"],
    ]) {
      const result = checkLocaleRedirect(createMockRequest(url))
      expect(result?.status).toBe(301)
      expect(result?.headers.Location).toBe(location)
    }
  })

  test("日本語ブラウザ設定でリダイレクトされない", () => {
    const request = createMockRequest("http://example.com/", {
      "Accept-Language": "ja-JP,ja;q=0.9",
    })
    const result = checkLocaleRedirect(request)

    expect(result).toBeNull()
  })

  test("/en パスでリダイレクトが不要の場合", () => {
    const request = createMockRequest("http://example.com/en", {
      "Accept-Language": "en-US,en;q=0.9",
    })
    const result = checkLocaleRedirect(request)

    expect(result).toBeNull()
  })

  test("ブラウザのロケールが不明な場合、デフォルトでjaを使用", () => {
    const request = createMockRequest("http://example.com/", {})
    const result = checkLocaleRedirect(request)

    expect(result).toBeNull() // デフォルトが ja なのでリダイレクトは不要
  })

  test("locale cookie が en なら日本語ブラウザでも英語にリダイレクトする", () => {
    const request = createMockRequest("http://example.com/", {
      "Accept-Language": "ja-JP,ja;q=0.9",
      Cookie: "locale=en",
    })
    const result = checkLocaleRedirect(request)

    expect(result).not.toBeNull()
    expect(result?.headers.Location).toBe("/en")
  })

  test("cookie がなければ、日本語ブラウザで開いた英語の URL はそのまま", () => {
    const cases: Record<string, string>[] = [
      { "Accept-Language": "ja-JP,ja;q=0.9" },
      {},
    ]
    for (const headers of cases) {
      const request = createMockRequest("http://example.com/en/home", headers)
      expect(checkLocaleRedirect(request)).toBeNull()
    }
  })

  test("locale cookie が ja なら英語ブラウザでも日本語を維持する", () => {
    const request = createMockRequest("http://example.com/en", {
      "Accept-Language": "en-US,en;q=0.9",
      Cookie: "locale=ja",
    })
    const result = checkLocaleRedirect(request)

    expect(result).not.toBeNull()
    expect(result?.headers.Location).toBe("/")
  })
})

describe("toLocaleFromAcceptLanguage", () => {
  test("先頭の言語がサイトの言語ならその言語（Cloudflare の Transform Rules と同じ）", () => {
    expect(toLocaleFromAcceptLanguage("en-US,en;q=0.9,ja;q=0.8")).toBe("en")
    expect(toLocaleFromAcceptLanguage("ja,en-US;q=0.9")).toBe("ja")
    expect(toLocaleFromAcceptLanguage("ko-KR,ko;q=0.9,en;q=0.8")).toBe("ko")
    expect(toLocaleFromAcceptLanguage("es-419,es;q=0.9")).toBe("es")
    expect(toLocaleFromAcceptLanguage("pt-BR,pt;q=0.9")).toBe("pt")
    expect(toLocaleFromAcceptLanguage("de-DE,de;q=0.9,en;q=0.8")).toBe("de")
    expect(toLocaleFromAcceptLanguage("sv-SE")).toBe("sv")
    expect(toLocaleFromAcceptLanguage("hi-IN,hi;q=0.9,en;q=0.8")).toBe("hi")
  })

  test("中国語は台湾・香港などが繁体字、ほかは簡体字", () => {
    expect(toLocaleFromAcceptLanguage("zh-CN,zh;q=0.9")).toBe("zh-hans")
    expect(toLocaleFromAcceptLanguage("zh")).toBe("zh-hans")
    expect(toLocaleFromAcceptLanguage("zh-TW,zh;q=0.9")).toBe("zh-hant")
    expect(toLocaleFromAcceptLanguage("zh-HK")).toBe("zh-hant")
    expect(toLocaleFromAcceptLanguage("zh-Hant-TW")).toBe("zh-hant")
  })

  test("サイトにない言語は、日本語を含まなければ英語。言語設定がなければ日本語", () => {
    expect(toLocaleFromAcceptLanguage("nl-NL,nl;q=0.9")).toBe("en")
    expect(toLocaleFromAcceptLanguage("pl,ja;q=0.5")).toBe("ja")
    expect(toLocaleFromAcceptLanguage(null)).toBe("ja")
    expect(toLocaleFromAcceptLanguage("")).toBe("ja")
    expect(toLocaleFromAcceptLanguage("*")).toBe("ja")
  })
})

describe("checkLocaleRedirect（日本語・英語以外）", () => {
  test("韓国語のブラウザで言語のない URL を開くと /ko へ", () => {
    const result = checkLocaleRedirect(
      createMockRequest("http://example.com/rankings", {
        "Accept-Language": "ko-KR,ko;q=0.9",
      }),
    )
    expect(result?.status).toBe(302)
    expect(result?.headers.Location).toBe("/ko/rankings")
  })

  test("言語のある URL はブラウザ言語では移さない（検索エンジンが各言語版を読めるように）", () => {
    const result = checkLocaleRedirect(
      createMockRequest("http://example.com/es/rankings", {
        "Accept-Language": "ko-KR",
      }),
    )
    expect(result).toBeNull()
  })

  test("言語切替で選んだ言語（cookie）が URL の言語と違えば、選んだ言語へ", () => {
    const result = checkLocaleRedirect(
      createMockRequest("http://example.com/es/rankings?page=2", {
        Cookie: "locale=zh-hant",
      }),
    )
    expect(result?.headers.Location).toBe("/zh-hant/rankings?page=2")
    const toJa = checkLocaleRedirect(
      createMockRequest("http://example.com/ko/rankings", {
        Cookie: "locale=ja",
      }),
    )
    expect(toJa?.headers.Location).toBe("/rankings")
  })
})
