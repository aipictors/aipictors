import { setupI18n } from "@lingui/core"
import { describe, expect, test } from "bun:test"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

const i18nOf = (locale: string) => {
  const i18n = setupI18n()
  i18n.load(locale, {})
  i18n.activate(locale)
  return i18n
}

describe("toLocalizedErrorMessage", () => {
  test("日本語の画面では API の文をそのまま出す", () => {
    expect(
      toLocalizedErrorMessage(
        i18nOf("ja"),
        new Error("残高が足りません"),
        "失敗",
      ),
    ).toBe("残高が足りません")
  })

  test("日本語以外の画面では日本語を含む文を代わりの文にする", () => {
    expect(
      toLocalizedErrorMessage(
        i18nOf("en"),
        new Error("残高が足りません"),
        "Failed",
      ),
    ).toBe("Failed")
  })

  test("画面の言語でない英語の文は出さない", () => {
    const error = new Error("Something exploded")
    expect(toLocalizedErrorMessage(i18nOf("ja"), error, "失敗")).toBe("失敗")
    expect(toLocalizedErrorMessage(i18nOf("ko"), error, "실패")).toBe("실패")
    expect(toLocalizedErrorMessage(i18nOf("en"), error, "Failed")).toBe(
      "Something exploded",
    )
  })

  test("通信の失敗は、画面の言語の文にする", () => {
    expect(
      toLocalizedErrorMessage(i18nOf("ja"), new TypeError("Load failed"), "失敗"),
    ).toContain("通信に失敗しました")
  })

  test("GraphQL のエラーは訳してあるので、英数字だけの文でもそのまま出す", () => {
    const error = new Error("Koin tidak cukup")
    error.name = "ApolloError"
    expect(toLocalizedErrorMessage(i18nOf("id"), error, "Gagal")).toBe(
      "Koin tidak cukup",
    )
  })

  test("文がないとき・Error でないときは代わりの文", () => {
    expect(toLocalizedErrorMessage(i18nOf("en"), new Error(""), "Failed")).toBe(
      "Failed",
    )
    expect(toLocalizedErrorMessage(i18nOf("en"), { code: 1 }, "Failed")).toBe(
      "Failed",
    )
  })
})
