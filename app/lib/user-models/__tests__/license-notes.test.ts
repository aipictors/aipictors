import { describe, expect, test } from "bun:test"
import {
  detectLicenseConflict,
  readDescriptionCommercialStance,
  requiresCreatorCredit,
} from "~/lib/user-models/license-notes"

const license = (over: Record<string, unknown> = {}) => ({
  allowCommercialUse: ["Image"],
  allowDerivatives: true,
  allowNoCredit: true,
  allowDifferentLicense: true,
  ...over,
})

describe("readDescriptionCommercialStance", () => {
  test.each([
    ["営利目的での使用禁止", "forbidden"],
    ["商用利用は不可です", "forbidden"],
    ["販売禁止", "forbidden"],
    ["Non-commercial use only", "forbidden"],
    ["No commercial use", "forbidden"],
    ["License: NC", "forbidden"],
    ["Do not sell images made with this model", "forbidden"],
    [
      "You cannot use the generated images for commercial use if it's not edited (or just turning it to black and white)",
      "conditional",
    ],
    ["編集していない画像の商用利用は禁止です", "conditional"],
    ["商用利用可", "allowed"],
    ["営利目的での使用OK", "allowed"],
    ["Commercial use allowed", "allowed"],
    ["かわいい女の子が出ます", null],
    ["", null],
  ])("%s", (text, expected) => {
    expect(readDescriptionCommercialStance(text)).toBe(expected as never)
  })

  test("禁止と許可が両方あれば禁止を優先する", () => {
    expect(readDescriptionCommercialStance("商用可。ただし販売禁止")).toBe(
      "forbidden",
    )
  })

  test("null・undefined は null", () => {
    expect(readDescriptionCommercialStance(null)).toBeNull()
    expect(readDescriptionCommercialStance(undefined)).toBeNull()
  })
})

describe("detectLicenseConflict", () => {
  test("説明欄は営利禁止、許可は販売可 → 食い違い", () => {
    expect(
      detectLicenseConflict({
        description: "営利目的での使用禁止",
        sourceLicense: license(),
      }),
    ).toBe("DESCRIPTION_FORBIDS")
  })

  test("説明欄は商用可、許可は販売不可 → 食い違い", () => {
    expect(
      detectLicenseConflict({
        description: "商用利用可",
        sourceLicense: license({ allowCommercialUse: [] }),
      }),
    ).toBe("DESCRIPTION_ALLOWS")
  })

  test("説明欄も許可も禁止 → 食い違いなし", () => {
    expect(
      detectLicenseConflict({
        description: "商用利用不可",
        sourceLicense: license({ allowCommercialUse: [] }),
      }),
    ).toBeNull()
  })

  test("許可が無い・説明欄に言及が無いときは出さない", () => {
    expect(
      detectLicenseConflict({ description: "営利禁止", sourceLicense: null }),
    ).toBeNull()
    expect(
      detectLicenseConflict({
        description: "普通の説明",
        sourceLicense: license(),
      }),
    ).toBeNull()
  })
})

describe("requiresCreatorCredit", () => {
  test("作者名の表記なしが不可のときだけ true", () => {
    expect(
      requiresCreatorCredit({
        sourceLicense: license({ allowNoCredit: false }),
      }),
    ).toBe(true)
    expect(requiresCreatorCredit({ sourceLicense: license() })).toBe(false)
    expect(
      requiresCreatorCredit({
        sourceLicense: license({ allowNoCredit: null }),
      }),
    ).toBe(false)
    expect(requiresCreatorCredit({ sourceLicense: null })).toBe(false)
  })
})

describe("説明欄のルール（descriptionRules）も読む", () => {
  test("説明欄が切れていても、取り出したルールの条件付き制限で注意を出す", () => {
    expect(
      detectLicenseConflict({
        description: "Nova Anime XL is ... Advertising this model to o…",
        sourceLicense: {
          ...license(),
          descriptionRules: [
            "You cannot use the generated images for commercial use if it's not edited (or just turning it to black and white)",
            "You can share images without any restriction if you don't monetize it",
          ],
        },
      } as never),
    ).toBe("DESCRIPTION_RESTRICTS")
  })
})
