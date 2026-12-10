import { GUIDE_PUBLISHED_AT, GUIDE_TEXT_JA } from "~/lib/guides/guide-articles"
import { GUIDE_TEXT_EN } from "~/lib/guides/guide-articles-en"
import { GUIDE_TEXT_TRANSLATED } from "~/lib/guides/i18n"
import {
  GUIDE_SLUGS,
  GUIDE_SUMMARIES,
  type GuideSlug,
  isGuideSlug,
  resolveGuideLocale,
} from "~/lib/guides/guide-summaries"
import type {
  GuideArticleContent,
  GuideArticleText,
  GuideBlock,
  GuideCard,
  GuideLocaleText,
} from "~/lib/guides/guide-types"
import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * 解説記事の本文を言語ごとにまとめて読む（loader とサイトマップだけが使う。画面の部品からは読まない）
 */
export const GUIDE_TEXT: Partial<Record<SupportedLocale, GuideLocaleText>> = {
  ja: GUIDE_TEXT_JA,
  en: GUIDE_TEXT_EN,
  ...GUIDE_TEXT_TRANSLATED,
}

/** 空白で語を区切らない言語は文字数、それ以外は語数で読む時間を見積もる */
const CHARACTER_COUNTED_LOCALES: readonly SupportedLocale[] = [
  "ja",
  "zh-Hant",
  "zh-Hans",
  "ko",
  "th",
]

const blockText = (block: GuideBlock): string => {
  switch (block.type) {
    case "h2":
    case "p":
    case "tip":
      return block.text
    case "list":
      return block.items.join(" ")
    case "image":
      return block.caption ?? ""
    case "feature":
      return [block.title, block.text].join(" ")
    case "compare":
      return [block.title, block.caption].join(" ")
    default:
      // 呪文（code）とリンクは読み飛ばすので数えない
      return ""
  }
}

/** 読む時間の目安（分） */
export const estimateReadingMinutes = (
  blocks: GuideBlock[],
  locale: SupportedLocale,
) => {
  const text = blocks.map(blockText).join(" ")
  const minutes = CHARACTER_COUNTED_LOCALES.includes(locale)
    ? text.replace(/\s/g, "").length / 500
    : text.split(/\s+/).filter(Boolean).length / 220
  // 作例の画像を見る時間も少し足す
  const images = blocks.filter(
    (block) =>
      block.type === "image" ||
      block.type === "compare" ||
      block.type === "feature",
  ).length
  return Math.max(1, Math.round(minutes + images * 0.3))
}

const findText = (
  slug: GuideSlug,
  locale: SupportedLocale,
): { locale: SupportedLocale; text: GuideArticleText } => {
  const resolved = resolveGuideLocale(locale, slug)
  const text =
    GUIDE_TEXT[resolved]?.articles[slug] ?? GUIDE_TEXT_JA.articles[slug]
  if (!text) throw new Error(`guide text not found: ${slug}`)
  return { locale: GUIDE_TEXT[resolved]?.articles[slug] ? resolved : "ja", text }
}

const summaryOf = (slug: GuideSlug) => {
  const summary = GUIDE_SUMMARIES.find((item) => item.slug === slug)
  if (!summary) throw new Error(`guide summary not found: ${slug}`)
  return summary
}

/**
 * ページに出す記事。その言語の本文がなければ英語、英語もなければ日本語
 */
export const getGuideArticle = (
  slug: string,
  locale: SupportedLocale,
): GuideArticleContent | null => {
  if (!isGuideSlug(slug)) return null
  const found = findText(slug, locale)
  const summary = summaryOf(slug)
  return {
    slug,
    locale: found.locale,
    title: found.text.title,
    description: found.text.description,
    publishedAt: GUIDE_PUBLISHED_AT[slug],
    updatedAt: found.text.updatedAt,
    category: summary.category,
    cover: summary.cover,
    coverAlt: found.text.coverAlt,
    readingMinutes: estimateReadingMinutes(found.text.blocks, found.locale),
    blocks: found.text.blocks,
  }
}

/** 一覧・関連記事のカード（記事ごとに、その言語の本文がなければ英語か日本語） */
export const listGuideCards = (locale: SupportedLocale): GuideCard[] =>
  GUIDE_SLUGS.map((slug) => {
    const found = findText(slug, locale)
    const summary = summaryOf(slug)
    return {
      slug,
      locale: found.locale,
      title: found.text.summaryTitle,
      description: found.text.summaryDescription,
      category: summary.category,
      cover: summary.cover,
      readingMinutes: estimateReadingMinutes(found.text.blocks, found.locale),
    }
  })

/** 一覧のページの文（その言語の本文がなければ英語か日本語） */
export const getGuidesIndexText = (locale: SupportedLocale) => {
  const resolved = resolveGuideLocale(locale)
  const text = GUIDE_TEXT[resolved] ?? GUIDE_TEXT_JA
  return { locale: GUIDE_TEXT[resolved] ? resolved : "ja", ...text.index }
}

/** 記事の更新日（サイトマップの lastmod）。どの言語でもいちばん新しい日 */
export const getGuideUpdatedAt = (slug: GuideSlug) =>
  Object.values(GUIDE_TEXT)
    .map((text) => text?.articles[slug]?.updatedAt ?? "")
    .sort()
    .at(-1) ?? GUIDE_PUBLISHED_AT[slug]
