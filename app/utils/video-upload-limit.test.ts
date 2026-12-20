import { describe, expect, test } from "bun:test"
import {
  getVideoUploadLimits,
  isVideoDurationWithinLimit,
  toVideoDurationSeconds,
} from "~/utils/video-upload-limit"

describe("getVideoUploadLimits", () => {
  test("無料は 3 分/本・1 日合計 6 分", () => {
    expect(getVideoUploadLimits(null)).toMatchObject({
      isSubscribed: false,
      maxDurationSeconds: 180,
      dailyTotalDurationSeconds: 360,
      maxDurationMinutes: 3,
      dailyTotalDurationMinutes: 6,
    })
    expect(getVideoUploadLimits("TWO_DAYS").maxDurationSeconds).toBe(180)
  })

  test("サブスクは 5 分/本・1 日合計 15 分", () => {
    for (const plan of ["LITE", "STANDARD", "PREMIUM"] as const) {
      expect(getVideoUploadLimits(plan)).toMatchObject({
        isSubscribed: true,
        maxDurationSeconds: 300,
        dailyTotalDurationSeconds: 900,
        maxDurationMinutes: 5,
        dailyTotalDurationMinutes: 15,
      })
    }
  })
})

describe("isVideoDurationWithinLimit", () => {
  test("30秒で書き出してわずかに長い動画は 30 秒の上限を通る", () => {
    expect(isVideoDurationWithinLimit(30, 30)).toBe(true)
    expect(isVideoDurationWithinLimit(30.03, 30)).toBe(true)
    expect(isVideoDurationWithinLimit(30.9, 30)).toBe(true)
  })

  test("1 秒を超えて長い動画は通らない", () => {
    expect(isVideoDurationWithinLimit(31.2, 30)).toBe(false)
    expect(isVideoDurationWithinLimit(61.5, 60)).toBe(false)
  })
})

describe("toVideoDurationSeconds", () => {
  test("1 秒未満は切り捨てる", () => {
    expect(toVideoDurationSeconds(30.03)).toBe(30)
    expect(toVideoDurationSeconds(30)).toBe(30)
    expect(toVideoDurationSeconds(12.5)).toBe(12)
  })

  test("短い動画も 1 秒として数え、不正な値は 0", () => {
    expect(toVideoDurationSeconds(0.4)).toBe(1)
    expect(toVideoDurationSeconds(0)).toBe(0)
    expect(toVideoDurationSeconds(Number.NaN)).toBe(0)
  })
})
