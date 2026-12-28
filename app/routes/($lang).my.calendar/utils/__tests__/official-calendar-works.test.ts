import { expect, test } from "bun:test"
import { existsSync } from "node:fs"
import { toWorkPageUrl } from "~/routes/($lang).my.calendar/utils/draw-qr-code"
import { OFFICIAL_CALENDAR_WORKS } from "~/routes/($lang).my.calendar/utils/official-calendar-works"

test("公式の絵は 12 か月分そろっていて、QR はぴくたーちゃんのページになる", () => {
  expect(OFFICIAL_CALENDAR_WORKS).toHaveLength(12)
  for (const work of OFFICIAL_CALENDAR_WORKS) {
    for (const url of [work.imageURL, work.largeThumbnailImageURL]) {
      expect(existsSync(`public${url.split("?")[0]}`)).toBe(true)
    }
    expect(toWorkPageUrl(work.id)).toBe("https://www.aipictors.com/pictor-chan")
  }
  expect(toWorkPageUrl("12")).toBe("https://www.aipictors.com/posts/12")
})
