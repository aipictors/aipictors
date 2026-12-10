import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { GuideArticleView } from "~/components/guides/guide-article-view"
import { config, META } from "~/config"
import {
  findGuideArticle,
  toGuideArticleContent,
} from "~/lib/guides/guide-articles"
import { seoHubHeaders } from "~/lib/seo-hubs/seo-hub-route"
import { createMeta } from "~/utils/create-meta"
import {
  DEFAULT_LOCALE,
  INTERNATIONAL_LOCALE,
  toLocaleFromLang,
  usesEnglishContent,
} from "~/lib/i18n/locales"

/**
 * 解説記事。本文はコードの中（app/lib/guides/guide-articles.ts）にあり、API は読まない
 * 英語版のある記事は、日本語以外の URL で英語の本文を出す（canonical・hreflang は app/utils/locale-path.ts）
 */
export async function loader(props: LoaderFunctionArgs) {
  const article = findGuideArticle(props.params.slug ?? "")
  if (!article) throw new Response(null, { status: 404 })
  return {
    article: toGuideArticleContent(
      article,
      usesEnglishContent(props.params.lang),
    ),
  }
}

export const headers = seoHubHeaders

export const meta: MetaFunction<typeof loader> = (props) => {
  const article = props.data?.article
  if (!article) {
    return [
      { title: "404 - Aipictors" },
      { name: "robots", content: "noindex" },
    ]
  }
  const locale = toLocaleFromLang(props.params.lang)
  // 英語版のない記事: /en などは canonical を日本語の URL にし、検索には日本語の URL を載せる。
  // 英語版のある記事: 日本語と英語の URL を載せる。ほかの言語の URL は英語の本文で、canonical は英語の URL
  const isIndex =
    article.lang === "en"
      ? locale === INTERNATIONAL_LOCALE
      : locale === DEFAULT_LOCALE
  return [
    ...createMeta(
      { ...META.TAGS, isIndex },
      {
        title: article.title,
        enTitle: article.title,
        description: article.description,
        enDescription: article.description,
        url: config.defaultOgpImageUrl,
      },
      article.lang === "en" ? INTERNATIONAL_LOCALE : DEFAULT_LOCALE,
    ),
    { property: "article:published_time", content: article.publishedAt },
    { property: "article:modified_time", content: article.updatedAt },
  ]
}

export default function GuidePage() {
  const { article } = useLoaderData<typeof loader>()
  return <GuideArticleView key={article.slug} article={article} />
}
