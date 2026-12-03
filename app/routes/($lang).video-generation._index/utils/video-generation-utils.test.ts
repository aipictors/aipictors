import { describe, expect, test } from "bun:test"
import {
  findVideoCost,
  hasActiveVideoTask,
  isSafeVideoUrl,
  toVideoAspect,
  toVideoErrorKind,
  toVideoPostPath,
  toVideoProgressPercent,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

describe("video-generation-utils", () => {
  test("toVideoAspect: 画像の縦横から向きを選ぶ", () => {
    expect(toVideoAspect(1920, 1080)).toBe("LANDSCAPE")
    expect(toVideoAspect(1080, 1920)).toBe("PORTRAIT")
    expect(toVideoAspect(1000, 1000)).toBe("SQUARE")
    expect(toVideoAspect(0, 0)).toBe("LANDSCAPE")
  })

  test("findVideoCost: 該当がなければ null", () => {
    const costs = [{ quality: "NORMAL" as const, durationSec: 5, coins: 100 }]
    expect(findVideoCost(costs, "NORMAL", 5)).toBe(100)
    expect(findVideoCost(costs, "PRO", 5)).toBeNull()
  })

  test("toVideoProgressPercent", () => {
    expect(toVideoProgressPercent(null)).toBeNull()
    expect(toVideoProgressPercent(0.456)).toBe(46)
    expect(toVideoProgressPercent(3)).toBe(100)
    expect(toVideoProgressPercent(Number.NaN)).toBeNull()
  })

  test("hasActiveVideoTask: 待ち・生成中だけ", () => {
    expect(hasActiveVideoTask([{ status: "DONE" }, { status: "WAIT" }])).toBe(
      true,
    )
    expect(hasActiveVideoTask([{ status: "DONE" }, { status: "ERROR" }])).toBe(
      false,
    )
  })

  test("toVideoPostPath: URL をエンコードして投稿画面へ", () => {
    expect(toVideoPostPath("https://a.test/v.mp4?x=1&y=2")).toBe(
      "/new/image?media=video&videoUrl=https%3A%2F%2Fa.test%2Fv.mp4%3Fx%3D1%26y%3D2",
    )
  })

  test("toVideoErrorKind", () => {
    expect(toVideoErrorKind("VIDEO_COIN_SHORTAGE")).toBe("coin")
    expect(toVideoErrorKind("VIDEO_DAILY_LIMIT")).toBe("daily")
    expect(toVideoErrorKind("x")).toBe("unknown")
  })

  test("isSafeVideoUrl: https のみ", () => {
    expect(isSafeVideoUrl("https://a.test/v.mp4")).toBe(true)
    expect(isSafeVideoUrl("http://a.test/v.mp4")).toBe(false)
    expect(isSafeVideoUrl("javascript:alert(1)")).toBe(false)
    expect(isSafeVideoUrl(null)).toBe(false)
  })
})
