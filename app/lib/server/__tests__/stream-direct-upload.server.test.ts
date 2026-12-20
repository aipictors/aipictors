import { describe, expect, test } from "bun:test"
import {
  countPendingStreamVideos,
  DIRECT_UPLOAD_EXPIRY_MS,
  getDailyPendingVideoUploadLimit,
  getJstDayStartIso,
  toDirectUploadBody,
  validateDirectUploadRequest,
} from "~/lib/server/stream-direct-upload.server"

const MB = 1024 * 1024

describe("validateDirectUploadRequest", () => {
  test("無料は 3 分（+1 秒）・200MB まで", () => {
    expect(validateDirectUploadRequest({ sizeBytes: 150 * MB, durationSeconds: 181 }, null)).toBeNull()
    expect(validateDirectUploadRequest({ sizeBytes: 10 * MB, durationSeconds: 182 }, null)).toBe(
      "動画は3分以下にしてください",
    )
    expect(validateDirectUploadRequest({ sizeBytes: 201 * MB, durationSeconds: 10 }, null)).toContain(
      "200MB",
    )
  })

  test("サブスクは 5 分（+1 秒）まで", () => {
    expect(validateDirectUploadRequest({ sizeBytes: MB, durationSeconds: 301 }, "LITE")).toBeNull()
    expect(validateDirectUploadRequest({ sizeBytes: MB, durationSeconds: 302 }, "PREMIUM")).toBe(
      "動画は5分以下にしてください",
    )
  })

  test("大きさ・長さが読めなければ止める", () => {
    expect(validateDirectUploadRequest({ sizeBytes: 0, durationSeconds: 10 }, null)).not.toBeNull()
    expect(validateDirectUploadRequest({ sizeBytes: MB, durationSeconds: Number.NaN }, null)).not.toBeNull()
  })
})

describe("toDirectUploadBody", () => {
  test("Stream 側の長さの上限・作った人・期限を付ける", () => {
    const now = Date.parse("2026-12-20T00:00:00Z")
    expect(toDirectUploadBody({ userId: "42", passType: "STANDARD", now })).toEqual({
      maxDurationSeconds: 302,
      creator: "user:42",
      expiry: new Date(now + DIRECT_UPLOAD_EXPIRY_MS).toISOString(),
      meta: { name: "user-42.mp4" },
    })
    expect(toDirectUploadBody({ userId: "42", passType: null, now }).maxDurationSeconds).toBe(182)
  })
})

describe("countPendingStreamVideos", () => {
  test("失敗したもの・期限切れで送られなかったものは数えない", () => {
    const now = Date.parse("2026-12-20T10:00:00Z")
    expect(
      countPendingStreamVideos(
        [
          { status: { state: "ready" } },
          { status: { state: "inprogress" } },
          { status: { state: "error" } },
          { status: { state: "pendingupload" }, created: "2026-12-20T09:30:00Z" },
          { status: { state: "pendingupload" }, created: "2026-12-20T08:00:00Z" },
        ],
        now,
      ),
    ).toBe(3)
  })

  test("本数の上限は無料 5・サブスク 10", () => {
    expect(getDailyPendingVideoUploadLimit(null)).toBe(5)
    expect(getDailyPendingVideoUploadLimit("LITE")).toBe(10)
  })
})

describe("getJstDayStartIso", () => {
  test("日本時間の 0 時を UTC で返す", () => {
    // 日本時間 12/20 8:00（UTC 12/19 23:00）→ 日本時間 12/20 0:00 = UTC 12/19 15:00
    expect(getJstDayStartIso(Date.parse("2026-12-19T23:00:00Z"))).toBe("2026-12-19T15:00:00.000Z")
    // 日本時間 12/20 23:30（UTC 12/20 14:30）も同じ日
    expect(getJstDayStartIso(Date.parse("2026-12-20T14:30:00Z"))).toBe("2026-12-19T15:00:00.000Z")
  })
})
