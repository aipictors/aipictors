import { describe, expect, test } from "bun:test"
import { createContentText } from "~/hooks/use-content-text"

describe("英語の画面", () => {
  test("タイトルは英語の訳を出す", () => {
    expect(createContentText(true).workTitle("桜", "Cherry blossoms")).toBe(
      "Cherry blossoms",
    )
  })
  test("訳がない・訳に日本語が残るときは Untitled", () => {
    const t = createContentText(true)
    expect(t.workTitle("今日のぱんつ", "")).toBe("Untitled")
    expect(t.workTitle("そんな装備で", "そんな装備で")).toBe("Untitled")
    expect(t.workTitle("Sakura", "")).toBe("Sakura")
  })
  test("説明は空にする", () => {
    const t = createContentText(true)
    expect(t.text("説明です", null)).toBe("")
    expect(t.text("説明です", "Description")).toBe("Description")
  })
  test("訳がないタグは出さない", () => {
    const t = createContentText(true)
    expect(t.tag("オリジナル", null)).toBeNull()
    expect(t.tag("オリジナル", "Original")).toBe("Original")
    expect(t.tag("AIart", null)).toBe("AIart")
  })
})

describe("日本語の画面", () => {
  test("元の文のまま", () => {
    const t = createContentText(false)
    expect(t.workTitle("桜", "Cherry blossoms")).toBe("桜")
    expect(t.text("説明です", "Description")).toBe("説明です")
    expect(t.tag("オリジナル", "Original")).toBe("オリジナル")
  })
})

describe("投稿者の文の訳（API の titleTranslations など）", () => {
  const work = {
    titleTranslations: [
      { locale: "en", text: "Sunset city" },
      { locale: "ko", text: "노을 지는 거리" },
    ],
    sourceLocale: "ja",
  }

  test("その言語の訳 → 英語の訳 → 今までの英語の欄", () => {
    expect(createContentText("ko").workTitle("夕焼けの街", "", work)).toBe(
      "노을 지는 거리",
    )
    expect(createContentText("zh-Hant").workTitle("夕焼けの街", "", work)).toBe(
      "Sunset city",
    )
    expect(
      createContentText("zh-Hant").workTitle("夕焼けの街", "Sunset", {}),
    ).toBe("Sunset")
    expect(createContentText("ko").workTitle("夕焼けの街", "", {})).toBe(
      "Untitled",
    )
    expect(createContentText("ja").workTitle("夕焼けの街", "", work)).toBe(
      "夕焼けの街",
    )
  })

  test("英語で書いたタイトルは、日本語の画面でも訳さず原文（キャプションは訳があれば訳）", () => {
    const en = {
      titleTranslations: [{ locale: "ja", text: "夕焼けの街" }],
      sourceLocale: "en",
    }
    expect(createContentText("ja").workTitle("Sunset city", "", en)).toBe(
      "Sunset city",
    )
    expect(
      createContentText("ja").text("Sunset city", "", {
        translations: [{ locale: "ja", text: "夕焼けの街" }],
        sourceLocale: "en",
      }),
    ).toBe("夕焼けの街")
    // ラテン文字以外の言語（韓国語など）のタイトルは今までどおり日本語の訳
    expect(
      createContentText("ja").workTitle("노을 지는 거리", "", {
        titleTranslations: [{ locale: "ja", text: "夕焼けの街" }],
        sourceLocale: "ko",
      }),
    ).toBe("夕焼けの街")
    // 英語の画面などでは今までどおり
    expect(
      createContentText("ko").workTitle("Sunset city", "", {
        titleTranslations: [{ locale: "ko", text: "노을 지는 거리" }],
        sourceLocale: "en",
      }),
    ).toBe("노을 지는 거리")
    expect(
      createContentText("ja").workTitle("Sunset city", "", {
        sourceLocale: "en",
      }),
    ).toBe("Sunset city")
    expect(
      createContentText("ko").workTitle("Sunset city", "", {
        sourceLocale: "en",
      }),
    ).toBe("Sunset city")
  })

  test("原文が画面の言語ならそのまま（漢字だけの繁体字でも出す）", () => {
    expect(
      createContentText("zh-Hant").workTitle("夕陽城市", "", {
        sourceLocale: "zh-Hant",
      }),
    ).toBe("夕陽城市")
  })

  test("説明とタグ", () => {
    const t = createContentText("ko")
    expect(
      t.text("きれいな空", null, {
        translations: [{ locale: "ko", text: "아름다운 하늘" }],
        sourceLocale: "ja",
      }),
    ).toBe("아름다운 하늘")
    expect(
      t.text("きれいな空", null, { translations: [], sourceLocale: "ja" }),
    ).toBe("")
    expect(t.tag("猫", "Cat", [{ locale: "ko", text: "고양이" }])).toBe(
      "고양이",
    )
    expect(t.tag("猫", "Cat")).toBe("Cat")
  })
})
