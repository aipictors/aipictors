import { describe, expect, test } from "bun:test"
import { findSceneFramingIssue } from "~/routes/($lang).generation._index/utils/scene-3d-framing"

/** 縦に並んだ点（頭から足まで） */
const person = (x: number, top: number, bottom: number) =>
  Array.from({ length: 10 }, (_, i) => ({
    x,
    y: top + ((bottom - top) * i) / 9,
  }))

describe("findSceneFramingIssue", () => {
  test("ふつうの大きさなら問題なし", () => {
    expect(findSceneFramingIssue([person(0.5, 0.1, 0.9)])).toBeNull()
    expect(
      findSceneFramingIssue([person(0.3, 0.3, 0.6), person(0.7, 0.2, 0.7)]),
    ).toBeNull()
  })

  test("いちばん大きい人形でも画面の 2 割ほどなら小さすぎる", () => {
    expect(findSceneFramingIssue([person(0.5, 0.45, 0.55)])).toBe("small")
    expect(
      findSceneFramingIssue([person(0.3, 0.4, 0.55), person(0.7, 0.4, 0.58)]),
    ).toBe("small")
  })

  test("点の 3 割より多くが画面の外ならはみ出している", () => {
    expect(findSceneFramingIssue([person(0.5, -0.8, 1.6)])).toBe("outside")
    expect(findSceneFramingIssue([person(1.3, 0.1, 0.9)])).toBe("outside")
    // 足先が少し切れるくらいは問題なし
    expect(findSceneFramingIssue([person(0.5, 0.2, 1.1)])).toBeNull()
  })

  test("人形がいない・全部カメラの後ろなら何も言わない", () => {
    expect(findSceneFramingIssue([])).toBeNull()
    expect(findSceneFramingIssue([[]])).toBeNull()
  })
})
