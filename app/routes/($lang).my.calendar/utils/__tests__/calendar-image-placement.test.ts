import { describe, expect, test } from "bun:test"
import {
  DEFAULT_IMAGE_ADJUST,
  getImagePlacement,
  movePosition,
  resolveImageAdjust,
  shouldCoverImage,
} from "~/routes/($lang).my.calendar/utils/calendar-image-placement"

const FRAME = { x: 100, y: 100, width: 2280, height: 1710 }

describe("絵の入れ方", () => {
  test("AUTO はコマに近い形の絵だけ切り抜く", () => {
    expect(shouldCoverImage("AUTO", 1536, 1152, 2280, 1710)).toBe(true)
    expect(shouldCoverImage("AUTO", 1920, 1080, 2280, 1710)).toBe(true)
    expect(shouldCoverImage("AUTO", 832, 1216, 2280, 1710)).toBe(false)
    // 縦長のコマなら縦長の絵を切り抜く
    expect(shouldCoverImage("AUTO", 832, 1216, 1140, 1710)).toBe(true)
  })

  test("分けたときの AUTO は切り抜く。選んだ入れ方は変えない", () => {
    expect(resolveImageAdjust(DEFAULT_IMAGE_ADJUST, 1).fit).toBe("AUTO")
    expect(resolveImageAdjust(DEFAULT_IMAGE_ADJUST, 3).fit).toBe("COVER")
    expect(
      resolveImageAdjust({ ...DEFAULT_IMAGE_ADJUST, fit: "CONTAIN" }, 3).fit,
    ).toBe("CONTAIN")
  })

  test("4:3 の絵は枠にぴったり", () => {
    expect(
      getImagePlacement(FRAME, 1536, 1152, DEFAULT_IMAGE_ADJUST),
    ).toMatchObject(FRAME)
  })

  test("縦にはみ出す絵は、自動では上寄りを見せる", () => {
    const placement = getImagePlacement(FRAME, 1000, 2000, {
      ...DEFAULT_IMAGE_ADJUST,
      fit: "COVER",
    })
    expect(placement.height).toBe(4560)
    expect(placement.y).toBe(100 - (4560 - 1710) * 0.25)
  })

  test("絵の全体を入れるときは真ん中", () => {
    const placement = getImagePlacement(FRAME, 1000, 2000, {
      ...DEFAULT_IMAGE_ADJUST,
      fit: "CONTAIN",
    })
    expect(placement).toMatchObject({ y: 100, width: 855, height: 1710 })
    expect(placement.x).toBe(100 + (2280 - 855) / 2)
  })

  test("ドラッグした分だけ絵が同じ向きに動く（はみ出し・余白のどちらも）", () => {
    for (const [cell, image] of [
      [1000, 1500],
      [1000, 600],
    ]) {
      const moved = movePosition(0.5, 50, cell, image)
      expect((cell - image) * moved - (cell - image) * 0.5).toBeCloseTo(50)
    }
    expect(movePosition(0.5, 9999, 1000, 1500)).toBe(0)
    expect(movePosition(0.5, 50, 1000, 1000)).toBe(0.5)
  })
})
