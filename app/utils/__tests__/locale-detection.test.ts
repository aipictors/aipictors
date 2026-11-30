import { describe, expect, test } from "bun:test"
import { LOCALES, type SupportedLocale } from "~/lib/i18n/locales"
import { checkLocaleRedirect } from "~/utils/check-locale-redirect"
import {
  buildLocalePath,
  toLocaleFromAcceptLanguage,
} from "~/utils/locale-path"

/**
 * 16 言語すべてで、ブラウザの言語（Accept-Language）・cookie からの言語の決め方と転送を確かめる
 */
// happy-dom の Request は Cookie を落とすので、ヘッダーだけの形にする
const createRequest = (url: string, headers: Record<string, string> = {}) => {
  const normalized = new Map(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]),
  )
  return {
    url,
    headers: {
      get: (key: string) => normalized.get(key.toLowerCase()) ?? null,
    },
  } as Request
}

/** 各言語の代表的なブラウザの言語設定（Chrome・Safari・Android が送る形） */
const BROWSER_LANGUAGES: Record<SupportedLocale, string[]> = {
  ja: ["ja", "ja-JP", "ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7"],
  en: ["en", "en-US", "en-GB,en;q=0.9", "en-AU", "en-IN,hi;q=0.9"],
  "zh-Hant": [
    "zh-TW",
    "zh-HK",
    "zh-MO",
    "zh-Hant",
    "zh-Hant-TW",
    "zh-TW,zh;q=0.9,en;q=0.8",
    "yue-HK",
    "yue",
  ],
  ko: ["ko", "ko-KR", "ko-KR,ko;q=0.9,en-US;q=0.8"],
  "zh-Hans": [
    "zh",
    "zh-CN",
    "zh-SG",
    "zh-Hans",
    "zh-Hans-CN",
    "zh-Hans-HK",
    "zh-CN,zh;q=0.9",
  ],
  ru: ["ru", "ru-RU", "ru-RU,ru;q=0.9,en;q=0.8"],
  es: ["es", "es-ES", "es-MX", "es-419", "es-AR,es;q=0.9"],
  pt: ["pt", "pt-BR", "pt-PT", "pt-BR,pt;q=0.9,en;q=0.8"],
  de: ["de", "de-DE", "de-AT", "de-CH"],
  fr: ["fr", "fr-FR", "fr-CA", "fr-BE,fr;q=0.9"],
  it: ["it", "it-IT", "it-CH"],
  id: ["id", "id-ID", "in", "in-ID", "id-ID,id;q=0.9,en;q=0.8"],
  sv: ["sv", "sv-SE", "sv-FI"],
  hi: ["hi", "hi-IN", "hi-IN,hi;q=0.9,en;q=0.8"],
  vi: ["vi", "vi-VN", "vi-VN,vi;q=0.9,en;q=0.8"],
  th: ["th", "th-TH", "th-TH-u-nu-thai", "th-TH,th;q=0.9,en;q=0.8"],
}

