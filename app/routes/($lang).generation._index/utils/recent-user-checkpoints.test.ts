import { describe, expect, test } from "bun:test"
import {
  pushRecentUserCheckpoint,
  type RecentUserCheckpoint,
} from "~/routes/($lang).generation._index/utils/recent-user-checkpoints"

const model = (id: string): RecentUserCheckpoint => ({
  id,
  name: `model ${id}`,
  baseModel: "SDXL",
  thumbnailUrl: null,
})

describe("pushRecentUserCheckpoint", () => {
  test("先頭に入れる", () => {
    expect(
      pushRecentUserCheckpoint([model("1")], model("2")).map((m) => m.id),
    ).toEqual(["2", "1"])
  })

  test("同じモデルは先頭に移して重複させない", () => {
    expect(
      pushRecentUserCheckpoint(
        [model("1"), model("2"), model("3")],
        model("2"),
      ).map((m) => m.id),
    ).toEqual(["2", "1", "3"])
  })

  test("上限を超えた古いものは捨てる", () => {
    expect(
      pushRecentUserCheckpoint([model("1"), model("2")], model("3"), 2).map(
        (m) => m.id,
      ),
    ).toEqual(["3", "1"])
  })

  test("保存データが壊れていても空として扱う", () => {
    expect(
      pushRecentUserCheckpoint(
        "x" as unknown as RecentUserCheckpoint[],
        model("1"),
      ).map((m) => m.id),
    ).toEqual(["1"])
  })
})
