import {
  type HeadersFunction,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { setSsrOnlyData } from "~/lib/ssr-only-data"
import { WORK_COMMENTS_SSR_KEY } from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr"
import { fetchSsrWorkComments } from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr.server"
import { WORK_MARKDOWN_SSR_KEY } from "~/routes/($lang)._main.posts.$post._index/utils/work-markdown-ssr"
import { fetchSsrWorkMarkdownHtml } from "~/routes/($lang)._main.posts.$post._index/utils/work-markdown-ssr.server"
import {
  isRouteErrorResponse,
  useLoaderData,
  useParams,
  useRouteError,
} from "@remix-run/react"
import { type FragmentOf, graphql } from "gql.tada"
import type { BreadcrumbList, VisualArtwork, WithContext } from "schema-dts"
import { AppBreadcrumbScript } from "~/components/app/app-breadcrumb-script"
import { AppErrorPage } from "~/components/app/app-error-page"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { SensitiveAgeGate } from "~/components/sensitive/sensitive-age-gate"
import { SensitiveBlurToggle } from "~/components/sensitive/sensitive-blur"
import { OwnWorkNotFoundPage } from "~/components/work/own-work-not-found-page"
import { config, META } from "~/config"
import { ParamsError } from "~/errors/params-error"
import { useContentText } from "~/hooks/use-content-text"
import { loaderClient } from "~/lib/loader-client"
import {
  sensitiveWorkArticleFragment,
  type workArticleFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article"
import {
  toWorkDiscoveryTarget,
  trimDiscoveryTranslations,
  WORK_DISCOVERY_SSR_KEY,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"
import { fetchWorkDiscovery } from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery.server"
import { buildWorkMetaDescription } from "~/routes/($lang)._main.posts.$post._index/utils/work-meta-description"
import { SensitiveWorkContainer } from "~/routes/($lang)._main.r.posts.$post._index/components/sensitive-work-container"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"
import {
  isEnglishLang,
  withEnglishWorkRobots,
} from "~/utils/english-work-robots"
import {
  isIndexableSensitiveWork,
  isSuggestableSensitiveTag,
} from "~/utils/sensitive-tag-filter"
import { redirectToWorkRatingPath } from "~/utils/work-rating-redirect"
import { toLocaleFromLang, usesEnglishContent } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

/**
 * 予約投稿などで見つからないときは、持ち主なら下書き表示に移す
 */
export function ErrorBoundary() {
  const error = useRouteError()
  const params = useParams()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <OwnWorkNotFoundPage workId={params.post} />
  }

  if (isRouteErrorResponse(error)) {
    return <AppErrorPage status={error.status} message={error.data} />
  }

  return (
    <AppErrorPage
      status={500}
      message={error instanceof Error ? error.message : ""}
    />
  )
}

export function HydrateFallback() {
  return <AppLoadingPage />
}

export async function loader(props: LoaderFunctionArgs) {
  // 作品番号か UUID 以外（/posts/null など）は 404（そのまま問い合わせると API のエラーで 500 になっていた）
  if (
    props.params.post === undefined ||
    !/^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
      props.params.post,
    )
  ) {
    throw new Response(null, { status: 404 })
  }

  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  // コメント・新着コメント・受賞作品はブラウザで取る（全年齢の作品ページと同じ。
  // 以前はクローラーを含む毎回の描画で問い合わせを 4 本投げていて、WorkComments だけで API の CPU の 1 割近くを使っていた）
  const workResp = await loaderClient.query({
    query: workQuery,
    variables: {
      id: props.params.post,
    },
    // ページの読み込みでは閲覧数を数えない（全年齢の作品ページと同じ。hooks/use-count-work-view.ts）
    context: { headers: { "x-aipictors-no-view": "1" } },
  })

  if (workResp.data.work === null) {
    throw new Response(null, { status: 404 })
  }

  // 作者が取れなかった作品を「欠けたまま」出さない（読み直し・古いキャッシュに任せる）
  if (workResp.errors?.length && !workResp.data.work.user) {
    throw new Error("作品の作者を取得できませんでした")
  }

  // 非公開の場合はエラー
  if (
    workResp.data.work.accessType === "PRIVATE" ||
    workResp.data.work.accessType === "DRAFT"
  ) {
    throw new Response(null, { status: 404 })
  }

  // センシティブでない作品の場合は/postsにリダイレクト
  if (
    workResp.data.work.rating === "G" ||
    workResp.data.work.rating === "R15"
  ) {
    return redirectToWorkRatingPath(props.params.lang, false, props.params.post)
  }

  // 下の一覧（おすすめ・前日ランキング・同じお題）も最初の HTML に入れる（全年齢の作品ページと同じ）
  const discoveryTarget = toWorkDiscoveryTarget(workResp.data.work)
  const [discoveryResult, ssrComments, ssrMarkdownHtml] = await Promise.all([
    fetchWorkDiscovery(discoveryTarget),
    fetchSsrWorkComments(workResp.data.work),
    fetchSsrWorkMarkdownHtml(workResp.data.work),
  ])
  // コメントも最初の HTML にだけ描く（全年齢の作品ページと同じ）
  if (ssrComments) {
    setSsrOnlyData(props.context, WORK_COMMENTS_SSR_KEY, ssrComments)
  }
  if (ssrMarkdownHtml) {
    setSsrOnlyData(props.context, WORK_MARKDOWN_SSR_KEY, ssrMarkdownHtml)
  }

  // 下の一覧は最初の HTML の描画にだけ渡し、ページに埋め込むデータには入れない（app/lib/ssr-only-data.tsx）
  setSsrOnlyData(
    props.context,
    WORK_DISCOVERY_SSR_KEY,
    trimDiscoveryTranslations(
      discoveryResult.discovery,
      toLocaleFromLang(props.params.lang),
    ),
  )

  return json(
    {
      post: props.params.post,
      work: workResp.data.work,
      discoveryTarget,
    },
    {
      headers: {
        // 一部が欠けた内容はキャッシュしない。下の一覧だけ取れなかったときは短く
        ...(Boolean(workResp.errors?.length)
          ? { "Cache-Control": "no-store" }
          : !discoveryResult.isComplete && {
              "Cache-Control":
                "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
            }),
        // 英語の作品ページは検索に載せない（app/utils/english-work-robots.ts）
        ...(isEnglishLang(props.params.lang) && { "X-Robots-Tag": "noindex" }),
      },
    },
  )
}

export const headers: HeadersFunction = ({ loaderHeaders }) => {
  const robots = loaderHeaders.get("X-Robots-Tag")
  return {
    "Cache-Control":
      loaderHeaders.get("Cache-Control") ?? config.cacheControl.oneDay,
    ...(robots && { "X-Robots-Tag": robots }),
  }
}

export const meta: MetaFunction = (props) => {
  if (!props.data) {
    if (usesEnglishContent(props.params.lang)) {
      return [{ title: "Aipictors works page" }]
    }
    return [{ title: "Aipictorsの作品ページ" }]
  }

  const work = props.data as { work: FragmentOf<typeof workArticleFragment> }

  const localePrefix = toLocalePathPrefix(toLocaleFromLang(props.params.lang))
  const baseUrl = `${config.siteURL}${localePrefix}`
  const pageUrl = `${baseUrl}/r/posts/${encodeURIComponent(props.params.post ?? work.work.id)}`

  const isEn = usesEnglishContent(props.params.lang)
  const workTitle =
    isEn && work.work.enTitle.length > 0 ? work.work.enTitle : work.work.title
  const userName = work.work.user?.name ?? ""
  const userPart = work.work.user
    ? isEn
      ? ` - R18 AI art by ${userName}`
      : ` - ${userName}のR18 AIイラスト`
    : ""

  // R18G の作品と、未成年を連想させるタグ・タイトル・説明の作品などは検索エンジンに載せない
  const isIndex = isIndexableSensitiveWork({
    rating: work.work.rating,
    title: `${work.work.title} ${work.work.enTitle} ${work.work.description ?? ""}`,
    tagNames: work.work.tagNames,
  })

  // 「この作品は『タグ』タグがついた『作者』さんのAIイラストです。」＋作者の説明（全年齢の作品ページと同じ形）。
  // タグは一覧に出してよいものだけ
  const describableTags = work.work.tagNames.filter((tagName) =>
    isSuggestableSensitiveTag(tagName),
  )
  const ownDescription = isEn
    ? work.work.enDescription || work.work.description || ""
    : work.work.description || ""
  const description = buildWorkMetaDescription(
    {
      title: workTitle,
      userName: userName || null,
      model: null,
      tagNames: describableTags,
      style: null,
      type: work.work.type ?? null,
      isPromptPublic: work.work.promptAccessType === "PUBLIC",
      description:
        ownDescription.trim() ||
        (isEn
          ? "For people aged 18 and over."
          : "18歳以上の方向けの作品です。関連作品も見られます。"),
    },
    isEn ? "en" : "ja",
  )

  const metaTags = createSensitiveMeta(
    { ...META.POSTS, isIndex },
    {
      title: `${workTitle}${userPart}`,
      enTitle: `${workTitle}${userPart}`,
      description,
      enDescription: description,
      url: config.defaultSensitiveOgpImageUrl,
      pageUrl,
    },
    props.params.lang,
  )
  // 英語の作品ページは noindex, follow（もともと noindex の作品はそのまま）
  return withEnglishWorkRobots(metaTags, props.params.lang)
}

export default function Work() {
  const t = useContentText()
  const params = useParams()

  if (params.post === undefined) {
    throw new ParamsError()
  }

  const data = useLoaderData<typeof loader>()

  if (data === null) {
    return null
  }

  if (!data || !("post" in data) || data.post === null) {
    return null
  }

  const localePrefix = toLocalePathPrefix(toLocaleFromLang(params.lang))
  const baseUrl = `${config.siteURL}${localePrefix}`
  const lang = toLocaleFromLang(params.lang)
  const pageUrl = `${baseUrl}/r/posts/${encodeURIComponent(data.post)}`
  const userUrl = data.work.user?.login
    ? `${baseUrl}/users/${encodeURIComponent(data.work.user.login)}`
    : undefined

  const title = t.workTitle(data.work.title, data.work.enTitle, data.work)

  const descriptionRaw = t.text(
    data.work.description,
    data.work.enDescription,
    {
      translations: data.work.descriptionTranslations,
      sourceLocale: data.work.sourceLocale,
    },
  )
  const description =
    descriptionRaw.length > 300
      ? `${descriptionRaw.slice(0, 297)}...`
      : descriptionRaw

  const breadcrumb: WithContext<BreadcrumbList> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Aipictors",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "R18",
        item: `${baseUrl}/r`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: pageUrl,
      },
    ],
  }

  const artwork: WithContext<VisualArtwork> = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: title,
    description: description || undefined,
    url: pageUrl,
    image: config.defaultSensitiveOgpImageUrl,
    dateCreated: data.work.createdAt
      ? new Date(data.work.createdAt * 1000).toISOString()
      : undefined,
    inLanguage: lang,
    keywords: data.work.tagNames?.length
      ? data.work.tagNames.join(", ")
      : undefined,
    author: data.work.user?.name
      ? {
          "@type": "Person",
          name: data.work.user.name,
          url: userUrl,
        }
      : undefined,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
  }

  return (
    <>
      <AppBreadcrumbScript breadcrumb={breadcrumb} />
      <AppJsonLdScript jsonLd={artwork} />
      <SensitiveAgeGate />
      <SensitiveBlurToggle />
      {/* 作品ごとに作り直す。使い回すと、戻る・進むで作品が変わったときに下の一覧など同じ要素が前の作品での位置から
          動いたことになり、元の位置に戻すスクロールと重なって画面ごとずれたと数えられていた（スマホの CLS）。
          前の作品の状態（説明の高さなど）が 1 フレーム残ることもなくなる */}
      <SensitiveWorkContainer
        key={data.post}
        post={data.post}
        work={data.work}
        discoveryTarget={data.discoveryTarget}
      />
    </>
  )
}

const workQuery = graphql(
  `query Work($id: ID!) {
    work(id: $id) {
      ...WorkArticle
    }
  }`,
  [sensitiveWorkArticleFragment],
)
