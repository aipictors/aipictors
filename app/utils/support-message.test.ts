import { describe, expect, test } from "bun:test"
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  countSupportMessageLength,
  isSupportMessageErrorCode,
  normalizeSupportMessage,
} from "~/utils/support-message"

describe("support-message", () => {
  test("空白だけなら null、前後の空白は除く", () => {
    expect(normalizeSupportMessage("   ")).toBeNull()
    expect(normalizeSupportMessage("  いつもありがとう ")).toBe(
      "いつもありがとう",
    )
  })

  test("200 文字で切る（絵文字も 1 文字と数える）", () => {
    expect(normalizeSupportMessage("あ".repeat(250))).toBe("あ".repeat(200))
    const emoji = "😀".repeat(SUPPORT_MESSAGE_MAX_LENGTH + 5)
    expect(countSupportMessageLength(emoji)).toBe(205)
    expect(
      countSupportMessageLength(normalizeSupportMessage(emoji) ?? ""),
    ).toBe(SUPPORT_MESSAGE_MAX_LENGTH)
  })

  test("メッセージのエラーコードを見分ける", () => {
    expect(isSupportMessageErrorCode("SUPPORT_MESSAGE_REJECTED")).toBe(true)
    expect(isSupportMessageErrorCode("SUPPORT_USER_ONLY")).toBe(false)
    expect(isSupportMessageErrorCode(null)).toBe(false)
  })
})
