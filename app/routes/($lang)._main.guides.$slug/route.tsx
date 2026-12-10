import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { GuideArticleView } from "~/components/guides/guide-article-view"
import { config, META } from "~/config"
import {
  getGuideArticle,
  getGuidesIndexText,
  listGuideCards,
} from "~/lib/guides/guide-content"
import { findGuideImage, toGuideOgImageUrl } from "~/lib/guides/guide-showcase"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { seoHubHeaders } from "~/lib/seo-hubs/seo-hub-route"
import { createMeta } from "~/utils/create-meta"

/**
 * 解説記事。本文はコードの中（app/lib/guides/）にあり、API は読まない
 * その言語の版がなければ英語（なければ日本語）の本文を出す（canonical・hreflang は app/utils/locale-path.ts）
 */
export async function loader(props: LoaderFunctionArgs) {
  const locale = toLocaleFromLang(props.params.lang)
  const article = getGuideArticle(props.params.slug ?? "", locale)
  if (!article) throw new Response(null, { status: 404 })
  return {
    article,
    related: listGuideCards(locale),
    guidesHeading: getGuidesIndexText(locale).heading,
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
  const cover = findGuideImage(article.cover)
  // その言語の版がある URL だけ検索に載せる。ない言語の URL は英語か日本語の版を出し、canonical はそちら
  return [
    ...createMeta(
      { ...META.TAGS, isIndex: article.locale === locale },
      {
        title: article.title,
        enTitle: article.title,
        description: article.description,
        enDescription: article.description,
        url: cover ? toGuideOgImageUrl(cover) : config.defaultOgpImageUrl,
      },
      article.locale,
    ),
    { property: "article:published_time", content: article.publishedAt },
    { property: "article:modified_time", content: article.updatedAt },
  ]
}

export default function GuidePage() {
  const { article, related, guidesHeading } = useLoaderData<typeof loader>()
  return (
    <GuideArticleView
      key={article.slug}
      article={article}
      related={related}
      guidesHeading={guidesHeading}
    />
  )
}
