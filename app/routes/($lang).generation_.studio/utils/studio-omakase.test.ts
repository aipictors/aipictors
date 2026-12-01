import { describe, expect, test } from "bun:test"
import {
  hasWordChip,
  studioExpressionChips,
  studioLookChips,
  toggleWordChip,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"
import { createOmakaseScene } from "~/routes/($lang).generation_.studio/utils/studio-omakase"
import { studioPosePresets } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"

const seeded = (seed: number) => {
  let value = seed
  return () => {
    value = (value * 1103515245 + 12345) % 2147483648
    return value / 2147483648
  }
}

describe("おまかせ", () => {
  test("人物を 1〜2 人置き、見た目と表情の言葉を入れる", () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const result = createOmakaseScene({
        random: seeded(seed),
        translate: (descriptor) => descriptor.message ?? "",
      })
      const people = result.scene.layers.filter(
        (layer) => layer.kind === "person",
      )
      expect(people.length).toBeGreaterThanOrEqual(1)
      expect(people.length).toBeLessThanOrEqual(2)
      for (const person of people) {
        expect(person.prompt.length).toBeGreaterThan(0)
        expect(
          studioExpressionChips.some((chip) => hasWordChip(person.prompt, chip)),
        ).toBe(true)
      }
      expect(result.prompt).toContain("best quality")
    }
  })
})

describe("キャラ・表情のチップ", () => {
  test("表情は 1 つだけ入る", () => {
    const smile = studioExpressionChips[0]
    const angry = studioExpressionChips.find((chip) => chip.id === "angry")
    if (angry === undefined) throw new Error("angry")
    const withSmile = toggleWordChip("silver hair", smile, studioExpressionChips)
    expect(withSmile).toBe("silver hair, smile")
    const withAngry = toggleWordChip(withSmile, angry, studioExpressionChips)
    expect(hasWordChip(withAngry, smile)).toBe(false)
    expect(hasWordChip(withAngry, angry)).toBe(true)
    expect(toggleWordChip(withAngry, angry, studioExpressionChips)).toBe(
      "silver hair",
    )
  })

  test("見た目は重ねられる。日本語の読点でも区切る", () => {
    const uniform = studioLookChips.find((chip) => chip.id === "uniform")
    if (uniform === undefined) throw new Error("uniform")
    expect(toggleWordChip("銀髪、笑顔", uniform, studioLookChips)).toBe(
      "銀髪, 笑顔, school uniform",
    )
  })
})

describe("ポーズのプリセット", () => {
  test("15 個以上あり、ID が重ならない", () => {
    expect(studioPosePresets.length).toBeGreaterThanOrEqual(15)
    expect(new Set(studioPosePresets.map((item) => item.id)).size).toBe(
      studioPosePresets.length,
    )
  })
})
