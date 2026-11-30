import { describe, expect, test } from "bun:test"
import { AD_FREE_INLINE_SCRIPT } from "./ad-free-state"

const runInlineScript = (saved: string | null): string | null => {
  const dataset: Record<string, string> = {}
  const fn = new Function("localStorage", "document", AD_FREE_INLINE_SCRIPT)
  fn({ getItem: () => saved }, { documentElement: { dataset } })
  return dataset.aipAdFree ?? null
}

describe("描画前のサブスクの印", () => {
  test("覚えている期限が先なら印を付ける", () => {
    expect(runInlineScript(String(Date.now() + 60_000))).toBe("1")
  })

  test("期限切れ・無し・壊れた値なら付けない", () => {
    expect(runInlineScript(String(Date.now() - 60_000))).toBeNull()
    expect(runInlineScript(null)).toBeNull()
    expect(runInlineScript("broken")).toBeNull()
  })
})
