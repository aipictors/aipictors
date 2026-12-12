import { describe, expect, test } from "bun:test"
import { isAutoSilent } from "~/routes/($lang)._main.new.image/utils/auto-silent-notice"

describe("isAutoSilent", () => {
  test("公開で投稿して新着非公開になったときだけ知らせる", () => {
    expect(isAutoSilent("PUBLIC", "SILENT")).toBe(true)
    expect(isAutoSilent("PUBLIC", "PUBLIC")).toBe(false)
    expect(isAutoSilent("SILENT", "SILENT")).toBe(false)
    expect(isAutoSilent("PRIVATE", "PRIVATE")).toBe(false)
    expect(isAutoSilent(undefined, "SILENT")).toBe(false)
  })
})
