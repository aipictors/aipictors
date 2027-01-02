import { describe, expect, test } from "bun:test"
import {
  GENERATION_COIN_COST,
  getPlanSpec,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"

describe("getPlanSpec の新しい特典", () => {
  test("動画生成の毎月の無料枠（aipictors-api の VIDEO_PLAN_LIMITS と同じ）", () => {
    expect(getPlanSpec("FREE").videoGeneration.freePerMonth).toBe(0)
    expect(getPlanSpec("LITE").videoGeneration.freePerMonth).toBe(3)
    expect(getPlanSpec("STANDARD").videoGeneration.freePerMonth).toBe(10)
    expect(getPlanSpec("PREMIUM").videoGeneration.freePerMonth).toBe(25)
  })

  test("LoRA の学習は有料プランだけ。毎月の無料枠はライト 1・スタンダード以上 2", () => {
    expect(getPlanSpec("FREE").loraTraining).toBe(false)
    expect(getPlanSpec("LITE").loraTrainingFreePerMonth).toBe(1)
    expect(getPlanSpec("STANDARD").loraTrainingFreePerMonth).toBe(2)
    expect(getPlanSpec("PREMIUM").loraTrainingFreePerMonth).toBe(2)
  })

  test("AI画像修正はライト以上、シリーズの作品数は 200 / 500 / 1000", () => {
    expect(getPlanSpec("FREE").aiImageModification).toBe(false)
    expect(getPlanSpec("LITE").aiImageModification).toBe(true)
    expect(
      (["FREE", "LITE", "STANDARD", "PREMIUM"] as const).map(
        (plan) => getPlanSpec(plan).albumWorksLimit,
      ),
    ).toEqual([200, 500, 1000, 1000])
  })
})

test("画像から生成・部分修正の 1 日の回数は、ライトの毎日のフリーコインで作れる数まで", () => {
  const lite = getPlanSpec("LITE")
  expect(lite.imageEditDailyLimit).toBe(10)
  expect(lite.dailyFreeCoins / GENERATION_COIN_COST.imageToImage).toBe(10)
  expect(getPlanSpec("STANDARD").imageEditDailyLimit).toBeNull()
  expect(getPlanSpec("PREMIUM").imageEditDailyLimit).toBeNull()
})
