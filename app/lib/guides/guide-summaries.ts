import { LOCALES, type SupportedLocale } from "~/lib/i18n/locales"

/**
 * 解説記事（/guides）の一覧。本文は guide-articles.ts（記事のページだけが読み込む）
 * 呪文まとめなど、ほかのページから記事へリンクするときはこの一覧を使う
 */
export const GUIDE_SLUGS = [
  "features",
  "prompt-basics",
  "negative-prompt",
  "choose-model",
  "character-prompts",
  "danbooru-tags",
  "generate-and-post",
  "enjoy-together",
] as const

export type GuideSlug = (typeof GUIDE_SLUGS)[number]

export type GuideCategory = "basics" | "technique" | "aipictors"

export type GuideSummary = {
  slug: GuideSlug
  /** 日本語の一覧の文（呪文まとめなど、日本語のページから記事へ案内するときに使う） */
  title: string
  description: string
  category: GuideCategory
  /** カバー画像の作例の id（guide-showcase.json） */
  cover: string
}

export const GUIDE_SUMMARIES: readonly GuideSummary[] = [
  {
    slug: "features",
    category: "aipictors",
    cover: "ft-cover",
    title: "Aipictorsでできること（機能と料金のまとめ）",
    description:
      "無料の画像生成・3Dスタジオ・LoRAの学習・動画生成・コミュニティと、プランごとの料金",
  },
  {
    slug: "prompt-basics",
    category: "basics",
    cover: "pb-cover",
    title: "AIイラストの呪文（プロンプト）の書き方",
    description:
      "語の並べ方・強調・品質の指定など、最初に知っておきたい基本と例",
  },
  {
    slug: "negative-prompt",
    category: "basics",
    cover: "np-cover",
    title: "ネガティブプロンプトの使い方",
    description: "描いてほしくないものを外す指定。よく使う語と入れすぎの注意点",
  },
  {
    slug: "choose-model",
    category: "basics",
    cover: "cm-cover",
    title: "AIイラストのモデルの選び方",
    description: "アニメ調・リアル・背景など、描きたいものに合うモデルの探し方",
  },
  {
    slug: "character-prompts",
    category: "technique",
    cover: "cp-cover",
    title: "キャラクターを安定して描く呪文のコツ",
    description: "名前・髪型・衣装の書き方と、同じキャラクターを続けて描く工夫",
  },
  {
    slug: "danbooru-tags",
    category: "technique",
    cover: "dt-cover",
    title: "Danbooru タグ一覧｜AIイラストの呪文をカテゴリ別に",
    description:
      "髪型・表情・服装・構図など、よく効くタグをカテゴリ別にまとめた一覧",
  },
  {
    slug: "generate-and-post",
    category: "aipictors",
    cover: "gp-cover",
    title: "Aipictorsで生成して投稿するまで",
    description: "無料の生成から、呪文つきで作品を投稿するまでの手順",
  },
  {
    slug: "enjoy-together",
    category: "aipictors",
    cover: "et-cover",
    title: "みんなが楽しく使うための、AIイラストの豆知識",
    description:
      "思わぬトラブルを避けるために知っておくと安心なことと、生成で防ぐコツ",
  },
]

const ALL_LOCALES: readonly SupportedLocale[] = LOCALES.map(
  (locale) => locale.code,
)

/**
 * 記事ごとの、本文のある言語（日本語は全部。ほかの言語は app/lib/guides/i18n/ の訳）。
 * 本文のある言語の URL は検索に載せ、canonical は自分、hreflang は本文のある言語どうし（app/utils/locale-path.ts）。
 * 本文のない言語の URL は英語（なければ日本語）の本文を出して canonical をそちらに向ける。
 * 訳を足したらここも足す（テストで本文と食い違わないか確かめる）
 */
export const GUIDE_LOCALES: Record<GuideSlug, readonly SupportedLocale[]> = {
  features: ALL_LOCALES,
  "prompt-basics": ALL_LOCALES,
  "negative-prompt": ALL_LOCALES,
  "choose-model": ALL_LOCALES,
  "character-prompts": ALL_LOCALES,
  "danbooru-tags": ALL_LOCALES,
  "generate-and-post": ALL_LOCALES,
  "enjoy-together": ALL_LOCALES,
}

export const isGuideSlug = (slug: string): slug is GuideSlug =>
  GUIDE_SLUGS.some((item) => item === slug)

/** 記事（slug を省くと一覧）の本文のある言語。一覧はどれかの記事の本文がある言語 */
export const getGuideLocales = (slug?: string): readonly SupportedLocale[] => {
  if (slug === undefined) {
    return ALL_LOCALES.filter((locale) =>
      GUIDE_SLUGS.some((item) => GUIDE_LOCALES[item].includes(locale)),
    )
  }
  return isGuideSlug(slug) ? GUIDE_LOCALES[slug] : []
}

/**
 * 本文を出す言語。その言語の本文がなければ英語、英語もなければ日本語
 */
export const resolveGuideLocale = (
  locale: SupportedLocale,
  slug?: string,
): SupportedLocale => {
  const locales = getGuideLocales(slug)
  if (locales.includes(locale)) return locale
  if (locales.includes("en")) return "en"
  return "ja"
}
