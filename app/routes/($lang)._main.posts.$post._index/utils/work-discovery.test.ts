import { describe, expect, test } from "bun:test"
import {
  parseWorkDiscoveryTarget,
  toWorkDiscoveryTarget,
} from "./work-discovery"

const work = {
  id: "844360",
  rating: "G",
  tagNames: ["ピンク髪", "天使"],
  enTagNames: ["pink hair", null],
  localizedTagNames: [null, "Angel"],
  dailyTheme: {
    id: "123",
    title: "天使",
    enTitle: "Angel",
    dateText: "2026-12-05",
    // 表示に使わない項目は送らない
    extra: "x",
  },
  model: "NovelAI",
  user: { id: "41016", name: "作者" },
}

describe("toWorkDiscoveryTarget", () => {
  test("一覧を選ぶのに使う項目だけを取り出す", () => {
    expect(toWorkDiscoveryTarget(work)).toEqual({
      id: "844360",
      rating: "G",
      tagNames: ["ピンク髪", "天使"],
      enTagNames: ["pink hair", null],
      localizedTagNames: [null, "Angel"],
      dailyTheme: {
        id: "123",
        title: "天使",
        enTitle: "Angel",
        dateText: "2026-12-05",
      },
      model: "NovelAI",
      authorUserId: "41016",
    })
  })

  test("年齢区分が分からない値なら null", () => {
    expect(toWorkDiscoveryTarget({ ...work, rating: "X" }).rating).toBeNull()
  })
})

describe("parseWorkDiscoveryTarget", () => {
  test("toWorkDiscoveryTarget の値を JSON で送って戻せる", () => {
    const target = toWorkDiscoveryTarget(work)
    expect(parseWorkDiscoveryTarget(JSON.parse(JSON.stringify(target)))).toEqual(
      target,
    )
  })

  test("お題・モデル・作者がなくても受け付ける", () => {
    const target = toWorkDiscoveryTarget({
      id: "1",
      rating: "R18",
      tagNames: [],
      dailyTheme: null,
      model: null,
      user: null,
    })
    expect(parseWorkDiscoveryTarget(JSON.parse(JSON.stringify(target)))).toEqual(
      target,
    )
  })

  test("形の違うもの・長すぎるものは受け付けない", () => {
    const target = toWorkDiscoveryTarget(work)
    for (const value of [
      null,
      "844360",
      { ...target, id: "abc" },
      { ...target, rating: "ALL" },
      { ...target, tagNames: "天使" },
      { ...target, tagNames: [null] },
      { ...target, tagNames: ["a".repeat(101)] },
      { ...target, tagNames: Array.from({ length: 65 }, () => "a") },
      { ...target, dailyTheme: { id: "1" } },
      { ...target, model: 1 },
    ]) {
      expect(parseWorkDiscoveryTarget(value)).toBeNull()
    }
  })
})
