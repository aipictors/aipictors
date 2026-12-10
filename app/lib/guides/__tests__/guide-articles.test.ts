import { describe, expect, test } from "bun:test"
import {
  countCatalogTags,
  DANBOORU_TAG_CATEGORY_IDS,
} from "~/lib/guides/danbooru-tags"
import {
  estimateReadingMinutes,
  getGuideArticle,
  GUIDE_TEXT,
  listGuideCards,
} from "~/lib/guides/guide-content"
import {
  GUIDE_LOCALES,
  GUIDE_SLUGS,
  GUIDE_SUMMARIES,
  resolveGuideLocale,
} from "~/lib/guides/guide-summaries"
import { findGuideImage } from "~/lib/guides/guide-showcase"
import type { GuideArticleText, GuideBlock } from "~/lib/guides/guide-types"
import { LOCALES, type SupportedLocale } from "~/lib/i18n/locales"
import {
  NEGATIVE_KEYWORD_CATEGORIES,
  PROMPT_KEYWORD_CATEGORIES,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"

const ALL_CATEGORIES = [
  ...PROMPT_KEYWORD_CATEGORIES,
  ...NEGATIVE_KEYWORD_CATEGORIES,
]

/** 訳す文（呪文の code とリンク先は訳さない） */
const textsOf = (article: GuideArticleText) => [
  article.title,
  article.description,
  article.summaryTitle,
  article.summaryDescription,
  article.coverAlt,
  ...article.blocks.flatMap((block): string[] => {
    switch (block.type) {
      case "list":
        return block.items
      case "links":
        return [block.title ?? "", ...block.items.map((item) => item.label)]
      case "code":
        return [block.caption ?? ""]
      case "image":
        return [block.alt, block.caption ?? ""]
      case "compare":
        return [
          block.title ?? "",
          block.caption ?? "",
          ...block.items.flatMap((item) => [item.alt]),
        ]
      case "feature":
        return [
          block.alt,
          block.title,
          block.text,
          block.badge ?? "",
          block.linkLabel,
        ]
      case "plans":
        return []
      default:
        return [block.text]
    }
  }),
]

/** 言語によらず同じはずのもの（呪文・リンク先・画像） */
const fixedPartsOf = (blocks: GuideBlock[]) =>
  blocks.map((block) => {
    switch (block.type) {
      case "code":
        return `code:${block.text}`
      case "links":
        return `links:${block.items.map((item) => item.to).join(" ")}`
      case "image":
        return `image:${block.image}`
      case "compare":
        return `compare:${block.items.map((item) => item.image).join(" ")}`
      case "feature":
        return `feature:${block.image} ${block.to}`
      default:
        return block.type
    }
  })

describe("解説記事", () => {
  test("一覧と本文の記事が同じ", () => {
    expect(GUIDE_SUMMARIES.map((guide) => guide.slug)).toEqual([...GUIDE_SLUGS])
    for (const slug of GUIDE_SLUGS) {
      expect(GUIDE_TEXT.ja?.articles[slug]).toBeDefined()
      expect(GUIDE_TEXT.en?.articles[slug]).toBeDefined()
    }
  })

  test("本文のある言語の一覧（GUIDE_LOCALES）と本文が食い違わない", () => {
    for (const slug of GUIDE_SLUGS) {
      const locales = LOCALES.map((locale) => locale.code).filter(
        (locale) => GUIDE_TEXT[locale]?.articles[slug] !== undefined,
      )
      expect([...GUIDE_LOCALES[slug]].sort()).toEqual(locales.sort())
    }
  })

  test("英語の本文に日本語の文が混ざらない（リンク先の URL は除く）", () => {
    for (const slug of GUIDE_SLUGS) {
      const article = GUIDE_TEXT.en?.articles[slug]
      if (!article) continue
      for (const text of textsOf(article)) {
        expect(text).not.toMatch(/[぀-ヿ一-鿿]/)
      }
    }
  })

  test("訳した版は、呪文・リンク先・画像が英語版と同じで、文が空でない", () => {
    for (const locale of LOCALES.map((item) => item.code)) {
      if (locale === "ja" || locale === "en") continue
      for (const slug of GUIDE_SLUGS) {
        const article = GUIDE_TEXT[locale]?.articles[slug]
        const english = GUIDE_TEXT.en?.articles[slug]
        if (!article || !english) continue
        expect(fixedPartsOf(article.blocks)).toEqual(
          fixedPartsOf(english.blocks),
        )
        for (const text of textsOf(article)) {
          expect(typeof text).toBe("string")
        }
        expect(article.title.length).toBeGreaterThan(5)
        // 日本語の文字が混ざらない（中国語は漢字を使うのでかなだけ見る）
        expect(textsOf(article).join(" ")).not.toMatch(/[぀-ヿ]/)
      }
    }
  })

  test("本文とカバーの画像はすべて guide-showcase.json にある", () => {
    for (const summary of GUIDE_SUMMARIES) {
      expect(findGuideImage(summary.cover)).not.toBeNull()
    }
    for (const text of Object.values(GUIDE_TEXT)) {
      for (const article of Object.values(text?.articles ?? {})) {
        for (const block of article?.blocks ?? []) {
          const ids =
            block.type === "image" || block.type === "feature"
              ? [block.image]
              : block.type === "compare"
                ? block.items.map((item) => item.image)
                : []
          for (const id of ids) expect(findGuideImage(id)).not.toBeNull()
        }
      }
    }
  })

  test("日本語以外の本文に金額を書かない（料金は部品が見ている人の通貨で出す）", () => {
    for (const [locale, text] of Object.entries(GUIDE_TEXT)) {
      if (locale === "ja") continue
      for (const article of Object.values(text?.articles ?? {})) {
        if (!article) continue
        expect(textsOf(article).join(" ")).not.toMatch(
          /[¥￥€£₩]|\$\s?\d|\d\s?(円|yen|USD|EUR)\b/i,
        )
      }
    }
  })

  test("言語を選ぶ: 版がなければ英語、英語もなければ日本語", () => {
    expect(resolveGuideLocale("ko", "prompt-basics")).toBe(
      GUIDE_LOCALES["prompt-basics"].includes("ko") ? "ko" : "en",
    )
    expect(resolveGuideLocale("ja", "prompt-basics")).toBe("ja")
    expect(getGuideArticle("prompt-basics", "en")?.locale).toBe("en")
    expect(getGuideArticle("no-such-guide", "en")).toBeNull()
    expect(listGuideCards("en")).toHaveLength(GUIDE_SLUGS.length)
  })

  test("読む時間の目安は 1 分以上", () => {
    for (const slug of GUIDE_SLUGS) {
      for (const locale of ["ja", "en"] satisfies SupportedLocale[]) {
        const article = getGuideArticle(slug, locale)
        expect(article?.readingMinutes ?? 0).toBeGreaterThanOrEqual(1)
      }
    }
    expect(
      estimateReadingMinutes([{ type: "p", text: "word ".repeat(440) }], "en"),
    ).toBe(2)
  })
})

describe("Danbooru タグ一覧", () => {
  test("記事が使うカテゴリはキーワード集にある", () => {
    const ids = ALL_CATEGORIES.map((category) => category.id)
    for (const id of DANBOORU_TAG_CATEGORY_IDS) {
      expect(ids).toContain(id)
    }
  })

  test("タグはキーワード集のタグ", () => {
    const tags = new Set(
      ALL_CATEGORIES.flatMap((category) =>
        category.keywords.map(([tag]) => tag),
      ),
    )
    const article = GUIDE_TEXT.en?.articles["danbooru-tags"]
    if (!article) throw new Error("article not found")
    const codes = article.blocks.flatMap((block) =>
      block.type === "code" ? [block.text] : [],
    )
    // 最初の例文以外はキーワード集のタグをそのまま並べている
    for (const code of codes.slice(1)) {
      for (const tag of code.split(", ")) {
        expect(tags.has(tag)).toBe(true)
      }
    }
    expect(countCatalogTags()).toBeGreaterThan(400)
  })
})
