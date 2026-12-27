import { expect, test } from "bun:test"
import { withH3Model } from "~/routes/($lang).video-generation._index/components/video-settings"

test("既定の Singularity は印を付けず、公式・DaSiWa は印を付ける", () => {
  expect(withH3Model("h3", "singularity")).toBe("h3")
  expect(withH3Model("h3", "official")).toBe("h3:official")
  expect(withH3Model("h3", "dasiwa")).toBe("h3:dasiwa")
})

test("Studio 以外（従来モデル）には印を付けない", () => {
  expect(withH3Model("grok", "dasiwa")).toBe("grok")
  expect(withH3Model("grok", "official")).toBe("grok")
})