describe("ブラウザの言語から 16 言語を決める", () => {
  test("一覧のすべての言語に代表的な言語設定がある", () => {
    expect(Object.keys(BROWSER_LANGUAGES).sort()).toEqual(
      LOCALES.map((locale) => locale.code).sort(),
    )
  })

  for (const [locale, headers] of Object.entries(BROWSER_LANGUAGES)) {
    test(locale, () => {
      for (const header of headers) {
        expect([header, toLocaleFromAcceptLanguage(header)]).toEqual([
          header,
          locale,
        ])
        // 大文字・小文字と空白の違いは同じ
        expect(toLocaleFromAcceptLanguage(` ${header.toUpperCase()} `)).toBe(
          locale as SupportedLocale,
        )
      }
    })
  }

  test("対応していない言語は英語（北欧・フィリピン・マレー語など）", () => {
    for (const header of [
      "nb-NO",
      "no",
      "nn",
      "da-DK",
      "fi-FI",
      "is",
      "fil-PH",
      "tl",
      "ms-MY",
      "ms",
      "nl-NL",
      "pl",
      "tr-TR",
      "ar-SA",
      "uk-UA",
      "he-IL",
      "fa-IR",
      "bn-BD",
    ]) {
      expect([header, toLocaleFromAcceptLanguage(header)]).toEqual([
        header,
        "en",
      ])
    }
  })

  test("対応していない言語の次に対応している言語があれば、そちら", () => {
    expect(toLocaleFromAcceptLanguage("nb-NO,nb;q=0.9,sv;q=0.8,en;q=0.7")).toBe(
      "sv",
    )
    expect(toLocaleFromAcceptLanguage("ms-MY,ms;q=0.9,id;q=0.8")).toBe("id")
    expect(toLocaleFromAcceptLanguage("uk-UA,uk;q=0.9,ru;q=0.8")).toBe("ru")
    expect(toLocaleFromAcceptLanguage("ca-ES,ca;q=0.9,es;q=0.8")).toBe("es")
  })

  test("q の値の順（書いた順より優先）・q=0 は使わない", () => {
    expect(toLocaleFromAcceptLanguage("en;q=0.5,ko;q=0.9")).toBe("ko")
    expect(toLocaleFromAcceptLanguage("th;q=0,vi;q=0.8")).toBe("vi")
    expect(toLocaleFromAcceptLanguage("de;q=0.8,fr;q=0.8")).toBe("de")
  })

  test("言語の指定がない（検索エンジンなど）は日本語", () => {
    for (const header of [null, undefined, "", "*", " ", "*;q=0.5"]) {
      expect(toLocaleFromAcceptLanguage(header)).toBe("ja")
    }
  })
})

describe("16 言語の転送（cookie が優先）", () => {
  for (const config of LOCALES) {
    const header = BROWSER_LANGUAGES[config.code][0] ?? config.code
    const localized = buildLocalePath(config.code, "/posts/1")

    test(`${config.code}: ブラウザの言語`, () => {
      const response = checkLocaleRedirect(
        createRequest("https://www.aipictors.com/posts/1?page=2", {
          "Accept-Language": header,
        }),
      )
      if (config.code === "ja") {
        expect(response).toBeNull()
      } else {
        expect(response?.status).toBe(302)
        expect(response?.headers.Location).toBe(`${localized}?page=2`)
      }
      // その言語の URL ならそのまま
      expect(
        checkLocaleRedirect(
          createRequest(`https://www.aipictors.com${localized}`, {
            "Accept-Language": header,
          }),
        ),
      ).toBeNull()
    })

    test(`${config.code}: cookie はブラウザの言語より優先`, () => {
      // 韓国語のブラウザで、言語の切り替えでこの言語を選んだ人
      const response = checkLocaleRedirect(
        createRequest("https://www.aipictors.com/ko/posts/1", {
          "Accept-Language": "ko-KR,ko;q=0.9",
          Cookie: `locale=${config.code}`,
        }),
      )
      if (config.code === "ko") {
        expect(response).toBeNull()
      } else {
        expect(response?.status).toBe(302)
        expect(response?.headers.Location).toBe(localized)
      }
    })
  }

  test("知らない cookie の値は使わずにブラウザの言語", () => {
    const response = checkLocaleRedirect(
      createRequest("https://www.aipictors.com/posts/1", {
        "Accept-Language": "th-TH",
        Cookie: "locale=xx",
      }),
    )
    expect(response?.headers.Location).toBe("/th/posts/1")
  })

  test("言語の指定がない人は、どの言語の URL もそのまま（検索エンジンが各言語を読める）", () => {
    for (const config of LOCALES) {
      const localized = buildLocalePath(config.code, "/rankings")
      expect(
        checkLocaleRedirect(
          createRequest(`https://www.aipictors.com${localized}`),
        ),
      ).toBeNull()
    }
  })

  test("R18 のページも同じ（/r の後ろではなく前に言語）", () => {
    const response = checkLocaleRedirect(
      createRequest("https://www.aipictors.com/r/posts", {
        "Accept-Language": "vi-VN",
      }),
    )
    expect(response?.headers.Location).toBe(buildLocalePath("vi", "/r/posts"))
  })
})
