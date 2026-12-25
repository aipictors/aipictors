import { describe, expect, test } from "bun:test"
import {
  collectVideoTags,
  findVideoToolByQuery,
  isAllAgesEntryTag,
  formatVideoDuration,
  parseVideoLength,
  parseVideoPage,
  pickRandomTags,
  toPeriodStartIso,
  toPreviewVideoUrl,
  toVideoSearchQuery,
  toVideoToolModelIds,
  toVideoWorksWhere,
  VIDEO_SEARCH_MAX_PAGE,
} from "~/components/videos/video-search-config"

describe("toVideoToolModelIds", () => {
  test("名前の揺れをまとめ、動画のない AI は出さない", () => {
    const ids = toVideoToolModelIds([
      { name: "MiniMax H3", workModelId: "137" },
      { name: "minimax", workModelId: "184" },
      { name: "Seedance 2.0", workModelId: "132" },
      { name: "Kling AI", workModelId: "195" },
      { name: "GeminiNanoBanana", workModelId: "115" },
      { name: "Gemini", workModelId: "101" },
      { name: "P-H3-Image", workModelId: "174" },
      { name: "Grok", workModelId: null },
    ])
    expect(ids.minimax).toEqual(["137", "184"])
    expect(ids.seedance).toEqual(["132"])
    expect(ids.kling).toEqual(["195"])
    // 画像の Gemini（NanoBanana）は入れない
    expect(ids.veo).toEqual(["101"])
    // ID のないモデルだけの AI は出さない
    expect(ids.grok).toBeUndefined()
    expect(Object.values(ids).flat()).not.toContain("174")
  })
})

describe("findVideoToolByQuery", () => {
  test("AI の名前だけなら、その AI（大文字小文字・全角・空白を問わない）", () => {
    expect(findVideoToolByQuery("minimax")?.id).toBe("minimax")
    expect(findVideoToolByQuery("MiniMax H3")?.id).toBe("minimax")
    expect(findVideoToolByQuery("ＭｉｎｉＭａｘ")?.id).toBe("minimax")
    expect(findVideoToolByQuery("Kling AI")?.id).toBe("kling")
    expect(findVideoToolByQuery("シーダンス")?.id).toBe("seedance")
  })

  test("ほかの言葉と一緒なら絞り込みにしない", () => {
    expect(findVideoToolByQuery("minimax 猫")).toBeNull()
    expect(findVideoToolByQuery("クリスマス")).toBeNull()
    expect(findVideoToolByQuery("")).toBeNull()
  })
})

describe("toVideoWorksWhere", () => {
  test("動画だけ・検索はタイトル・タグ・説明・AI と期間の条件", () => {
    const where = toVideoWorksWhere({
      q: "サンタ",
      tag: "クリスマス",
      modelIds: ["137"],
      sort: "views",
      period: "week",
      ratings: ["G", "R15"],
      now: Date.UTC(2026, 11, 26, 5, 30),
    })
    expect(where).toEqual({
      workType: "VIDEO",
      ratings: ["G", "R15"],
      orderBy: "VIEWS_COUNT",
      sort: "DESC",
      isNowCreatedAt: true,
      search: "サンタ",
      searchInTags: true,
      searchInDescription: true,
      tagNames: ["クリスマス"],
      modelPostedIds: ["137"],
      createdAtAfter: "2026-12-19T00:00:00.000Z",
    })
  })

  test("条件がなければ絞らない", () => {
    const where = toVideoWorksWhere({
      q: "",
      tag: "",
      modelIds: null,
      sort: "popular",
      period: "all",
      ratings: ["R18"],
    })
    expect(where).toEqual({
      workType: "VIDEO",
      ratings: ["R18"],
      orderBy: "LIKES_COUNT",
      sort: "DESC",
      isNowCreatedAt: true,
    })
  })
})

describe("toPeriodStartIso", () => {
  test("24 時間は 1 時間単位、それ以外は 1 日単位に丸める（キャッシュの条件を変えない）", () => {
    const now = Date.UTC(2026, 11, 26, 5, 30, 12)
    expect(toPeriodStartIso("day", now)).toBe("2026-12-25T05:00:00.000Z")
    expect(toPeriodStartIso("month", now)).toBe("2026-11-26T00:00:00.000Z")
    expect(toPeriodStartIso("all", now)).toBeNull()
  })
})

describe("toVideoSearchQuery", () => {
  test("既定の値は URL に残さない", () => {
    expect(
      toVideoSearchQuery({ sort: "popular", period: "all", page: 0 }),
    ).toBe("")
    expect(
      toVideoSearchQuery({
        q: "猫",
        tool: "minimax",
        sort: "new",
        period: "month",
        page: 2,
        exact: true,
      }),
    ).toBe("?q=%E7%8C%AB&tool=minimax&sort=new&period=month&page=2&exact=1")
  })
})

