import { describe, expect, test } from "bun:test"
import {
  addSavedPostTags,
  MAX_SAVED_POST_TAGS,
  normalizeSavedPostTags,
  removeSavedPostTag,
} from "~/routes/($lang)._main.new.image/utils/saved-post-tags"

describe("normalizeSavedPostTags", () => {
  test("壊れた値は空にする", () => {
    expect(normalizeSavedPostTags(null)).toEqual([])
    expect(normalizeSavedPostTags("マイキャラ")).toEqual([])
    expect(normalizeSavedPostTags({ 0: "マイキャラ" })).toEqual([])
  })

  test("空の文字・重なり・文字列でないものを捨て、前後の空白を取る", () => {
    expect(
      normalizeSavedPostTags([" マイキャラ ", "", "マイキャラ", 1, "制服"]),
    ).toEqual(["マイキャラ", "制服"])
  })

  test("上限を超えた分は捨てる", () => {
    const many = Array.from({ length: 60 }, (_, i) => `タグ${i}`)
    expect(normalizeSavedPostTags(many)).toHaveLength(MAX_SAVED_POST_TAGS)
  })
})

describe("addSavedPostTags", () => {
  test("後ろに足し、すでにあるタグは並びを変えない", () => {
    expect(addSavedPostTags(["アリス", "制服"], ["ボブ", "アリス"])).toEqual([
      "アリス",
      "制服",
      "ボブ",
    ])
  })
})

describe("removeSavedPostTag", () => {
  test("指定したタグだけ外す", () => {
    expect(removeSavedPostTag(["アリス", "制服", "ボブ"], "制服")).toEqual([
      "アリス",
      "ボブ",
    ])
  })
})
