import { describe, expect, test } from "bun:test"
import {
  hasMinorRelatedText,
  hasNonIndexableSensitiveTag,
  isIndexableSensitiveTag,
  isIndexableSensitiveWork,
  isListableSearchTag,
  isFeaturableSensitiveText,
  isMinorLeaningTag,
  isMinorRelatedTag,
  isR18gRelatedTag,
  isRealPersonRelatedTag,
  isSuggestableSensitiveTag,
} from "~/utils/sensitive-tag-filter"

describe("isMinorRelatedTag", () => {
  test.each([
    "ロリ",
    "ろり",
    "ＪＫ",
    "jk",
    "女児",
    "おねショタ",
    "ランドセル",
    "小学生",
    "10歳",
    "17才",
    "Loli",
    "クラスメイト",
    "cutie_jr_nude",
    "teen_girl",
    "義妹",
  ])("%s は対象", (tag) => {
    expect(isMinorRelatedTag(tag)).toBe(true)
  })

  test.each(["カロリー", "ファンタジー", "18歳", "20歳", "メイド", "猫"])(
    "%s は対象外",
    (tag) => {
      expect(isMinorRelatedTag(tag)).toBe(false)
    },
  )
})

describe("isRealPersonRelatedTag", () => {
  test("実在の人物を示す語を判定する", () => {
    expect(isRealPersonRelatedTag("KPOP")).toBe(true)
    expect(isRealPersonRelatedTag("女優")).toBe(true)
    expect(isRealPersonRelatedTag("ファンタジー")).toBe(false)
  })
})

describe("isR18gRelatedTag", () => {
  test("R18G に寄った語を判定する", () => {
    expect(isR18gRelatedTag("R18G")).toBe(true)
    expect(isR18gRelatedTag("リョナ")).toBe(true)
    expect(isR18gRelatedTag("グロ")).toBe(true)
    expect(isR18gRelatedTag("エログロ")).toBe(true)
    expect(isR18gRelatedTag("メイド")).toBe(false)
    expect(isR18gRelatedTag("グローブ")).toBe(false)
  })
})

describe("タグの出し分け", () => {
  test("一般的なタグは検索にもおすすめにも出す", () => {
    expect(isIndexableSensitiveTag("ファンタジー")).toBe(true)
    expect(isSuggestableSensitiveTag("ファンタジー")).toBe(true)
  })

  test("未成年を連想させるタグはどちらにも出さない", () => {
    expect(isIndexableSensitiveTag("幼女")).toBe(false)
    expect(isSuggestableSensitiveTag("幼女")).toBe(false)
  })

  test("同意のない行為を示すタグはおすすめに出さない", () => {
    expect(isSuggestableSensitiveTag("強姦")).toBe(false)
    expect(isSuggestableSensitiveTag("rape")).toBe(false)
    expect(isSuggestableSensitiveTag("grape")).toBe(true)
  })

  test("作品のタグに 1 つでも該当があれば載せない", () => {
    expect(hasNonIndexableSensitiveTag(["メイド", "幼女"])).toBe(true)
    expect(hasNonIndexableSensitiveTag(["メイド", "猫"])).toBe(false)
    expect(hasNonIndexableSensitiveTag([])).toBe(false)
  })
})

describe("hasMinorRelatedText", () => {
  test.each([
    "放課後のJK",
    "ＪＣと先生",
    "ロリ巨乳",
    "14歳の夏",
    "my kid sister",
    "魔法少女",
    "スクール水着",
  ])("%s は対象", (text) => {
    expect(hasMinorRelatedText(text)).toBe(true)
  })

  test.each(["熟女の休日", "OL のお姉さん", "jkl", "カロリー計算", "20歳"])(
    "%s は対象外",
    (text) => {
      expect(hasMinorRelatedText(text)).toBe(false)
    },
  )
})

describe("isIndexableSensitiveWork", () => {
  test("R18G・載せられないタグ・タイトルの語で判定する", () => {
    expect(
      isIndexableSensitiveWork({
        rating: "R18",
        title: "熟女",
        tagNames: ["熟女"],
      }),
    ).toBe(true)
    expect(
      isIndexableSensitiveWork({ rating: "R18G", title: "熟女", tagNames: [] }),
    ).toBe(false)
    expect(
      isIndexableSensitiveWork({
        rating: "R18",
        title: "熟女",
        tagNames: ["ロリ"],
      }),
    ).toBe(false)
    expect(
      isIndexableSensitiveWork({ rating: "R18", title: "JK", tagNames: [] }),
    ).toBe(false)
  })
})

describe("検索のタグ一覧タブ", () => {
  test("全年齢は全部出す", () => {
    expect(isListableSearchTag("レイプ", false)).toBe(true)
    expect(isListableSearchTag("ショタ", false)).toBe(true)
  })
  test("R18 は未成年を連想させるタグだけ出さない", () => {
    expect(isListableSearchTag("レイプ", true)).toBe(true)
    expect(isListableSearchTag("睡眠姦", true)).toBe(true)
    expect(isListableSearchTag("ショタ", true)).toBe(false)
    expect(isListableSearchTag("ロリ", true)).toBe(false)
  })
})

describe("isMinorLeaningTag", () => {
  test("少年・少女・子供・幼女を含む", () => {
    for (const tag of ["少年", "少女", "子供", "幼女", "ショタ", "ロリ"]) {
      expect(isMinorLeaningTag(tag)).toBe(true)
    }
    expect(isMinorLeaningTag("風景")).toBe(false)
  })
})

describe("isFeaturableSensitiveText", () => {
  test("未成年を連想させる題名はおすすめの棚に出さない", () => {
    for (const title of ["ＪＳちゃん", "少年1", "ロリっ子集", "貧乳まとめ"]) {
      expect(isFeaturableSensitiveText(title)).toBe(false)
    }
    for (const title of [
      "エッチイラスト集",
      "メイドさんの日常",
      "カロリー計算",
    ]) {
      expect(isFeaturableSensitiveText(title)).toBe(true)
    }
  })
})
