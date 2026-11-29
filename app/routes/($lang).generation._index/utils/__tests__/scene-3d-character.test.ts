import { describe, expect, test } from "bun:test"
import {
  extractCharacterTags,
  findCharacterGender,
  replaceCharacterPrompt,
  toCharacterCountTags,
  toCharacterPrompt,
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
