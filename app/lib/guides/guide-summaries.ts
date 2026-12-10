/**
 * 解説記事（/guides）の一覧。本文は guide-articles.ts（記事のページだけが読み込む）
 * 呪文まとめなど、ほかのページから記事へリンクするときはこの一覧を使う
 */
export const GUIDE_SLUGS = [
  "prompt-basics",
  "negative-prompt",
  "choose-model",
  "character-prompts",
  "danbooru-tags",
  "generate-and-post",
  "enjoy-together",
] as const

export type GuideSlug = (typeof GUIDE_SLUGS)[number]

export type GuideSummary = {
  slug: GuideSlug
  title: string
  description: string
  /**
   * 英語版の一覧の文。英語版の本文（guide-articles.ts の en）がある記事だけ持つ。
   * これがある記事は /en/guides/:slug を検索に載せる（app/utils/locale-path.ts）
   */
  en?: { title: string; description: string }
}

export const GUIDE_SUMMARIES: readonly GuideSummary[] = [
  {
    slug: "prompt-basics",
    title: "AIイラストの呪文（プロンプト）の書き方",
    description:
      "語の並べ方・強調・品質の指定など、最初に知っておきたい基本と例",
    en: {
      title: "How to Write Anime AI Art Prompts",
      description:
        "Tag order, weights, quality tags and examples for Stable Diffusion anime models",
    },
  },
  {
    slug: "negative-prompt",
    title: "ネガティブプロンプトの使い方",
    description: "描いてほしくないものを外す指定。よく使う語と入れすぎの注意点",
    en: {
      title: "Negative Prompts for Anime, SDXL and Illustrious",
      description:
        "Ready-to-copy negative prompt lists and how to avoid overdoing them",
    },
  },
  {
    slug: "choose-model",
    title: "AIイラストのモデルの選び方",
    description: "アニメ調・リアル・背景など、描きたいものに合うモデルの探し方",
    en: {
      title: "Best Anime Models for Stable Diffusion: How to Choose",
      description:
        "SD1.5, SDXL, Illustrious, FLUX and Gemini compared by what you want to draw",
    },
  },
  {
    slug: "character-prompts",
    title: "キャラクターを安定して描く呪文のコツ",
    description: "名前・髪型・衣装の書き方と、同じキャラクターを続けて描く工夫",
    en: {
      title: "Consistent Character Prompts for AI Art",
      description:
        "Keep the same face, hair and outfit across images with a fixed character prompt",
    },
  },
  {
    slug: "danbooru-tags",
    title: "Danbooru タグ一覧｜AIイラストの呪文をカテゴリ別に",
    description:
      "髪型・表情・服装・構図など、よく効くタグをカテゴリ別にまとめた一覧",
    en: {
      title: "Danbooru Tags for AI Art: Prompt Tag List by Category",
      description:
        "Hair, eyes, outfits, poses, backgrounds, lighting and negative tags that work in anime models",
    },
  },
  {
    slug: "generate-and-post",
    title: "Aipictorsで生成して投稿するまで",
    description: "無料の生成から、呪文つきで作品を投稿するまでの手順",
  },
  {
    slug: "enjoy-together",
    title: "みんなが楽しく使うための、AIイラストの豆知識",
    description:
      "思わぬトラブルを避けるために知っておくと安心なことと、生成で防ぐコツ",
  },
]

/** 英語版のある記事の slug */
export const ENGLISH_GUIDE_SLUGS: readonly GuideSlug[] = GUIDE_SUMMARIES.filter(
  (guide) => guide.en !== undefined,
).map((guide) => guide.slug)

export const hasEnglishGuide = (slug: string) =>
  ENGLISH_GUIDE_SLUGS.some((item) => item === slug)

/** 一覧（/guides、/en/guides）の title・見出し・説明 */
export const GUIDES_INDEX_TEXT = {
  ja: {
    title: "AIイラストの作り方ガイド｜呪文・モデル・投稿のしかた",
    heading: "AIイラストの作り方ガイド",
    description:
      "AIイラストの呪文（プロンプト）の書き方、ネガティブプロンプト、モデルの選び方、キャラクターを安定させるコツ、Aipictors で生成して投稿する手順をまとめた解説記事です。",
  },
  en: {
    title: "AI Art Guides: Anime Prompts, Danbooru Tags and Models",
    heading: "AI Art Guides",
    description:
      "Free guides to making anime AI art: how to write prompts, negative prompts, Danbooru tags by category, choosing a Stable Diffusion model and keeping characters consistent.",
  },
} as const
