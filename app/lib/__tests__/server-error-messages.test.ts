import { setupI18n } from "@lingui/core"
import { describe, expect, test } from "bun:test"
import {
  getOriginalErrorMessage,
  serverErrorFallbackMessage,
  translateServerErrorMessage,
} from "~/lib/server-error-messages"

const i18nOf = (locale: string) => {
  const i18n = setupI18n()
  i18n.load(locale, {})
  i18n.activate(locale)
  return i18n
}

const translate = (locale: string, message: string) =>
  translateServerErrorMessage(i18nOf(locale), message, serverErrorFallbackMessage)

describe("translateServerErrorMessage", () => {
  test("日本語の画面は元の文のまま", () => {
    expect(translate("ja", "同時生成数の上限")).toBe("同時生成数の上限")
  })

  test("日本語を含まない文はそのまま", () => {
    expect(translate("en", "Internal server error")).toBe(
      "Internal server error",
    )
  })

  test("知っている文は対応する文（訳のない言語では元の文）になる", () => {
    // 訳を読んでいない I18n では記述子の元の文が返る。代わりの文になっていないことで照合を確かめる
    expect(translate("en", "コイン残高が不足しています。")).toBe(
      "コイン残高が不足しています。",
    )
    expect(translate("en", "作品が見つかりませんでした")).toBe(
      "作品が見つかりませんでした",
    )
  })

  test("文末の句点や前後の文が違っても、長い文は含まれていれば照合する", () => {
    expect(translate("en", "Error: コイン残高が不足しています")).toBe(
      "コイン残高が不足しています。",
    )
  })

  test("短い文は別の文の一部では照合しない", () => {
    const fallback = i18nOf("en")._(serverErrorFallbackMessage)
    expect(translate("en", "今日の上限に達しました、また明日")).toBe(fallback)
  })

  test("Gemini のプラン制限の文は（サーバーの文のまま）照合され、代わりの文にならない", () => {
    const serverMessage =
      "Gemini Nano Banana / Gemini Nano Banana 2 はLite以上のプランの機能です（Nano Banana 2 はStandard以上）。無料プランでは現在ご利用いただけません。フリーコインで作れるのは週にLite 5枚・Standard 20枚・Premium 40枚までで、超えた分はプレミアムコインで作れます。"
    const fallback = i18nOf("en")._(serverErrorFallbackMessage)
    expect(translate("en", serverMessage)).not.toBe(fallback)
    expect(translate("en", serverMessage)).toContain("無料プランでは現在")
  })

  test("知らない日本語の文は代わりの文になる", () => {
    const fallback = i18nOf("en")._(serverErrorFallbackMessage)
    expect(translate("en", "まったく新しいエラーです")).toBe(fallback)
  })
})

describe("getOriginalErrorMessage", () => {
  test("extensions に残した元の文を返す", () => {
    expect(
      getOriginalErrorMessage({
        message: "Not enough coins",
        graphQLErrors: [
          {
            message: "Not enough coins",
            extensions: { originalMessage: "コイン残高が不足しています。" },
          },
        ],
      }),
    ).toBe("コイン残高が不足しています。")
  })

  test("元の文がなければ message を返す", () => {
    expect(getOriginalErrorMessage(new Error("失敗しました"))).toBe(
      "失敗しました",
    )
    expect(getOriginalErrorMessage(null)).toBe("")
  })
})
