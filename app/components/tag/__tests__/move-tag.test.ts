import { describe, expect, test } from "bun:test"
import { moveTag } from "~/components/tag/move-tag"

describe("moveTag", () => {
  const tags = ["ロングヘアー", "ハーフアップ", "笑顔", "制服"]

  test("後ろのタグを前へ動かす", () => {
    expect(moveTag(tags, 3, 1)).toEqual([
      "ロングヘアー",
      "制服",
      "ハーフアップ",
      "笑顔",
    ])
  })

  test("前のタグを後ろへ動かす", () => {
    expect(moveTag(tags, 0, 2)).toEqual([
      "ハーフアップ",
      "笑顔",
      "ロングヘアー",
      "制服",
    ])
  })

  test("元の並びは変えない", () => {
    moveTag(tags, 0, 3)
    expect(tags).toEqual(["ロングヘアー", "ハーフアップ", "笑顔", "制服"])
  })

  test("同じ位置・範囲の外はそのまま", () => {
    expect(moveTag(tags, 1, 1)).toBe(tags)
    expect(moveTag(tags, -1, 2)).toBe(tags)
    expect(moveTag(tags, 1, 4)).toBe(tags)
  })
})
