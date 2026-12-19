import { describe, expect, test } from "bun:test"
import {
  localizeReleaseCard,
  toFallbackReleaseTitle,
} from "~/utils/release-translation"

describe("toFallbackReleaseTitle", () => {
  test("日本語以外は「日本語 / English」の英語の部分", () => {
    expect(
      toFallbackReleaseTitle(
        "【新機能】動画生成 / New: Video generation",
        "en",
      ),
    ).toBe("New: Video generation")
    expect(
      toFallbackReleaseTitle(
        "【新機能】動画生成 / New: Video generation",
        "ko",
      ),
    ).toBe("New: Video generation")
  })

  test("日本語のページ・英語の部分がないときはそのまま", () => {
    expect(
      toFallbackReleaseTitle(
        "【新機能】動画生成 / New: Video generation",
        "ja",
      ),
    ).toBe("【新機能】動画生成 / New: Video generation")
    expect(toFallbackReleaseTitle("誹謗中傷はやめましょう", "en")).toBe(
      "誹謗中傷はやめましょう",
    )
    expect(toFallbackReleaseTitle("A / 日本語", "en")).toBe("A / 日本語")
  })
})

describe("localizeReleaseCard", () => {
  const card = {
    id: "x",
    title: "日本語 / English",
    excerpt: "本文",
    coverUrl: "a.jpg",
  }

  test("表にあればその言語のタイトル・冒頭・表紙", () => {
    expect(
      localizeReleaseCard(card, "de", {
        x: { title: "Deutsch", excerpt: "Text", coverUrl: "b.jpg" },
      }),
    ).toEqual({ id: "x", title: "Deutsch", excerpt: "Text", coverUrl: "b.jpg" })
  })

  test("表になければタイトルだけ英語の部分", () => {
    expect(localizeReleaseCard(card, "de", {})).toEqual({
      ...card,
      title: "English",
    })
  })
})