describe("parseVideoPage", () => {
  test("数でない・負の値は 1 ページ目、深すぎるページは上限まで", () => {
    expect(parseVideoPage(null)).toBe(0)
    expect(parseVideoPage("-1")).toBe(0)
    expect(parseVideoPage("abc")).toBe(0)
    expect(parseVideoPage("3")).toBe(3)
    expect(parseVideoPage("9999")).toBe(VIDEO_SEARCH_MAX_PAGE)
  })
})

describe("collectVideoTags", () => {
  test("自動の英語のタグ・番号つき・当たり前のタグを除き、2 本以上に付いたタグを多い順に", () => {
    const tags = collectVideoTags([
      { tagNames: ["クリスマス", "hair", "動画", "Christmas-6f631206"] },
      { tagNames: ["クリスマス", "VTuber", "hair", "サンタ"] },
      { tagNames: ["VTuber", "クリスマス", "クリスマス"] },
    ])
    expect(tags).toEqual(["クリスマス", "VTuber"])
  })
})

describe("formatVideoDuration", () => {
  test("分:秒、1 時間を超えたら 時:分:秒", () => {
    expect(formatVideoDuration(8)).toBe("0:08")
    expect(formatVideoDuration(62)).toBe("1:02")
    expect(formatVideoDuration(3723)).toBe("1:02:03")
    expect(formatVideoDuration(null)).toBeNull()
    expect(formatVideoDuration(0)).toBeNull()
  })
})

describe("toPreviewVideoUrl", () => {
  test("動画ファイルだけをプレビューに使う", () => {
    expect(
      toPreviewVideoUrl("https://files.aipictors.com/videos/abc.mp4"),
    ).toBe("https://files.aipictors.com/videos/abc.mp4")
    expect(
      toPreviewVideoUrl("https://customer-x.cloudflarestream.com/uid/watch"),
    ).toBeNull()
    expect(toPreviewVideoUrl(null)).toBeNull()
  })
})

describe("動画の長さ", () => {
  test("長さの区切りを秒の下限・上限にする", () => {
    const base = {
      q: "",
      tag: "",
      modelIds: null,
      sort: "popular" as const,
      period: "all" as const,
      ratings: ["G" as const],
    }
    expect(toVideoWorksWhere({ ...base, length: "short" })).toMatchObject({
      videoDurationSecondsMax: 10,
    })
    expect(toVideoWorksWhere({ ...base, length: "short" })).not.toHaveProperty(
      "videoDurationSecondsMin",
    )
    expect(toVideoWorksWhere({ ...base, length: "medium" })).toMatchObject({
      videoDurationSecondsMin: 11,
      videoDurationSecondsMax: 30,
    })
    expect(toVideoWorksWhere({ ...base, length: "xlong" })).toMatchObject({
      videoDurationSecondsMin: 61,
    })
    expect(toVideoWorksWhere({ ...base, length: "all" })).not.toHaveProperty(
      "videoDurationSecondsMax",
    )
  })

  test("URL の ?length=", () => {
    expect(parseVideoLength("long")).toBe("long")
    expect(parseVideoLength("x")).toBe("all")
    expect(parseVideoLength(null)).toBe("all")
    expect(toVideoSearchQuery({ length: "short" })).toBe("?length=short")
    expect(toVideoSearchQuery({ length: "all" })).toBe("")
  })
})

describe("pickRandomTags", () => {
  const pool = ["a", "b", "c", "d", "e"]

  test("候補から数だけ選び、重ならない", () => {
    const tags = pickRandomTags(pool, 3, { random: () => 0.5 })
    expect(tags).toHaveLength(3)
    expect(new Set(tags).size).toBe(3)
    for (const tag of tags) expect(pool).toContain(tag)
  })

  test("選んでいるタグは先頭に残す", () => {
    const tags = pickRandomTags(pool, 3, { selected: "d", random: () => 0.1 })
    expect(tags[0]).toBe("d")
    expect(tags).toHaveLength(3)
    expect(tags.filter((tag) => tag === "d")).toHaveLength(1)
  })

  test("乱数で並びが変わる", () => {
    const first = pickRandomTags(pool, 5, { random: () => 0 })
    const second = pickRandomTags(pool, 5, { random: () => 0.99 })
    expect(first).not.toEqual(second)
  })
})

describe("isAllAgesEntryTag", () => {
  test("きわどい語のタグは全年齢の入口に並べない", () => {
    expect(isAllAgesEntryTag("乳暖簾")).toBe(false)
    expect(isAllAgesEntryTag("巨乳")).toBe(false)
    expect(isAllAgesEntryTag("Sexy")).toBe(false)
    expect(isAllAgesEntryTag("クリスマス")).toBe(true)
    expect(isAllAgesEntryTag("クマ娘")).toBe(true)
  })
})
