import { describe, expect, test } from "bun:test"
import { toRomajiFromKana } from "~/utils/kana-romaji"
import { toUserNameReading } from "~/utils/user-name-reading"

describe("toRomajiFromKana", () => {
  test("ひらがな・カタカナをヘボン式にする", () => {
    expect(toRomajiFromKana("さくら")).toBe("Sakura")
    expect(toRomajiFromKana("ユキ")).toBe("Yuki")
    expect(toRomajiFromKana("しゃちょう")).toBe("Shachou")
    expect(toRomajiFromKana("きょうこ")).toBe("Kyouko")
    expect(toRomajiFromKana("ちゃん")).toBe("Chan")
    expect(toRomajiFromKana("じゅん")).toBe("Jun")
  })

  test("っ・ん・長音", () => {
    expect(toRomajiFromKana("まっちゃ")).toBe("Matcha")
    expect(toRomajiFromKana("いっぽん")).toBe("Ippon")
    expect(toRomajiFromKana("けんいち")).toBe("Ken'ichi")
    expect(toRomajiFromKana("ラーメン")).toBe("Rāmen")
    expect(toRomajiFromKana("ファイト")).toBe("Faito")
  })

  test("単語ごとに大文字で始め、英数字はそのまま", () => {
    expect(toRomajiFromKana("たろう ハナコ")).toBe("Tarou Hanako")
    expect(toRomajiFromKana("みく123")).toBe("Miku123")
  })

  test("漢字を含む名前・かなが無い名前は読まない", () => {
    expect(toRomajiFromKana("田中ゆき")).toBe(null)
    expect(toRomajiFromKana("Alice")).toBe(null)
    expect(toRomajiFromKana("")).toBe(null)
  })
})

describe("toUserNameReading", () => {
  test("日本語の画面では出さない", () => {
    expect(
      toUserNameReading({ name: "ゆき", enName: "Yuki", locale: "ja" }),
    ).toBe(null)
  })

  test("英語表記を優先し、なければかなのローマ字", () => {
    expect(
      toUserNameReading({ name: "雪", enName: " Yuki ", locale: "en" }),
    ).toBe("Yuki")
    expect(toUserNameReading({ name: "ゆき", locale: "en" })).toBe("Yuki")
    expect(toUserNameReading({ name: "雪", locale: "en" })).toBe(null)
  })

  test("名前と同じなら出さない", () => {
    expect(
      toUserNameReading({ name: "Yuki", enName: "yuki", locale: "en" }),
    ).toBe(null)
  })
})
