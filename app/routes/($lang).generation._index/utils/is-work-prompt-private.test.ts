import { describe, expect, it } from "bun:test"
import { isWorkPromptPrivate } from "~/routes/($lang).generation._index/utils/is-work-prompt-private"

describe("isWorkPromptPrivate", () => {
  it("公開（PUBLIC）以外は非公開として扱う", () => {
    expect(isWorkPromptPrivate("PUBLIC")).toBe(false)
    expect(isWorkPromptPrivate("PRIVATE")).toBe(true)
    expect(isWorkPromptPrivate(undefined)).toBe(true)
    expect(isWorkPromptPrivate(null)).toBe(true)
  })
})
