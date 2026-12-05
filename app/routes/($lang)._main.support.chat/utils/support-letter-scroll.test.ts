import { describe, expect, test } from "bun:test"
import { shouldScrollToLatestMessage } from "./support-letter-scroll"

describe("shouldScrollToLatestMessage", () => {
  test("通知から運営のメッセージを開いたときは会話の最後へ動かさない", () => {
    expect(
      shouldScrollToLatestMessage({
        focusedLetterId: "123",
        hasSentMessage: false,
      }),
    ).toBe(false)
  })

  test("メッセージを開いたあとでも、利用者が送ったら最新へ動かす", () => {
    expect(
      shouldScrollToLatestMessage({
        focusedLetterId: "123",
        hasSentMessage: true,
      }),
    ).toBe(true)
  })

  test("普通に開いたときは最新へ動かす", () => {
    expect(
      shouldScrollToLatestMessage({
        focusedLetterId: null,
        hasSentMessage: false,
      }),
    ).toBe(true)
  })
})
