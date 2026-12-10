import { describe, expect, test } from "bun:test"
import { pushRecentKeyword } from "~/routes/($lang).generation._index/hooks/use-recent-prompt-keywords"
import {
  NEGATIVE_KEYWORD_CATEGORIES,
  NEGATIVE_KEYWORD_PRESETS,
  PROMPT_KEYWORD_CATEGORIES,
  PROMPT_KEYWORD_PRESETS,
  type PromptKeywordCategory,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"
import {
  addPromptTags,
  hasPromptTags,
  matchesPromptKeyword,
  normalizePromptPart,
  promptPartSet,
  removePromptTags,
  splitKeywordTags,
  togglePromptTags,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-text"

const allTags = (categories: readonly PromptKeywordCategory[]) =>
  categories.flatMap((category) => category.keywords.map((k) => k[0]))

describe("キーワード集", () => {
  test("プロンプトは 400 語前後で、各カテゴリ 15〜55 語", () => {
    const total = allTags(PROMPT_KEYWORD_CATEGORIES).length
    expect(total).toBeGreaterThanOrEqual(380)
    expect(total).toBeLessThanOrEqual(520)
    for (const category of PROMPT_KEYWORD_CATEGORIES) {
      expect(category.keywords.length).toBeGreaterThanOrEqual(15)
      expect(category.keywords.length).toBeLessThanOrEqual(55)
    }
  })

  test("ネガティブも 5 語以上のカテゴリでまとまっている", () => {
    for (const category of NEGATIVE_KEYWORD_CATEGORIES) {
      expect(category.keywords.length).toBeGreaterThanOrEqual(5)
    }
  })

  test.each([
    ["prompt", PROMPT_KEYWORD_CATEGORIES],
    ["negative", NEGATIVE_KEYWORD_CATEGORIES],
  ] as const)(
    "%s: タグ・日本語名・カテゴリ ID が重ならない",
    (_, categories) => {
      const tags = allTags(categories).map(normalizePromptPart)
      expect(tags.filter((tag, i) => tags.indexOf(tag) !== i)).toEqual([])
      const labels = categories.flatMap((c) => c.keywords.map((k) => k[1]))
      expect(labels.filter((label, i) => labels.indexOf(label) !== i)).toEqual(
        [],
      )
      const ids = categories.map((c) => c.id)
      expect(new Set(ids).size).toBe(ids.length)
    },
  )

  test("タグは小文字の英語で、前後に空白や重みの書き方がない", () => {
    for (const tag of [
      ...allTags(PROMPT_KEYWORD_CATEGORIES),
      ...allTags(NEGATIVE_KEYWORD_CATEGORIES),
    ]) {
      expect(tag).toMatch(/^[a-z0-9][a-z0-9 _\-.,()']*$/)
      expect(tag).toBe(tag.trim())
      expect(tag).not.toMatch(/\s{2}|:\d/)
    }
  })

  test("学習タグとずれた古い綴りを使わない", () => {
    const tags = new Set([
      ...allTags(PROMPT_KEYWORD_CATEGORIES),
      ...allTags(NEGATIVE_KEYWORD_CATEGORIES),
    ])
    for (const wrong of [
      "longhair",
      "shorthair",
      "twintail",
      "bobcut",
      "tshirt",
      "blond hair",
      "gray hair",
    ]) {
      expect(tags.has(wrong)).toBe(false)
    }
    for (const right of [
      "long hair",
      "twintails",
      "bob cut",
      "t-shirt",
      "blonde hair",
      "grey hair",
    ]) {
      expect(tags.has(right)).toBe(true)
    }
  })

  test.each([
    ["prompt", PROMPT_KEYWORD_PRESETS, PROMPT_KEYWORD_CATEGORIES],
    ["negative", NEGATIVE_KEYWORD_PRESETS, NEGATIVE_KEYWORD_CATEGORIES],
  ] as const)(
    "%s: おすすめセットのタグはキーワード集にある",
    (_, presets, categories) => {
      const tags = new Set(allTags(categories).map(normalizePromptPart))
      for (const preset of presets) {
        expect(preset.tags.length).toBeGreaterThanOrEqual(2)
        for (const tag of preset.tags) {
          expect(tags.has(normalizePromptPart(tag))).toBe(true)
        }
      }
    },
  )
})

describe("検索", () => {
  const find = (query: string) =>
    PROMPT_KEYWORD_CATEGORIES.flatMap((c) => c.keywords)
      .filter((k) => matchesPromptKeyword(k, query))
      .map((k) => k[0])

  test("日本語の名前・ひらがな・別名で探せる", () => {
    expect(find("ツインテール")).toContain("twintails")
    expect(find("ついんてーる")).toContain("twintails")
    expect(find("ツインテ")).toContain("twintails")
    expect(find("セーラー服")).toEqual(["serafuku"])
    expect(find("さくら")).toContain("cherry blossoms")
  })

  test("英語は空白・大文字・アンダースコアの違いを気にしない", () => {
    expect(find("Twin Tails")).toContain("twintails")
    expect(find("long_hair")).toContain("long hair")
    expect(find("sunset")).toContain("sunset")
  })

  test("空白区切りはすべてを含むものに絞る", () => {
    expect(find("髪 金")).toEqual(["blonde hair"])
  })

  test("当てはまらなければ空", () => {
    expect(find("zzzzzz")).toEqual([])
  })
})

describe("プロンプトへの足し引き", () => {
  test("強調・大文字・アンダースコアの違いがあっても入っているとみなす", () => {
    const parts = promptPartSet(
      "Long_Hair, (smile:1.2), [blush], spring \\(season\\)",
    )
    expect(hasPromptTags(parts, ["long hair"])).toBe(true)
    expect(hasPromptTags(parts, ["smile"])).toBe(true)
    expect(hasPromptTags(parts, ["blush"])).toBe(true)
    expect(hasPromptTags(parts, ["spring (season)"])).toBe(true)
    expect(hasPromptTags(parts, ["hair"])).toBe(false)
  })

  test("部分一致では選択済みにしない（hot spring と spring は別）", () => {
    const parts = promptPartSet("onsen, hot spring")
    expect(hasPromptTags(parts, ["spring (season)"])).toBe(false)
  })

  test("足すときはないものだけを後ろに足す", () => {
    expect(addPromptTags("", ["1girl", "smile"])).toBe("1girl, smile")
    expect(addPromptTags("1girl, ", ["1girl", "smile"])).toBe("1girl, smile")
    expect(addPromptTags("1girl,smile", ["smile"])).toBe("1girl,smile")
  })

  test("外すときはそのタグだけを外し、ほかの書き方は残す", () => {
    expect(removePromptTags("1girl, (smile:1.1), <lora:x:1>", ["smile"])).toBe(
      "1girl, <lora:x:1>",
    )
    expect(removePromptTags("smile, 1girl", ["smile"])).toBe("1girl")
    expect(removePromptTags("1girl\nsmile, solo", ["smile"])).toBe(
      "1girl, solo",
    )
  })

  test("切り替え: 全部入っていれば外し、一部なら足りないものを足す", () => {
    const tags = splitKeywordTags("1girl, 1boy")
    expect(togglePromptTags("1girl", tags)).toBe("1girl, 1boy")
    expect(togglePromptTags("1girl, 1boy, smile", tags)).toBe("smile")
    expect(togglePromptTags("smile", ["smile"])).toBe("")
  })
})

describe("最近使ったキーワード", () => {
  test("新しいものを前に出し、同じものは重ねず、上限で切る", () => {
    expect(pushRecentKeyword(["a", "b"], "b")).toEqual(["b", "a"])
    expect(pushRecentKeyword(["a", "b", "c"], "d", 3)).toEqual(["d", "a", "b"])
  })
})
