import { describe, expect, test } from "bun:test"
import {
  getIndexedTagLocales,
  getIndexedWorkLocales,
} from "~/utils/content-locale-index"

describe("getIndexedWorkLocales", () => {
  test("タイトルの訳がある言語と日本語だけ", () => {
    expect(
      getIndexedWorkLocales({
        title: "夕焼け",
        sourceLocale: "ja",
        titleTranslations: [
          { locale: "en", text: "Sunset" },
          { locale: "de", text: "Sonnenuntergang" },
          { locale: "ko", text: " " },
        ],
      }),
    ).toEqual(["ja", "en", "de"])
  })

  test("英語は enTitle があれば載せる（日本語を含む enTitle は訳ではない）", () => {
    expect(getIndexedWorkLocales({ title: "猫", enTitle: "Cat" })).toEqual([
      "ja",
      "en",
    ])
    expect(getIndexedWorkLocales({ title: "猫", enTitle: "猫ちゃん" })).toEqual(
      ["ja"],
    )
    expect(getIndexedWorkLocales({ title: "猫", enTitle: "" })).toEqual(["ja"])
  })

  test("原文の言語の版は載せる", () => {
    expect(
      getIndexedWorkLocales({ title: "Sunset city", sourceLocale: "en" }),
    ).toEqual(["ja", "en"])
    expect(getIndexedWorkLocales({ title: "고양이", sourceLocale: "ko" })).toEqual(
      ["ja", "ko"],
    )
  })

  test("タイトルのない作品は日本語だけ", () => {
    expect(
      getIndexedWorkLocales({
        title: "",
        titleTranslations: [{ locale: "en", text: "Untitled" }],
      }),
    ).toEqual(["ja"])
  })
})

describe("getIndexedTagLocales", () => {
  test("名前の訳がある言語と日本語、英語は英語名があるもの", () => {
    expect(
      getIndexedTagLocales({
        name: "猫",
        enName: "Cat",
        nameTranslations: [
          { locale: "en", text: "Cat" },
          { locale: "ko", text: "고양이" },
          { locale: "zh-Hant", text: "貓" },
        ],
      }),
    ).toEqual(["ja", "en", "zh-Hant", "ko"])
  })

  test("訳のないタグは日本語だけ（名前に日本語を含まない英語版は今までどおり）", () => {
    expect(getIndexedTagLocales({ name: "夜景", enName: null })).toEqual(["ja"])
    expect(getIndexedTagLocales({ name: "SDXL", enName: null })).toEqual([
      "ja",
      "en",
    ])
  })

  test("未成年を連想させる語は日本語だけ", () => {
    expect(
      getIndexedTagLocales({
        name: "JC",
        enName: null,
        nameTranslations: [{ locale: "ko", text: "JC" }],
      }),
    ).toEqual(["ja"])
  })
})
