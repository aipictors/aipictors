import { describe, expect, test } from "bun:test"
import { createCatalogI18n } from "~/lib/i18n/__tests__/catalog-i18n"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  isInfoOnlyHistory,
  RETENTION_ENFORCE_FROM,
  toRestorePlan,
  toRetentionLockedTaskIds,
  toRetentionPeriodLabel,
  toRetentionState,
} from "./generation-retention"

const DAY = 86400
// 消し始めてから十分たった日
const now = RETENTION_ENFORCE_FROM + 400 * DAY

describe("toRetentionState", () => {
  test("期限まで余裕があるものと保護したものはそのまま", () => {
    expect(
      toRetentionState({
        completedAt: now - 10 * DAY,
        isProtected: false,
        plan: null,
        nowSeconds: now,
      }),
    ).toEqual({ kind: "kept" })
    expect(
      toRetentionState({
        completedAt: now - 1000 * DAY,
        isProtected: true,
        plan: null,
        nowSeconds: now,
      }),
    ).toEqual({ kind: "kept" })
  })

  test("無料は 90 日の 14 日前から残りの日数を出す", () => {
    expect(
      toRetentionState({
        completedAt: now - 80 * DAY,
        isProtected: false,
        plan: null,
        nowSeconds: now,
      }),
    ).toEqual({ kind: "expiring", daysLeft: 10, restorePlan: "LITE" })
  })

  test("期限を過ぎて 30 日はグレー（戻せるプラン付き）、そのあとは生成情報だけ", () => {
    expect(
      toRetentionState({
        completedAt: now - 100 * DAY,
        isProtected: false,
        plan: "FREE",
        nowSeconds: now,
      }),
    ).toEqual({ kind: "expired", daysLeft: 20, restorePlan: "LITE" })
    expect(
      toRetentionState({
        completedAt: now - 200 * DAY,
        isProtected: false,
        plan: "LITE",
        nowSeconds: now,
      }),
    ).toEqual({ kind: "expired", daysLeft: 10, restorePlan: "STANDARD" })
    expect(
      toRetentionState({
        completedAt: now - 121 * DAY,
        isProtected: false,
        plan: null,
        nowSeconds: now,
      }),
    ).toEqual({ kind: "deleted", restorePlan: "LITE" })
  })

  test("上のプランなら期限内", () => {
    expect(
      toRetentionState({
        completedAt: now - 100 * DAY,
        isProtected: false,
        plan: "STANDARD",
        nowSeconds: now,
      }),
    ).toEqual({ kind: "kept" })
  })

  test("消し始める日より前は、その日を期限にする", () => {
    const before = RETENTION_ENFORCE_FROM - 20 * DAY
    expect(
      toRetentionState({
        completedAt: before - 300 * DAY,
        isProtected: false,
        plan: null,
        nowSeconds: before,
      }),
    ).toEqual({ kind: "kept" })
    const soon = RETENTION_ENFORCE_FROM - 5 * DAY
    expect(
      toRetentionState({
        completedAt: soon - 300 * DAY,
        isProtected: false,
        plan: null,
        nowSeconds: soon,
      }),
    ).toEqual({ kind: "expiring", daysLeft: 5, restorePlan: "STANDARD" })
  })
})

describe("toRestorePlan", () => {
  test("プレミアムでも戻せない古さなら null", () => {
    expect(toRestorePlan(800 * DAY, "FREE")).toBeNull()
    expect(toRestorePlan(100 * DAY, "PREMIUM")).toBeNull()
  })
})

test("toRetentionPeriodLabel", () => {
  const ja = getLinguiI18n("ja")
  const en = createCatalogI18n("en")
  expect(toRetentionPeriodLabel("FREE", ja)).toBe("3か月")
  expect(toRetentionPeriodLabel("STANDARD", ja)).toBe("1年")
  expect(toRetentionPeriodLabel("PREMIUM", en)).toBe("2 years")
  expect(toRetentionPeriodLabel("STANDARD", en)).toBe("1 year")
  expect(toRetentionPeriodLabel("FREE", en)).toBe("3 months")
})

test("isInfoOnlyHistory: 期限から 30 日過ぎて画像がないものだけ", () => {
  const base = { status: "DONE", imageUrl: "", isProtected: false }
  expect(
    isInfoOnlyHistory({ ...base, completedAt: now - 200 * DAY }, null, now),
  ).toBe(true)
  expect(
    isInfoOnlyHistory({ ...base, completedAt: now - 10 * DAY }, null, now),
  ).toBe(false)
  expect(
    isInfoOnlyHistory(
      { ...base, imageUrl: "https://x", completedAt: now - 200 * DAY },
      null,
      now,
    ),
  ).toBe(false)
})

test("toRetentionLockedTaskIds: プランで戻せる期限切れだけ", () => {
  const ids = toRetentionLockedTaskIds(
    [
      {
        nanoid: "old",
        status: "DONE",
        completedAt: now - 100 * DAY,
        isProtected: false,
      },
      {
        nanoid: "protected",
        status: "DONE",
        completedAt: now - 100 * DAY,
        isProtected: true,
      },
      {
        nanoid: "new",
        status: "DONE",
        completedAt: now - 10 * DAY,
        isProtected: false,
      },
      {
        nanoid: "pending",
        status: "PENDING",
        completedAt: null,
        isProtected: false,
      },
    ],
    null,
    now,
  )
  expect(ids).toEqual(["old"])
  // 最上位のプランで戻せないものは止めない（保護できるように）
  expect(
    toRetentionLockedTaskIds(
      [
        {
          nanoid: "x",
          status: "DONE",
          completedAt: now - 740 * DAY,
          isProtected: false,
        },
      ],
      "PREMIUM",
      now,
    ),
  ).toEqual([])
})
