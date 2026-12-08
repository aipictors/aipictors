import { describe, expect, test } from "bun:test"
import {
  findAutoTagLayers,
  findStudioGuideOutput,
  findStudioSharpSizeType,
  toPersonTags,
  toStudioPrompt,
  toStudioUserPrompt,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"
import {
  createEmptyScene,
  createObjectLayer,
  createPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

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

describe("findStudioSharpSizeType", () => {
  test("SDXL の決まった大きさは、縦横比そのまま 160 万ピクセル以内で大きくする", () => {
    for (const sizeType of ["SD3_832_1216", "SD3_1216_832", "SD3_1024_1024"]) {
      const result = findStudioSharpSizeType({ sizeType, modelType: "SDXL" })
      expect(result).not.toBeNull()
      const [, w, h] = (result as string).split("_").map(Number)
      expect(w * h).toBeLessThanOrEqual(1_600_000)
      const base = sizeType.split("_").map(Number)
      expect(w * h).toBeGreaterThan(base[1] * base[2])
      expect(Math.abs(w / h - base[1] / base[2])).toBeLessThan(0.01)
    }
    expect(
      findStudioSharpSizeType({ sizeType: "SD3_832_1216", modelType: "SDXL" }),
    ).toBe("CUSTOM_1040_1520")
  })
  test("SD1.5・幅高さ指定済み・DiT は変えない", () => {
    expect(
      findStudioSharpSizeType({ sizeType: "SD1_512_768", modelType: "SD1" }),
    ).toBeNull()
    expect(
      findStudioSharpSizeType({
        sizeType: "CUSTOM_1100_1400",
        modelType: "SDXL",
      }),
    ).toBeNull()
    expect(
      findStudioSharpSizeType({ sizeType: "SD3_1024_1024", modelType: "FLUX" }),
    ).toBeNull()
  })
})

describe("プロンプト欄（自分で書いた部分と自動の言葉）", () => {
  test("自動で足した人物・物・照明・アングルを外して、書いた部分だけを出す", () => {
    expect(
      toStudioUserPrompt({
        prompt:
          "masterpiece, sunset city, from above, backlighting, 1girl, refrigerator",
        addedPrompt: "1girl, refrigerator",
        addedLighting: ["backlighting"],
        addedAngle: ["from above"],
      }),
    ).toBe("masterpiece, sunset city")
  })

  test("何も足していなければ、入力中の区切りやアングルの言葉もそのまま", () => {
    expect(
      toStudioUserPrompt({
        prompt: "masterpiece, from above, ",
        addedPrompt: null,
        addedLighting: [],
      }),
    ).toBe("masterpiece, from above, ")
  })

  test("言葉のある物だけを並べ、生成に使わない物は出さない", () => {
    const fridge = {
      ...createObjectLayer({ name: "冷蔵庫", objectId: "fridge" }),
      prompt: "refrigerator",
    }
    const hidden = {
      ...createObjectLayer({ name: "木", objectId: "tree" }),
      prompt: "tree",
      isUsedForGeneration: false,
    }
    const empty = createObjectLayer({ name: "箱", objectId: "box" })
    const scene = {
      ...createEmptyScene(),
      layers: [fridge, hidden, empty],
    }
    expect(findAutoTagLayers(scene)).toEqual([
      { id: fridge.id, kind: "object", name: "冷蔵庫", tags: "refrigerator" },
    ])
  })
})
