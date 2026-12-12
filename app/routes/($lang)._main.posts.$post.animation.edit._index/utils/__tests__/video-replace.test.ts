import { describe, expect, test } from "bun:test"
import {
  getVideoReplaceAvailability,
  toVideoUpdateFields,
} from "~/routes/($lang)._main.posts.$post.animation.edit._index/utils/video-replace"

const quota = {
  remainingForWork: 3,
  remainingForMonth: 10,
  limitPerWork: 3,
  limitPerMonth: 10,
}

describe("getVideoReplaceAvailability", () => {
  test("プランなしは押せない", () => {
    expect(getVideoReplaceAvailability({ passType: null, quota }).status).toBe(
      "need-plan",
    )
    expect(
      getVideoReplaceAvailability({ passType: "TWO_DAYS", quota }).status,
    ).toBe("need-plan")
  })

  test("ライト以上は残り回数つきで押せる", () => {
    for (const passType of ["LITE", "STANDARD", "PREMIUM"] as const) {
      expect(getVideoReplaceAvailability({ passType, quota })).toEqual({
        status: "ok",
        remainingForWork: 3,
        remainingForMonth: 10,
      })
    }
  })

  test("1 作品の上限・今月の上限に達したら押せない", () => {
    expect(
      getVideoReplaceAvailability({
        passType: "LITE",
        quota: { ...quota, remainingForWork: 0 },
      }).status,
    ).toBe("limit-work")
    expect(
      getVideoReplaceAvailability({
        passType: "LITE",
        quota: { ...quota, remainingForMonth: 0 },
      }).status,
    ).toBe("limit-month")
  })

  test("残り回数が読み込み前でも、プランがあれば止めない（サーバーが上限を見る）", () => {
    expect(
      getVideoReplaceAvailability({ passType: "LITE", quota: null }).status,
    ).toBe("ok")
  })
})

describe("toVideoUpdateFields", () => {
  const work = { url: "https://iframe.videodelivery.net/old", streamUid: "old" }

  test("差し替えないときは今の動画のまま・長さは送らない", () => {
    expect(
      toVideoUpdateFields({ work, uploaded: null, durationSeconds: 12 }),
    ).toEqual({ videoUrl: work.url, streamUid: "old" })
  })

  test("差し替えるときは新しい動画と長さを送る", () => {
    expect(
      toVideoUpdateFields({
        work,
        uploaded: { url: "https://iframe.videodelivery.net/new", uid: "new" },
        durationSeconds: 12,
      }),
    ).toEqual({
      videoUrl: "https://iframe.videodelivery.net/new",
      streamUid: "new",
      videoDurationSeconds: 12,
    })
  })
})
