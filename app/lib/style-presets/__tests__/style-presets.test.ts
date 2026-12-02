import { describe, expect, test } from "bun:test"
import {
  mergeStyleNegative,
  mergeStylePrompt,
} from "~/lib/style-presets/merge-style-prompt"
import {
  STYLE_CATEGORIES,
  STYLE_PRESETS,
} from "~/lib/style-presets/style-presets"

describe("style presets", () => {
  test("slug は重複せず、系統は定義済み", () => {
    const slugs = STYLE_PRESETS.map((style) => style.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    const categories = new Set(STYLE_CATEGORIES.map((item) => item.id))
    for (const style of STYLE_PRESETS) {
      expect(categories.has(style.category)).toBe(true)
      expect(style.tags.length).toBeGreaterThan(0)
    }
  })

  test("スタイル名に作家名・作品名・会社名を使わない", () => {
    const banned = [
      "ghibli", "ジブリ", "toriyama", "鳥山", "chainsaw", "チェンソー",
      "disney", "ディズニー", "pixar", "ピクサー", "nintendo", "任天堂",
      "naruto", "ナルト", "one piece", "ワンピース", "evangelion", "エヴァ",
      "sailor moon", "セーラームーン", "makoto shinkai", "新海", "ghib",
    ]
    for (const style of STYLE_PRESETS) {
      const text = [style.ja, style.en, style.descJa, style.descEn, style.tags]
        .join(" ")
        .toLowerCase()
      for (const word of banned) expect(text.includes(word)).toBe(false)
    }
  })
})

describe("mergeStylePrompt", () => {
  test("本文は消さずに先頭へ足す", () => {
    expect(mergeStylePrompt("1girl, smile", "watercolor")).toBe(
      "watercolor, 1girl, smile",
    )
  })
  test("空なら続きを書けるようにする", () => {
    expect(mergeStylePrompt("", "watercolor")).toBe("watercolor, ")
  })
  test("同じスタイルを二重に足さない", () => {
    expect(mergeStylePrompt("watercolor, 1girl", "watercolor")).toBe(
      "watercolor, 1girl",
    )
  })
})

describe("mergeStyleNegative", () => {
  test("ない分だけ足す", () => {
    expect(mergeStyleNegative("lowres, nsfw", "nsfw, blurry")).toBe(
      "lowres, nsfw, blurry",
    )
    expect(mergeStyleNegative("", "a, b")).toBe("a, b")
  })
})
