import { describe, expect, test } from "bun:test"
import { trimTitleTranslations } from "~/utils/trim-title-translations"

const work = {
  id: "1",
  titleTranslations: [
    { locale: "en", text: "Cat" },
    { locale: "ko", text: "고양이" },
    { locale: "fr", text: "Chat" },
  ],
}

describe("trimTitleTranslations", () => {
  test("画面の言語と英語だけ残す", () => {
    const [trimmed] = trimTitleTranslations([work], "ko")
    expect(trimmed?.titleTranslations.map((item) => item.locale)).toEqual([
      "en",
      "ko",
    ])
  })

  test("日本語の画面は英語だけ残す", () => {
    const [trimmed] = trimTitleTranslations([work], "ja")
    expect(trimmed?.titleTranslations.map((item) => item.locale)).toEqual([
      "en",
    ])
  })

  test("訳のない作品はそのまま返す", () => {
    const empty = { id: "2", titleTranslations: [] }
    expect(trimTitleTranslations([empty], "ko")[0]).toBe(empty)
  })
})
