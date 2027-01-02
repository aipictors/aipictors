import { describe, expect, test } from "bun:test"
import {
  emptyLeaveSurveyAnswer,
  leaveSurveyReasons,
  toLeaveSurveyDetails,
  visibleLeaveSurveyHints,
} from "~/utils/leave-survey"

const findReason = (kind: "account" | "subscription", value: string) =>
  leaveSurveyReasons(kind).find((item) => item.value === value)

const hintLinks = (
  kind: "account" | "subscription",
  value: string,
  choices: Record<string, string[]> = {},
) =>
  visibleLeaveSurveyHints(findReason(kind, value), choices).flatMap(
    (hint) => hint.links?.map((link) => link.to) ?? [],
  )

describe("visibleLeaveSurveyHints", () => {
  test("身バレが心配なら、名前とユーザIDの変え方を出す", () => {
    expect(hintLinks("account", "privacy")).toEqual([
      "/settings/profile",
      "/settings/account/login",
    ])
  })

  test("使い方が分からないを選んだときだけ、使い方の案内を出す", () => {
    expect(hintLinks("account", "not_using", { why: ["no_time"] })).toEqual([])
    expect(
      hintLinks("account", "not_using", { why: ["hard_to_use"] }),
    ).toContain("/help/generation")
    expect(
      hintLinks("subscription", "not_using", { why: ["how_to"] }),
    ).toContain("/help/generation")
  })

  test("作り直したい・その他では、ログイン方法の紐付けを案内する", () => {
    expect(hintLinks("account", "new_account")).toEqual(["/settings/account"])
    expect(hintLinks("account", "new_account", { why: ["rename"] })).toEqual([
      "/settings/profile",
      "/settings/account/login",
      "/settings/account",
    ])
    expect(hintLinks("account", "other")).toEqual(["/settings/account"])
  })

  test("案内のない理由では何も出さない", () => {
    expect(hintLinks("account", "harassment")).toEqual([])
    expect(visibleLeaveSurveyHints(undefined, {})).toEqual([])
  })
})

describe("toLeaveSurveyDetails", () => {
  test("理由だけ選んで、ほかに何も答えなくても送れる", () => {
    for (const kind of ["account", "subscription"] as const) {
      expect(
        toLeaveSurveyDetails(kind, {
          ...emptyLeaveSurveyAnswer(),
          reason: "other",
        }),
      ).toEqual({ choices: {}, text: "", improvement: "", source: "web" })
    }
  })
})
