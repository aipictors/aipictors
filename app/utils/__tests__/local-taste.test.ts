import { describe, expect, test } from "bun:test"
import {
  addTasteView,
  decayTaste,
  rankWorksForTaste,
} from "~/utils/local-taste"

const DAY = 86_400_000
const empty = (now: number) => ({ tags: {}, views: 0, seen: [], decayedAt: now })

describe("local-taste", () => {
  test("見た作品のタグを数え、同じ作品は 2 回数えない", () => {
    const now = 1_800_000_000_000
    let taste = addTasteView(empty(now), "1", ["猫", "水彩"], now)
    taste = addTasteView(taste, "1", ["猫", "水彩"], now)
    taste = addTasteView(taste, "2", ["猫"], now)
    expect(taste.views).toBe(2)
    expect(taste.tags["猫"]).toBeGreaterThan(taste.tags["水彩"] ?? 0)
    expect(taste.seen).toEqual(["2", "1"])
  })

  test("日がたつと点数が減り、小さくなったタグは消える", () => {
    const now = 1_800_000_000_000
    const taste = { tags: { 猫: 1, 犬: 0.06 }, views: 1, seen: [], decayedAt: now }
    const later = decayTaste(taste, now + 14 * DAY)
    expect(later.tags["猫"]).toBeCloseTo(0.95 ** 14)
    expect(later.tags["犬"]).toBeUndefined()
  })

  test("好みのタグが多い順に並べ、見た作品と当たらない作品は外す", () => {
    const now = 1_800_000_000_000
    let taste = addTasteView(empty(now), "9", ["猫", "水彩"], now)
    taste = addTasteView(taste, "8", ["猫"], now)
    const works = [
      { id: "1", tagNames: ["犬"] },
      { id: "2", tagNames: ["猫"] },
      { id: "3", tagNames: ["猫", "水彩"] },
      { id: "9", tagNames: ["猫", "水彩"] },
    ]
    expect(rankWorksForTaste(works, taste, 10).map((w) => w.id)).toEqual([
      "3",
      "2",
    ])
  })
})
