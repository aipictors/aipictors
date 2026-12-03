import { setupI18n } from "@lingui/core"
import { describe, expect, test } from "bun:test"
import { translatePromptKeywordLabel } from "~/lib/prompt-keyword-labels"

const i18nOf = (locale: string) => {
  const i18n = setupI18n()
  i18n.load(locale, {})
  i18n.activate(locale)
  return i18n
}

describe("translatePromptKeywordLabel", () => {
  test("日本語の画面は API の名前のまま", () => {
    expect(translatePromptKeywordLabel(i18nOf("ja"), "ja", "女の子", ["girl"])).toBe(
      "女の子",
    )
  })

  test("日本語以外で訳のない名前は、英語の短い値を表示名にする", () => {
    expect(
      translatePromptKeywordLabel(i18nOf("en"), "en", "新しい名前", ["new thing"]),
    ).toBe("new thing")
  })

  test("お題の日付は残して前の部分を英語の値にする", () => {
    expect(
      translatePromptKeywordLabel(i18nOf("en"), "en", "宝くじ(12/05)", [
        "lottery ticket",
        "jackpot",
      ]),
    ).toBe("lottery ticket(12/05)")
  })

  test("LoRA の指定などプロンプト用の長い値は表示名にしない", () => {
    expect(
      translatePromptKeywordLabel(i18nOf("en"), "en", "新キャラ", [
        "<lora:foo:1> foo",
      ]),
    ).toBe("新キャラ")
  })

  test("訳のある名前は訳を出し、プロンプトの値は変えない", () => {
    const words = ["girl"]
    translatePromptKeywordLabel(i18nOf("en"), "en", "女の子", words)
    expect(words).toEqual(["girl"])
  })
})
