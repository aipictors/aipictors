import { describe, expect, test } from "bun:test"
import {
  extractBackgroundTags,
  toSceneBackground,
} from "~/routes/($lang).generation._index/utils/scene-3d-background"
import {
  extractCharacterTags,
  findCharacterGender,
  replaceCharacterPrompt,
  toCharacterCountTags,
  toCharacterPrompt,
  toCharacterRegions,
  toSceneBox,
  toSceneCharacter,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"

describe("extractCharacterTags", () => {
  test("画質・人数・ポーズ・背景・アングルのタグを除き、見た目のタグを残す", () => {
    expect(
      extractCharacterTags(
        "masterpiece, best quality, 1girl, solo, hatsune miku, (aqua hair:1.2), twintails, standing, from above, white background, <lora:miku:0.8>",
      ),
    ).toEqual([
      "hatsune miku",
      "(aqua hair:1.2)",
      "twintails",
      "<lora:miku:0.8>",
    ])
  })

  test("BREAK・改行・アンダースコア・重複を扱う", () => {
    expect(
      extractCharacterTags(
        "blue_eyes\nlong hair BREAK long hair, ultra-detailed",
      ),
    ).toEqual(["blue eyes", "long hair"])
  })
})

describe("findCharacterGender", () => {
  test("人数のタグから性別を読む", () => {
    expect(findCharacterGender("1girl, red hair")).toBe("girl")
    expect(findCharacterGender("1boy, (male focus)")).toBe("boy")
    expect(findCharacterGender("1girl, 1boy")).toBeNull()
    expect(findCharacterGender("red hair")).toBeNull()
  })
})

describe("toCharacterCountTags", () => {
  test("性別の分かる人形だけで人数のタグを作る", () => {
    expect(toCharacterCountTags(["girl", "girl"])).toEqual(["2girls"])
    expect(toCharacterCountTags(["girl", "boy"])).toEqual(["1girl", "1boy"])
    expect(toCharacterCountTags(["girl"])).toEqual(["1girl", "solo"])
    expect(toCharacterCountTags(["girl", null])).toEqual([])
  })
})

describe("toCharacterPrompt", () => {
  const miku = toSceneCharacter("1girl, hatsune miku, twintails", null)
  const rin = toSceneCharacter("1girl, kagamine rin, short hair", null)

  test("SD は人数のあと、左の人形から BREAK で区切る", () => {
    expect(
      toCharacterPrompt({ characters: [miku, rin], isBreakSupported: true }),
    ).toBe(
      "2girls, BREAK 1girl, hatsune miku, twintails, BREAK 1girl, kagamine rin, short hair",
    )
  })

  test("キャラの無い人形があっても区切りの数は人形の数（人数は付けない）", () => {
    expect(
      toCharacterPrompt({ characters: [null, rin], isBreakSupported: true }),
    ).toBe("BREAK 1girl, kagamine rin, short hair")
  })

  test("1 体なら区切らない", () => {
    expect(
      toCharacterPrompt({ characters: [miku], isBreakSupported: true }),
    ).toBe("1girl, solo, hatsune miku, twintails")
  })

  test("BREAK を使えないモデルは言葉で左右を伝える", () => {
    expect(
      toCharacterPrompt({ characters: [miku, rin], isBreakSupported: false }),
    ).toBe(
      "2girls, on the left: hatsune miku, twintails, on the right: kagamine rin, short hair",
    )
  })

  test("キャラが無ければ空", () => {
    expect(
      toCharacterPrompt({ characters: [null, null], isBreakSupported: true }),
    ).toBe("")
  })
})

describe("replaceCharacterPrompt", () => {
  test("前に足したものを入れ替え、元の人数のタグを消す", () => {
    const first = replaceCharacterPrompt({
      prompt: "1girl, solo, smile, park",
      previous: null,
      next: "2girls, BREAK a, BREAK b",
    })
    expect(first).toBe("smile, park, 2girls, BREAK a, BREAK b")
    expect(
      replaceCharacterPrompt({
        prompt: first,
        previous: "2girls, BREAK a, BREAK b",
        next: "BREAK c",
      }),
    ).toBe("smile, park, BREAK c")
  })

  test("何も足さず前のものも無いときはそのまま", () => {
    expect(
      replaceCharacterPrompt({ prompt: "a ,b", previous: null, next: "" }),
    ).toBe("a ,b")
  })
})

describe("背景", () => {
  test("プロンプトから背景のタグだけを取り出す", () => {
    expect(
      extractBackgroundTags(
        "masterpiece, 1girl, solo, long hair, hair flower, (cherry blossoms:1.2), school uniform, outdoors, blue_sky, smile, starry sky print, building, no humans, peace sign",
      ),
    ).toEqual(["cherry blossoms", "outdoors", "blue sky", "building"])
  })

  test("背景のタグが無ければ null", () => {
    expect(toSceneBackground("1girl, blue hair, smile", null)).toBeNull()
    expect(toSceneBackground("classroom, window, sunset", "x")).toEqual({
      tags: "classroom, window, sunset",
      imageUrl: "x",
    })
  })

  test("BREAK のときは背景を最初の区切り（人数と同じ所）に入れる", () => {
    expect(
      toCharacterPrompt({
        characters: [
          { tags: "red hair", gender: "girl", imageUrl: null },
          { tags: "silver hair", gender: "boy", imageUrl: null },
        ],
        background: "classroom, sunset",
        isBreakSupported: true,
      }),
    ).toBe(
      "1girl, 1boy, classroom, sunset, BREAK 1girl, red hair, BREAK 1boy, silver hair",
    )
  })

  test("キャラが無くても背景だけ足す", () => {
    expect(
      toCharacterPrompt({
        characters: [null],
        background: "beach, ocean",
        isBreakSupported: true,
      }),
    ).toBe("beach, ocean")
  })

  test("BREAK を使えないモデルでは最後に足す", () => {
    expect(
      toCharacterPrompt({
        characters: [
          { tags: "red hair", gender: "girl", imageUrl: null },
          { tags: "silver hair", gender: "boy", imageUrl: null },
        ],
        background: "classroom",
        isBreakSupported: false,
      }),
    ).toBe(
      "1girl, 1boy, on the left: red hair, on the right: silver hair, classroom",
    )
  })
})

describe("toCharacterRegions", () => {
  const miku = toSceneCharacter("1girl, hatsune miku, twintails", null)
  const rin = toSceneCharacter("1girl, kagamine rin, short hair", null)
  const left = { x0: 0.05, y0: 0.1, x1: 0.45, y1: 0.95 }
  const right = { x0: 0.55, y0: 0.1, x1: 0.95, y1: 0.95 }

  test("人形ごとの範囲と、プロンプトの BREAK の 1 人分と同じ文", () => {
    const regions = toCharacterRegions({
      characters: [miku, rin],
      boxes: [left, right],
      isBreakSupported: true,
    })
    expect(regions).toEqual([
      { ...left, prompt: "1girl, hatsune miku, twintails" },
      { ...right, prompt: "1girl, kagamine rin, short hair" },
    ])
    const prompt = toCharacterPrompt({ characters: [miku, rin], isBreakSupported: true })
    for (const region of regions) expect(prompt).toContain(`BREAK ${region.prompt}`)
  })

  test("キャラが 2 人未満・BREAK を使えないモデルでは送らない", () => {
    expect(toCharacterRegions({ characters: [miku, null], boxes: [left, right], isBreakSupported: true })).toEqual([])
    expect(toCharacterRegions({ characters: [miku, rin], boxes: [left, right], isBreakSupported: false })).toEqual([])
  })
})

describe("toSceneBox", () => {
  test("棒人間を囲んで、横と頭の上に余裕を持たせ、画面の中に収める", () => {
    const box = toSceneBox([
      { x: 0.4, y: 0.2 },
      { x: 0.5, y: 0.9 },
    ])
    expect(box).not.toBeNull()
    expect(box!.x0).toBeLessThan(0.4)
    expect(box!.x1).toBeGreaterThan(0.5)
    expect(box!.y0).toBeLessThan(0.2)
    expect(toSceneBox([{ x: -0.5, y: -0.5 }, { x: 1.5, y: 1.5 }])).toEqual({ x0: 0, y0: 0, x1: 1, y1: 1 })
    expect(toSceneBox([])).toBeNull()
  })
})
