import { beforeAll, describe, expect, test } from "bun:test"
import { config, META } from "~/config"
import { createThemeDayMeta, createThemeMonthMeta } from "~/utils/theme-meta"
import { loadLinguiCatalogForTest } from "../../../scripts/test/load-lingui-catalog"

type MetaTags = ReturnType<typeof createThemeDayMeta>

const titleOf = (tags: MetaTags) => tags.find((tag) => "title" in tag)?.title
const contentOf = (tags: MetaTags, key: string) =>
  tags.find(
    (tag) =>
      ("name" in tag && tag.name === key) ||
      ("property" in tag && tag.property === key),
  )?.content

const day = {
  year: 2026,
  month: 12,
  day: 1,
  theme: { title: "冬服", enTitle: "Winter clothes", titleTranslations: [] },
  worksCount: 1234,
  page: 0,
  imageUrl: "https://example.com/work.webp",
  isSensitive: false,
  fallback: META.THEMES,
}

describe("お題の日・月のページの meta", () => {
  beforeAll(() => {
    loadLinguiCatalogForTest("en")
  })

  test("日のページはお題の名前と日付", () => {
    const tags = createThemeDayMeta({ ...day, lang: undefined })
    expect(titleOf(tags)).toBe(
      "お題「冬服」のAIイラスト（2026年12月1日） - Aipictors",
    )
    expect(contentOf(tags, "description")).toStartWith(
      "2026年12月1日のお題「冬服」に投稿されたAIイラスト1,234件。",
    )
    expect(contentOf(tags, "og:image")).toBe("https://example.com/work.webp")
  })

  test("英語は英語のお題の名前", () => {
    const tags = createThemeDayMeta({ ...day, lang: "en" })
    expect(titleOf(tags)).toBe(
      'AI art for the daily theme "Winter clothes" (December 1, 2026) - Aipictors',
    )
  })

  test("その言語で出せるお題の名前がなければお題の一覧の文", () => {
    const tags = createThemeDayMeta({
      ...day,
      lang: "en",
      theme: { title: "冬服", enTitle: null, titleTranslations: [] },
    })
    expect(titleOf(tags)).toBe("Themes - Aipictors")
  })

  test("R18 は既定の画像", () => {
    const tags = createThemeDayMeta({
      ...day,
      lang: undefined,
      isSensitive: true,
      fallback: META.SENSITIVE_THEMES,
    })
    expect(titleOf(tags)).toStartWith("R18お題「冬服」")
    expect(contentOf(tags, "og:image")).toBe(config.defaultOgpImageUrl)
  })

  test("月のページ", () => {
    const tags = createThemeMonthMeta({
      lang: undefined,
      year: 2026,
      month: 12,
      page: 1,
      isSensitive: false,
    })
    expect(titleOf(tags)).toBe(
      "2026年12月のお題一覧・AIイラスト（2ページ目） - Aipictors",
    )
  })
})
