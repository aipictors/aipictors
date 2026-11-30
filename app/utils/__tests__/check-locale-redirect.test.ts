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
  test("日本語と英語のうち希望順で先の方", () => {
    expect(toLocaleFromAcceptLanguage("en-US,en;q=0.9,ja;q=0.8")).toBe("en")
    expect(toLocaleFromAcceptLanguage("ja,en-US;q=0.9")).toBe("ja")
    expect(toLocaleFromAcceptLanguage("en;q=0.5,ja;q=0.9")).toBe("ja")
    expect(toLocaleFromAcceptLanguage("nl-NL,nl;q=0.9,en;q=0.8")).toBe("en")
    expect(toLocaleFromAcceptLanguage("nl,ja;q=0.5")).toBe("ja")
  })

  test("日本語も英語もない海外のブラウザは英語、言語設定がなければ日本語", () => {
    expect(toLocaleFromAcceptLanguage("nl-NL,nl;q=0.9")).toBe("en")
    expect(toLocaleFromAcceptLanguage(null)).toBe("ja")
    expect(toLocaleFromAcceptLanguage("")).toBe("ja")
    expect(toLocaleFromAcceptLanguage("*")).toBe("ja")
  })
})

describe("韓国語・繁体字の中国語", () => {
  test("ko は韓国語、台湾・香港・マカオと Hant は繁体字。ほかの中国語は簡体字", () => {
    expect(toLocaleFromAcceptLanguage("ko-KR,ko;q=0.9,en;q=0.8")).toBe("ko")
    expect(toLocaleFromAcceptLanguage("ko")).toBe("ko")
    expect(toLocaleFromAcceptLanguage("zh-TW,zh;q=0.9")).toBe("zh-Hant")
    expect(toLocaleFromAcceptLanguage("zh-HK")).toBe("zh-Hant")
    expect(toLocaleFromAcceptLanguage("zh-MO")).toBe("zh-Hant")
    expect(toLocaleFromAcceptLanguage("zh-Hant-TW")).toBe("zh-Hant")
    expect(toLocaleFromAcceptLanguage("zh-Hans-HK")).toBe("zh-Hans")
    expect(toLocaleFromAcceptLanguage("zh,zh-CN;q=0.9")).toBe("zh-Hans")
    expect(toLocaleFromAcceptLanguage("zh-CN,ja;q=0.5")).toBe("zh-Hans")
    expect(toLocaleFromAcceptLanguage("zh-SG")).toBe("zh-Hans")
    expect(toLocaleFromAcceptLanguage("zh-Hans")).toBe("zh-Hans")
  })

  test("ロシア語・スペイン語・ポルトガル語・ドイツ語・フランス語・イタリア語・インドネシア語・スウェーデン語・ヒンディー語", () => {
    expect(toLocaleFromAcceptLanguage("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru")
    expect(toLocaleFromAcceptLanguage("es-MX,es;q=0.9")).toBe("es")
    expect(toLocaleFromAcceptLanguage("es-419")).toBe("es")
    expect(toLocaleFromAcceptLanguage("pt-BR,pt;q=0.9")).toBe("pt")
    expect(toLocaleFromAcceptLanguage("pt-PT")).toBe("pt")
    expect(toLocaleFromAcceptLanguage("de-DE,de;q=0.9,en;q=0.8")).toBe("de")
    expect(toLocaleFromAcceptLanguage("de-AT")).toBe("de")
    expect(toLocaleFromAcceptLanguage("fr-CA,fr;q=0.9")).toBe("fr")
    expect(toLocaleFromAcceptLanguage("it-IT")).toBe("it")
    expect(toLocaleFromAcceptLanguage("id-ID,id;q=0.9")).toBe("id")
    expect(toLocaleFromAcceptLanguage("in-ID")).toBe("id")
    expect(toLocaleFromAcceptLanguage("sv-SE")).toBe("sv")
    expect(toLocaleFromAcceptLanguage("hi-IN,hi;q=0.9,en;q=0.8")).toBe("hi")
    expect(toLocaleFromAcceptLanguage("en-IN,hi;q=0.9")).toBe("en")
    expect(toLocaleFromAcceptLanguage("fr;q=0.5,ja;q=0.9")).toBe("ja")
  })

  test("ベトナム語・タイ語", () => {
    expect(toLocaleFromAcceptLanguage("vi-VN,vi;q=0.9,en;q=0.8")).toBe("vi")
    expect(toLocaleFromAcceptLanguage("vi")).toBe("vi")
    expect(toLocaleFromAcceptLanguage("th-TH,th;q=0.9,en;q=0.8")).toBe("th")
    expect(toLocaleFromAcceptLanguage("th")).toBe("th")
    expect(toLocaleFromAcceptLanguage("th;q=0.5,ja;q=0.9")).toBe("ja")
  })

  test("ブラウザの言語で /vi・/th へ転送する", () => {
    for (const lang of ["vi", "th"]) {
      const response = checkLocaleRedirect(
        createMockRequest("http://example.com/rankings", {
          "Accept-Language": lang,
        }),
      )
      expect(response?.status).toBe(302)
      expect(response?.headers.Location).toBe(`/${lang}/rankings`)
    }
  })

  test("ブラウザの言語・cookie で /es・/zh-hans へ転送する", () => {
    const es = checkLocaleRedirect(
      createMockRequest("http://example.com/rankings", {
        "Accept-Language": "es",
      }),
    )
    expect(es?.status).toBe(302)
    expect(es?.headers.Location).toBe("/es/rankings")

    const zh = checkLocaleRedirect(
      createMockRequest("http://example.com/posts/1", {
        Cookie: "locale=zh-Hans",
      }),
    )
    expect(zh?.headers.Location).toBe("/zh-hans/posts/1")
  })

  test("ブラウザの言語・cookie で /ko・/zh-hant へ転送する", () => {
    const ko = checkLocaleRedirect(
      createMockRequest("http://example.com/rankings", {
        "Accept-Language": "ko-KR,ko;q=0.9",
      }),
    )
    expect(ko?.status).toBe(302)
    expect(ko?.headers.Location).toBe("/ko/rankings")

    const zh = checkLocaleRedirect(
      createMockRequest("http://example.com/en/posts/1?page=2", {
        Cookie: "locale=zh-Hant",
      }),
    )
    expect(zh?.headers.Location).toBe("/zh-hant/posts/1?page=2")

    expect(
      checkLocaleRedirect(
        createMockRequest("http://example.com/ko/rankings", {
          "Accept-Language": "ko",
        }),
      ),
    ).toBeNull()
  })

  test("cookie で日本語を選んだ人は /ko から日本語へ戻す", () => {
    const result = checkLocaleRedirect(
      createMockRequest("http://example.com/ko/r/posts/1", {
        Cookie: "locale=ja",
      }),
    )
    expect(result?.headers.Location).toBe("/r/posts/1")
  })
})
