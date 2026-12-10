import { describe, expect, test } from "bun:test"
import {
  countCatalogTags,
  DANBOORU_TAG_CATEGORY_IDS,
} from "~/lib/guides/danbooru-tags"
import {
  findGuideArticle,
  GUIDE_ARTICLES,
  toGuideArticleContent,
} from "~/lib/guides/guide-articles"
import {
  ENGLISH_GUIDE_SLUGS,
  GUIDE_SLUGS,
  GUIDE_SUMMARIES,
} from "~/lib/guides/guide-summaries"
import {
  NEGATIVE_KEYWORD_CATEGORIES,
  PROMPT_KEYWORD_CATEGORIES,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"

const ALL_CATEGORIES = [
  ...PROMPT_KEYWORD_CATEGORIES,
  ...NEGATIVE_KEYWORD_CATEGORIES,
]

describe("解説記事", () => {
  test("一覧と本文の記事が同じ", () => {
    expect(GUIDE_SUMMARIES.map((guide) => guide.slug)).toEqual([...GUIDE_SLUGS])
    expect(GUIDE_ARTICLES.map((article) => article.slug).sort()).toEqual(
      [...GUIDE_SLUGS].sort(),
    )
  })

  test("一覧の英語の文と本文の英語版は同じ記事にだけある", () => {
    for (const article of GUIDE_ARTICLES) {
      expect(article.en !== undefined).toBe(
        ENGLISH_GUIDE_SLUGS.includes(article.slug),
      )
    }
    expect(ENGLISH_GUIDE_SLUGS).toEqual([
      "prompt-basics",
      "negative-prompt",
      "choose-model",
      "character-prompts",
      "danbooru-tags",
    ])
  })

  test("英語の本文に日本語の文が混ざらない（リンク先の URL は除く）", () => {
    for (const article of GUIDE_ARTICLES) {
      if (!article.en) continue
      const texts = [
        article.en.title,
        article.en.description,
        ...article.en.blocks.flatMap((block) => {
          switch (block.type) {
            case "list":
              return block.items
            case "links":
              return [
                block.title ?? "",
                ...block.items.map((item) => item.label),
              ]
            case "code":
              return [block.text, block.caption ?? ""]
            default:
              return [block.text]
          }
        }),
      ]
      for (const text of texts) {
        expect(text).not.toMatch(/[぀-ヿ一-鿿]/)
      }
    }
  })

  test("言語を選ぶ: 英語版がなければ日本語のまま", () => {
    const withEn = findGuideArticle("prompt-basics")
    const jaOnly = findGuideArticle("generate-and-post")
    if (!withEn || !jaOnly) throw new Error("article not found")
    expect(toGuideArticleContent(withEn, true).lang).toBe("en")
    expect(toGuideArticleContent(withEn, false).lang).toBe("ja")
    expect(toGuideArticleContent(jaOnly, true).lang).toBe("ja")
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
    const article = findGuideArticle("danbooru-tags")
    if (!article?.en) throw new Error("article not found")
    const codes = article.en.blocks.flatMap((block) =>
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
