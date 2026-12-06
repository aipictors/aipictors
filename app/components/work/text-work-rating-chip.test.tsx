import { describe, expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { TextWorkRatingChip } from "~/components/work/text-work-rating-chip"

describe("TextWorkRatingChip", () => {
  test("R-15 と R-18G のときだけ目印を出す", () => {
    expect(renderToStaticMarkup(<TextWorkRatingChip rating="R15" />)).toContain(
      "R-15",
    )
    expect(
      renderToStaticMarkup(<TextWorkRatingChip rating="R18G" />),
    ).toContain("R-18G")
    expect(renderToStaticMarkup(<TextWorkRatingChip rating="G" />)).toBe("")
    expect(renderToStaticMarkup(<TextWorkRatingChip rating="R18" />)).toBe("")
    expect(renderToStaticMarkup(<TextWorkRatingChip rating={null} />)).toBe("")
  })
})
