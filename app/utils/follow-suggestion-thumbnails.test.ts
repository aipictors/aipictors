import { describe, expect, test } from "bun:test"
import { pickFollowSuggestionThumbnails } from "~/utils/follow-suggestion-thumbnails"

const g = [{ id: "g1" }, { id: "g2" }, { id: "g3" }]
const r = [{ id: "r1" }, { id: "r2" }, { id: "r3" }]

describe("pickFollowSuggestionThumbnails", () => {
  test("全年齢モードでは全年齢の作品だけ", () => {
    expect(
      pickFollowSuggestionThumbnails({
        works: g,
        sensitiveWorks: r,
        isR18: false,
      }).map((w) => w.id),
    ).toEqual(["g1", "g2", "g3"])
  })

  test("R18 モードでは R18 の作品を出す", () => {
    expect(
      pickFollowSuggestionThumbnails({
        works: g,
        sensitiveWorks: r,
        isR18: true,
      }).map((w) => w.id),
    ).toEqual(["r1", "r2", "r3"])
  })

  test("R18 の作品が足りない人は全年齢の作品で埋める", () => {
    expect(
      pickFollowSuggestionThumbnails({
        works: g,
        sensitiveWorks: [{ id: "r1" }],
        isR18: true,
      }).map((w) => w.id),
    ).toEqual(["r1", "g1", "g2"])
    expect(
      pickFollowSuggestionThumbnails({
        works: g,
        sensitiveWorks: null,
        isR18: true,
      }).map((w) => w.id),
    ).toEqual(["g1", "g2", "g3"])
  })
})
