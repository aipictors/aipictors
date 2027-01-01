import { describe, expect, test } from "bun:test"
import { countBodyChars } from "~/utils/count-body-chars"

describe("countBodyChars", () => {
  test("空白と改行は数えない", () => {
    expect(countBodyChars("あ い\nう\n\nえ")).toBe(4)
  })

  test("改ページの印は数えない", () => {
    expect(countBodyChars("あ\n[改ページ]\nい［ 改ページ ］う")).toBe(3)
  })

  test("空行の印（&nbsp;）と画像は数えない", () => {
    const md = "あ\n\n&nbsp;\n\n![図](https://example.com/a.png)\n\nい"
    expect(countBodyChars(md)).toBe(2)
  })

  test("空行が多くても表示の文字数が上限以内なら上限以内", () => {
    const paragraph = `${"あ".repeat(46)}\n\n&nbsp;\n\n`
    const md = paragraph.repeat(1000)
    expect(md.length).toBeGreaterThan(50000)
    expect(countBodyChars(md)).toBe(46000)
  })
})
