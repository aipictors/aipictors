import { describe, expect, test } from "bun:test"
import {
  activeSuspendedUntil,
  applyVideoTaste,
  splitVideoTaste,
  filterVideoTasks,
  findVideoCost,
  formatVideoTaskTime,
  hasActiveVideoTask,
  isAipictorsImageUrl,
  isAllAgesRetryTask,
  isNsfwRetryTask,
  isSafeVideoUrl,
  isVideoDurationAllowed,
  parseVideoSearch,
  planVideoPrice,
  toVideoAspect,
  toVideoErrorKind,
  toVideoFromImagePath,
  toVideoPostPath,
  toVideoProgressPercent,
  toVideoReuse,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

const costs = [
  { quality: "NORMAL" as const, durationSec: 5, coins: 100 },
  { quality: "NORMAL" as const, durationSec: 10, coins: 200 },
  { quality: "PRO" as const, durationSec: 5, coins: 160 },
]

describe("video-generation-utils", () => {
  test("toVideoAspect: 画像の縦横からいちばん近い縦横を選ぶ", () => {
    expect(toVideoAspect(1920, 1080)).toBe("LANDSCAPE")
    expect(toVideoAspect(1080, 1920)).toBe("PORTRAIT")
    expect(toVideoAspect(1000, 1000)).toBe("SQUARE")
    expect(toVideoAspect(0, 0)).toBe("LANDSCAPE")
    // よく使う 2:3（512x768 など）や 3:4 はそのまま選ぶ
    expect(toVideoAspect(512, 768)).toBe("PORTRAIT_2_3")
    expect(toVideoAspect(832, 1216)).toBe("PORTRAIT_2_3")
    expect(toVideoAspect(768, 1024)).toBe("PORTRAIT_3_4")
    expect(toVideoAspect(1216, 832)).toBe("LANDSCAPE_3_2")
    expect(toVideoAspect(1024, 768)).toBe("LANDSCAPE_4_3")
  })

  test("findVideoCost: 該当がなければ null", () => {
    expect(findVideoCost(costs, "NORMAL", 5)).toBe(100)
    expect(findVideoCost(costs, "PRO", 10)).toBeNull()
  })

  test("isVideoDurationAllowed: 高画質は maxSecPro まで", () => {
    expect(isVideoDurationAllowed({ maxSecPro: 10 }, "PRO", 15)).toBe(false)
    expect(isVideoDurationAllowed({ maxSecPro: 10 }, "PRO", 10)).toBe(true)
    expect(isVideoDurationAllowed({ maxSecPro: 10 }, "NORMAL", 15)).toBe(true)
  })

  test("planVideoPrice: 無料枠は標準・短い・残りがあるときだけ", () => {
    const config = {
      costs,
      freeSlotMaxSec: 5,
      freePerMonth: 3,
      freeLeftThisMonth: 2,
    }
    expect(planVideoPrice(config, "NORMAL", 5)).toEqual({
      isFree: true,
      coins: 100,
      notFreeReason: null,
    })
    expect(planVideoPrice(config, "NORMAL", 5, false).isFree).toBe(false)
    expect(planVideoPrice(config, "NORMAL", 10).notFreeReason).toBe("duration")
    expect(planVideoPrice(config, "PRO", 5).notFreeReason).toBe("quality")
    expect(
      planVideoPrice({ ...config, freeLeftThisMonth: 0 }, "NORMAL", 5)
        .notFreeReason,
    ).toBe("used-up")
    expect(
      planVideoPrice(
        { ...config, freePerMonth: 0, freeLeftThisMonth: 0 },
        "NORMAL",
        5,
      ).notFreeReason,
    ).toBe("none")
  })

  test("toVideoProgressPercent", () => {
    expect(toVideoProgressPercent(null)).toBeNull()
    expect(toVideoProgressPercent(0.456)).toBe(46)
    expect(toVideoProgressPercent(3)).toBe(100)
    expect(toVideoProgressPercent(Number.NaN)).toBeNull()
  })

  test("hasActiveVideoTask: 待ち・生成中だけ", () => {
    expect(hasActiveVideoTask([{ status: "DONE" }, { status: "WAIT" }])).toBe(
      true,
    )
    expect(hasActiveVideoTask([{ status: "DONE" }, { status: "ERROR" }])).toBe(
      false,
    )
  })

  test("toVideoPostPath: URL をエンコードして投稿画面へ", () => {
    expect(toVideoPostPath("https://a.test/v.mp4?x=1&y=2")).toBe(
      "/new/image?media=video&videoUrl=https%3A%2F%2Fa.test%2Fv.mp4%3Fx%3D1%26y%3D2",
    )
  })

  test("toVideoFromImagePath / isAipictorsImageUrl", () => {
    const url = "https://generative-files.aipictors.com/a.png"
    expect(toVideoFromImagePath(url)).toBe(
      "/video-generation?imageUrl=https%3A%2F%2Fgenerative-files.aipictors.com%2Fa.png",
    )
    expect(isAipictorsImageUrl(url)).toBe(true)
    expect(isAipictorsImageUrl("https://aipictors.com/a.png")).toBe(true)
    expect(isAipictorsImageUrl("https://evilaipictors.com/a.png")).toBe(false)
    expect(isAipictorsImageUrl("http://files.aipictors.com/a.png")).toBe(false)
    expect(isAipictorsImageUrl(null)).toBe(false)
  })

  test("parseVideoSearch: imageUrl があれば画像から", () => {
    const url = "https://files.aipictors.com/a.png"
    expect(
      parseVideoSearch(`?imageUrl=${encodeURIComponent(url)}&mode=t2v`),
    ).toMatchObject({ mode: "I2V", imageUrl: url })
    expect(parseVideoSearch("?mode=t2v")).toMatchObject({
      mode: "T2V",
      imageUrl: null,
    })
    expect(
      parseVideoSearch("?imageUrl=https%3A%2F%2Fevil.test%2Fa.png"),
    ).toMatchObject({
      mode: null,
      imageUrl: null,
    })
    expect(parseVideoSearch("")).toEqual({
      mode: null,
      imageUrl: null,
      prompt: null,
      durationSec: null,
      quality: null,
      aspect: null,
    })
  })

  test("parseVideoSearch: 参照生成のプロンプト・長さ・画質・縦横", () => {
    expect(
      parseVideoSearch(
        "?mode=t2v&prompt=%E7%8C%AB&sec=10&quality=pro&aspect=2%3A3",
      ),
    ).toEqual({
      mode: "T2V",
      imageUrl: null,
      prompt: "猫",
      durationSec: 10,
      quality: "PRO",
      aspect: "PORTRAIT_2_3",
    })
    expect(parseVideoSearch("?sec=abc&quality=x").durationSec).toBeNull()
  })

  test("toVideoErrorKind", () => {
    expect(toVideoErrorKind("VIDEO_COIN_SHORTAGE")).toBe("coin")
    expect(toVideoErrorKind("VIDEO_DAILY_LIMIT")).toBe("daily")
    expect(toVideoErrorKind("VIDEO_SUSPENDED")).toBe("suspended")
    expect(toVideoErrorKind("PROMPT_NOT_ALLOWED")).toBe("prompt")
    expect(toVideoErrorKind("INVALID_IMAGE")).toBe("image")
    expect(toVideoErrorKind("x")).toBe("unknown")
  })

  test("activeSuspendedUntil: 期限が先のときだけ", () => {
    expect(activeSuspendedUntil(null, 1000)).toBeNull()
    expect(activeSuspendedUntil(1, 2000)).toBeNull()
    expect(activeSuspendedUntil(10, 2000)).toBe(10)
  })

  test("isSafeVideoUrl: https のみ", () => {
    expect(isSafeVideoUrl("https://a.test/v.mp4")).toBe(true)
    expect(isSafeVideoUrl("http://a.test/v.mp4")).toBe(false)
    expect(isSafeVideoUrl("javascript:alert(1)")).toBe(false)
    expect(isSafeVideoUrl(null)).toBe(false)
  })

  test("filterVideoTasks: 画像から・文章からで絞る", () => {
    const tasks = [
      { nanoid: "a", mode: "I2V" as const },
      { nanoid: "b", mode: "T2V" as const },
    ]
    expect(filterVideoTasks(tasks, "ALL").map((x) => x.nanoid)).toEqual([
      "a",
      "b",
    ])
    expect(filterVideoTasks(tasks, "T2V").map((x) => x.nanoid)).toEqual(["b"])
  })

  test("toVideoReuse: 画像からは元画像も入れる。指示だけのときや aipictors 以外の画像は入れない", () => {
    const base = {
      mode: "I2V" as const,
      prompt: "髪が風でゆれる",
      durationSec: 10,
      quality: "PRO" as const,
      aspect: "PORTRAIT_2_3" as const,
      startImageUrl: "https://generative-files.aipictors.com/a.png",
    }
    expect(toVideoReuse(base, { withImage: true })).toEqual({
      mode: "I2V",
      prompt: "髪が風でゆれる",
      durationSec: 10,
      quality: "PRO",
      aspect: "PORTRAIT_2_3",
      imageUrl: "https://generative-files.aipictors.com/a.png",
    })
    expect(toVideoReuse(base, { withImage: false }).imageUrl).toBeNull()
    expect(
      toVideoReuse(
        { ...base, startImageUrl: "https://example.com/a.png" },
        { withImage: true },
      ).imageUrl,
    ).toBeNull()
    expect(
      toVideoReuse(
        { ...base, mode: "T2V", startImageUrl: null },
        { withImage: true },
      ),
    ).toMatchObject({ mode: "T2V", imageUrl: null, aspect: "PORTRAIT_2_3" })
  })

  test("formatVideoTaskTime: 今日は時刻だけ、別の日は日付も出す", () => {
    const now = new Date(2026, 11, 6, 12, 0).getTime()
    const today = new Date(2026, 11, 6, 9, 5).getTime() / 1000
    const lastWeek = new Date(2026, 10, 30, 9, 5).getTime() / 1000
    expect(formatVideoTaskTime(today, now, "ja")).toBe("09:05")
    expect(formatVideoTaskTime(lastWeek, now, "ja")).toContain("11/30")
    expect(formatVideoTaskTime(0, now, "ja")).toBe("")
  })
})

describe("isNsfwRetryTask", () => {
  test("R18 の画像で止まった失敗だけ、NSFW で作り直せる", () => {
    const error =
      "R18の画像のため、このモードでは作れません。NSFW（18歳以上）モードで作り直せます（コインは返却しました）"
    expect(isNsfwRetryTask({ status: "ERROR", error })).toBe(true)
    expect(isNsfwRetryTask({ status: "DONE", error })).toBe(false)
    expect(
      isNsfwRetryTask({
        status: "ERROR",
        error:
          "動画にできるのは全年齢向けの画像だけです（コインは返却しました）",
      }),
    ).toBe(false)
    expect(isNsfwRetryTask({ status: "ERROR", error: null })).toBe(false)
  })
})

describe("isAllAgesRetryTask", () => {
  test("水着など、Studio の全年齢向けなら作れる画像で止まった失敗だけ", () => {
    const error =
      "際どい画像のため、この設定では作れません。全年齢向け（Studio）または NSFW（18歳以上）モードで作り直せます（コインは返却しました）"
    expect(isAllAgesRetryTask({ status: "ERROR", error })).toBe(true)
    expect(isAllAgesRetryTask({ status: "DONE", error })).toBe(false)
    expect(
      isAllAgesRetryTask({ status: "ERROR", error: "R18の画像のため…" }),
    ).toBe(false)
  })
})

describe("テイスト", () => {
  test("指定しないときはプロンプトをそのまま、指定したときは終わりに足す", () => {
    expect(applyVideoTaste(" 猫が歩く ", "none")).toBe("猫が歩く")
    expect(applyVideoTaste("猫が歩く", "anime")).toBe(
      "猫が歩く。アニメ調（2Dアニメのような絵柄）",
    )
    expect(applyVideoTaste("", "real")).toBe("実写のようなリアルな質感")
  })

  test("足した形から、プロンプトとテイストに戻せる", () => {
    for (const taste of ["anime", "semireal", "real"] as const) {
      const text = applyVideoTaste("猫が歩く", taste)
      expect(splitVideoTaste(text)).toEqual({ prompt: "猫が歩く", taste })
    }
    expect(splitVideoTaste(applyVideoTaste("", "semireal"))).toEqual({
      prompt: "",
      taste: "semireal",
    })
    expect(splitVideoTaste("猫が歩く")).toEqual({
      prompt: "猫が歩く",
      taste: "none",
    })
  })
})
