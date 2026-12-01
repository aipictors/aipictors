import { describe, expect, test } from "bun:test"
import {
  findStudioGuideOutput,
  toPersonTags,
  toStudioPrompt,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"
import { createPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

describe("人物のキャラ", () => {
  test("キャラのタグを先に、プロンプトを後ろに（重なりは 1 つ）", () => {
    const person = {
      ...createPersonLayer({ name: "a", characterId: "doll" }),
      prompt: "smile, blue eyes",
      character: {
        tags: "hatsune miku, blue eyes",
        gender: "girl" as const,
        imageUrl: null,
      },
    }
    expect(toPersonTags(person)).toBe("hatsune miku, blue eyes, smile")
  })

  test("キャラのタグは人物の範囲に入る", () => {
    const box = { x0: 0, y0: 0, x1: 0.5, y1: 1 }
    const a = {
      ...createPersonLayer({ name: "a", characterId: "doll" }),
      character: {
        tags: "hatsune miku",
        gender: "girl" as const,
        imageUrl: null,
      },
    }
    const b = {
      ...createPersonLayer({ name: "b", gender: "boy" }),
      character: {
        tags: "kagamine len",
        gender: "boy" as const,
        imageUrl: null,
      },
    }
    const result = toStudioPrompt({
      people: [a, b],
      boxes: [box, { ...box, x0: 0.5, x1: 1 }],
      sceneTags: [],
      isBreakSupported: true,
    })
    expect(result.addition).toContain("hatsune miku")
    expect(result.addition).toContain("kagamine len")
    expect(result.regions).toHaveLength(2)
    expect(result.regions[0].prompt).toContain("hatsune miku")
  })
})

describe("findStudioGuideOutput", () => {
  test("ポーズと立体感は骨格＋奥行き", () => {
    expect(
      findStudioGuideOutput({
        output: "pose",
        mode: "pose-depth",
        hasDepthLayer: true,
      }),
    ).toEqual({ main: "pose", withDepth: true })
  })
  test("ポーズだけは奥行きを添えない", () => {
    expect(
      findStudioGuideOutput({
        output: "pose",
        mode: "pose",
        hasDepthLayer: true,
      }),
    ).toEqual({ main: "pose", withDepth: false })
  })
  test("シルエットは奥行きだけ", () => {
    expect(
      findStudioGuideOutput({
        output: "pose",
        mode: "depth",
        hasDepthLayer: true,
      }),
    ).toEqual({ main: "depth", withDepth: false })
  })
  test("物だけなら守り方によらず奥行き", () => {
    expect(
      findStudioGuideOutput({
        output: "depth",
        mode: "pose",
        hasDepthLayer: true,
      }),
    ).toEqual({ main: "depth", withDepth: false })
  })
})
