import { describe, expect, test } from "bun:test"
import {
  CHECKOUT_RESUME_TTL_MS,
  parseCheckoutResume,
  shouldShowMemberFirstUseHint,
  toGenerationPerkFromPlanGate,
  toGenerationPerkPath,
  toPlanPerks,
} from "~/utils/generation-perk"

describe("toGenerationPerkFromPlanGate", () => {
  test("止められた操作の機能になる", () => {
    expect(toGenerationPerkFromPlanGate("i2i")).toBe("i2i")
    expect(toGenerationPerkFromPlanGate("images_per_request")).toBe("count4")
    expect(toGenerationPerkFromPlanGate("size")).toBe("size")
    expect(toGenerationPerkFromPlanGate("repeat_setting")).toBe("repeat")
    expect(toGenerationPerkFromPlanGate("concurrent")).toBe("repeat")
    expect(toGenerationPerkFromPlanGate("gemini")).toBe("model")
    expect(toGenerationPerkFromPlanGate("unknown")).toBeNull()
  })
})

describe("toPlanPerks", () => {
  test("プランで使える機能だけ", () => {
    expect(toPlanPerks("LITE")).toEqual(["count4", "i2i", "size"])
    expect(toPlanPerks("STANDARD")).toEqual(["count4", "i2i", "repeat"])
    expect(toPlanPerks("PREMIUM")).toEqual(["count4", "i2i", "repeat"])
    expect(toPlanPerks(null)).toEqual([])
  })
})

describe("parseCheckoutResume", () => {
  const now = 1_800_000_000_000
  const text = (value: unknown) => JSON.stringify(value)

  test("新しいものは読む", () => {
    expect(
      parseCheckoutResume(
        text({ perk: "i2i", path: "/generation", at: now - 1000 }),
        now,
      ),
    ).toEqual({ perk: "i2i", path: "/generation", at: now - 1000 })
  })

  test("古いもの・形が違うもの・外の URL は読まない", () => {
    expect(
      parseCheckoutResume(
        text({
          perk: "i2i",
          path: "/generation",
          at: now - CHECKOUT_RESUME_TTL_MS - 1,
        }),
        now,
      ),
    ).toBeNull()
    expect(
      parseCheckoutResume(
        text({ perk: "x", path: "/generation", at: now }),
        now,
      ),
    ).toBeNull()
    expect(
      parseCheckoutResume(
        text({ perk: "i2i", path: "//evil.example", at: now }),
        now,
      ),
    ).toBeNull()
    expect(
      parseCheckoutResume(
        text({ perk: "i2i", path: "https://evil.example", at: now }),
        now,
      ),
    ).toBeNull()
    expect(parseCheckoutResume("{", now)).toBeNull()
    expect(parseCheckoutResume(null, now)).toBeNull()
  })
})

describe("toGenerationPerkPath", () => {
  test("perk と from を付ける", () => {
    expect(toGenerationPerkPath("count4", "success")).toBe(
      "/generation?perk=count4&from=success",
    )
    expect(toGenerationPerkPath("i2i", "resume", "/generation?x=1")).toBe(
      "/generation?x=1&perk=i2i&from=resume",
    )
  })
})

describe("shouldShowMemberFirstUseHint", () => {
  const day = 24 * 60 * 60
  const now = 1_800_000_000
  const base = {
    passType: "LITE",
    passCreatedAt: now - 4 * day,
    latestTaskAt: null,
    now,
  }

  test("契約から 3 日以上 14 日未満で、契約後に生成していない人だけ", () => {
    expect(shouldShowMemberFirstUseHint(base)).toBe(true)
    expect(
      shouldShowMemberFirstUseHint({ ...base, latestTaskAt: now - 10 * day }),
    ).toBe(true)
    expect(
      shouldShowMemberFirstUseHint({ ...base, latestTaskAt: now - day }),
    ).toBe(false)
    expect(
      shouldShowMemberFirstUseHint({ ...base, passCreatedAt: now - 2 * day }),
    ).toBe(false)
    expect(
      shouldShowMemberFirstUseHint({ ...base, passCreatedAt: now - 14 * day }),
    ).toBe(false)
    expect(
      shouldShowMemberFirstUseHint({ ...base, passCreatedAt: now - 40 * day }),
    ).toBe(false)
    expect(shouldShowMemberFirstUseHint({ ...base, passType: null })).toBe(
      false,
    )
    expect(shouldShowMemberFirstUseHint({ ...base, passCreatedAt: null })).toBe(
      false,
    )
  })
})
