import type { SupportedLocale } from "~/lib/i18n/locales"
import type {
  GuideCategory,
  GuideSlug,
} from "~/lib/guides/guide-summaries"

/**
 * 解説記事の本文のブロック。image・compare の image は作例の id（guide-showcase.json）
 */
export type GuideBlock =
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "code"; text: string; caption?: string }
  | { type: "tip"; text: string }
  | { type: "links"; title?: string; items: { label: string; to: string }[] }
  | { type: "image"; image: string; alt: string; caption?: string }
  | {
      /** 機能の紹介（画面写真か作例・説明・そのページへのリンク） */
      type: "feature"
      image: string
      alt: string
      title: string
      text: string
      /** 使えるプラン（例: 無料・ライトから）。金額は書かない */
      badge?: string
      to: string
      linkLabel: string
    }
  /** プランごとの料金と枚数の表（金額は見ている人の国に合わせて部品が出す） */
  | { type: "plans" }
  | {
      type: "compare"
      title?: string
      caption?: string
      items: { image: string; label: string; alt: string }[]
    }

/** 1 つの言語の記事の文（日本語・英語・ほかの言語で同じ形） */
export type GuideArticleText = {
  title: string
  description: string
  /** 一覧・関連記事のカードの文 */
  summaryTitle: string
  summaryDescription: string
  /** 冒頭のカバー画像の alt */
  coverAlt: string
  updatedAt: string
  blocks: GuideBlock[]
}

/** 1 つの言語の、一覧のページの文と記事 */
export type GuideLocaleText = {
  index: { title: string; heading: string; description: string }
  articles: Partial<Record<GuideSlug, GuideArticleText>>
}

/** 一覧・関連記事に出すカード */
export type GuideCard = {
  slug: GuideSlug
  locale: SupportedLocale
  title: string
  description: string
  category: GuideCategory
  cover: string
  readingMinutes: number
}

/** ページに出す 1 つの言語の記事（loader が言語を選んで返す） */
export type GuideArticleContent = {
  slug: GuideSlug
  locale: SupportedLocale
  title: string
  description: string
  publishedAt: string
  updatedAt: string
  category: GuideCategory
  cover: string
  coverAlt: string
  readingMinutes: number
  blocks: GuideBlock[]
}
