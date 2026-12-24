import { getLinguiI18n, getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { msg } from "@lingui/core/macro"
import {
  type HeadersFunction,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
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
import { OwnWorkNotFoundPage } from "~/components/work/own-work-not-found-page"
import { config, META } from "~/config"
import { ParamsError } from "~/errors/params-error"
import { isLatinOnly, useContentText } from "~/hooks/use-content-text"
import { loaderClient } from "~/lib/loader-client"
import { setSsrOnlyData } from "~/lib/ssr-only-data"
import { trimTitleTranslations } from "~/utils/trim-title-translations"
import { homeAwardWorksQuery } from "~/routes/($lang)._main._index/components/home-award-works"
import { HomeNewCommentsFragment } from "~/routes/($lang)._main._index/components/home-new-comments"
import { workArticleFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-article"
import { CommentListItemFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-comment-list"
import { WorkContainer } from "~/routes/($lang)._main.posts.$post._index/components/work-container"
import {
  buildLocalizedWorkMetaDescription,
  buildWorkMetaDescription,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-meta-description"
import {
  toWorkDiscoveryTarget,
  trimDiscoveryTranslations,
  WORK_DISCOVERY_SSR_KEY,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"
import { fetchWorkDiscovery } from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery.server"
import { WORK_COMMENTS_SSR_KEY } from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr"
import { fetchSsrWorkComments } from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr.server"
import { WORK_MARKDOWN_SSR_KEY } from "~/routes/($lang)._main.posts.$post._index/utils/work-markdown-ssr"
import { fetchSsrWorkMarkdownHtml } from "~/routes/($lang)._main.posts.$post._index/utils/work-markdown-ssr.server"
import { redirectToWorkRatingPath } from "~/utils/work-rating-redirect"
import { createMeta } from "~/utils/create-meta"
import { getIndexedWorkLocales } from "~/utils/content-locale-index"
import { withWorkRobots } from "~/utils/english-work-robots"
import { getJstDate } from "~/utils/jst-date"
import {
  applyWorkLocalization,
  fetchWorkLocalization,
  hasWorkLocalization,
  parseAcceptLanguage,
  pickWorkLanguage,
} from "~/utils/work-localization"
import {
  DEFAULT_LOCALE,
  INTERNATIONAL_LOCALE,
  LOCALES,
  toLocaleFromLang,
  usesEnglishContent,
} from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

const PUBLIC_POST_CACHE_CONTROL =
  "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400"

/** 下の一覧（おすすめなど）が取れなかったときは、配信のキャッシュを短くして早めに取り直す */
const PARTIAL_POST_CACHE_CONTROL =
  "public, max-age=0, s-maxage=300, stale-while-revalidate=600"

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
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  // 作品番号か UUID 以外（/posts/null など）は 404（そのまま問い合わせると API のエラーで 500 になっていた）
  if (
    props.params.post === undefined ||
    !/^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(
      props.params.post,
    )
  ) {
    throw new Response(null, { status: 404 })
  }

  // 投稿した直後は API のキャッシュとレプリカを使わない（できたばかりの作品が見つからないことがないように）
  const isFreshRead = /(?:^|;\s*)aip_fresh=1(?:;|$)/.test(
    props.request.headers.get("cookie") ?? "",
  )

  const workResp = await loaderClient.query({
    query: workQuery,
    variables: {
      id: props.params.post,
      // 検索に載せる言語版を決めるため、タイトルの訳は全言語の分を取る（画面に使う訳は今の言語と英語だけ）
      indexLocales: LOCALES.map((locale) => locale.code).filter(
        (code) => code !== DEFAULT_LOCALE,
      ),
    },
    context: {
      headers: {
        ...(isFreshRead && { "x-aipictors-fresh": "1" }),
        // ページの読み込みでは閲覧数を数えない（ログイン状態がわからず投稿者本人でも数えてしまうため。
        // 閲覧数はブラウザで投稿者以外のときだけ数える: hooks/use-count-work-view.ts）
        "x-aipictors-no-view": "1",
      },
    },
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

  // センシティブな作品の場合は/r/にリダイレクト
  if (
    workResp.data.work.rating === "R18" ||
    workResp.data.work.rating === "R18G"
  ) {
    return redirectToWorkRatingPath(props.params.lang, true, props.params.post)
  }

  // 多言語の作品は、見る人の言語の画像・タイトル・説明にする（app/utils/work-localization.ts）。
  // ブラウザの言語で中身が変わるので、配信のキャッシュには置かない
  // 下の一覧（おすすめ・前日ランキング・同じお題）は多言語の画像の取得と並べて取る
  const discoveryTarget = toWorkDiscoveryTarget(workResp.data.work)
  const [localization, discoveryResult, ssrComments, ssrMarkdownHtml] =
    await Promise.all([
      hasWorkLocalization(workResp.data.work)
        ? fetchWorkLocalization(workResp.data.work.id)
        : null,
      fetchWorkDiscovery(discoveryTarget),
      fetchSsrWorkComments(workResp.data.work),
      fetchSsrWorkMarkdownHtml(workResp.data.work),
    ])
  const { indexTitleTranslations, ...fetchedWork } = workResp.data.work
  const work = localization
    ? applyWorkLocalization(
        fetchedWork,
        localization,
        pickWorkLanguage(
          localization,
          toLocaleFromLang(props.params.lang),
          parseAcceptLanguage(props.request.headers.get("accept-language")),
        ),
      )
    : fetchedWork

  // タイトルの訳がある言語版だけ検索に載せる（app/utils/content-locale-index.ts）。root の hreflang もこの言語だけ
  const indexedLocales = getIndexedWorkLocales({
    ...fetchedWork,
    titleTranslations: indexTitleTranslations,
  })
  const isIndexedLocale = indexedLocales.includes(
    toLocaleFromLang(props.params.lang),
  )

  // 一覧の作品の題名の訳は、この画面の言語と英語の分だけ HTML に載せる（キャッシュには全言語分を持つ）
  const pageLocale = toLocaleFromLang(props.params.lang)
  const trimmedDiscovery = trimDiscoveryTranslations(
    discoveryResult.discovery,
    pageLocale,
  )
  const trimmedWork = work.user
    ? {
        ...work,
        user: {
          ...work.user,
          works: trimTitleTranslations(work.user.works, pageLocale),
        },
      }
    : work

  // 下の一覧は最初の HTML の描画にだけ渡し、ページに埋め込むデータには入れない（app/lib/ssr-only-data.tsx）。
  // ブラウザは hydration で HTML をそのまま残し、discoveryTarget で一覧を取り直す
  setSsrOnlyData(props.context, WORK_DISCOVERY_SSR_KEY, trimmedDiscovery)
  // コメントも最初の HTML にだけ描く（ブラウザで届くまで残す。components/work-container.tsx）
  if (ssrComments)
    setSsrOnlyData(props.context, WORK_COMMENTS_SSR_KEY, ssrComments)
  // 小説・コラムの本文も最初の HTML にだけ描く（components/work-markdown-view.tsx）
  if (ssrMarkdownHtml) {
    setSsrOnlyData(props.context, WORK_MARKDOWN_SSR_KEY, ssrMarkdownHtml)
  }

  return json(
    {
      post: props.params.post,
      work: trimmedWork,
      discoveryTarget,
      indexedLocales,
    },
    {
      headers: {
        // 一部が欠けた内容はキャッシュしない
        "Cache-Control": workResp.errors?.length
          ? "no-store"
          : localization
            ? "private, max-age=0"
            : discoveryResult.isComplete
              ? PUBLIC_POST_CACHE_CONTROL
              : PARTIAL_POST_CACHE_CONTROL,
        // 訳のない言語版は検索に載せない（app/utils/english-work-robots.ts）
        ...(!isIndexedLocale && { "X-Robots-Tag": "noindex" }),
      },
    },
  )
}

export const meta: MetaFunction = (props) => {
  const fallbackTitle = getLinguiI18nForLang(props.params.lang)._(
    msg({ message: "Aipictorsの作品ページ", context: "meta" }),
  )

  if (!props.data) {
    return [{ title: fallbackTitle }]
  }

  if (
    typeof props.data !== "object" ||
    props.data === null ||
    !("work" in props.data)
  ) {
    return [{ title: fallbackTitle }]
  }

  const work = props.data as { work: FragmentOf<typeof workArticleFragment> }
  const isIndexed =
    "indexedLocales" in props.data &&
    Array.isArray(props.data.indexedLocales) &&
    props.data.indexedLocales.includes(toLocaleFromLang(props.params.lang))

  const localePrefix = toLocalePathPrefix(toLocaleFromLang(props.params.lang))
  const baseUrl = `${config.siteURL}${localePrefix}`
  const pageUrl = `${baseUrl}/posts/${encodeURIComponent(props.params.post ?? work.work.id)}`

  const userPart = usesEnglishContent(props.params.lang)
    ? work.work.user
      ? ` - ${work.work.user?.name}`
      : ""
    : work.work.user
      ? ` - ${work.work.user?.name}の作品`
      : ""

  const metaImageUrl =
    work.work.ogpThumbnailImageUrl ||
    work.work.largeThumbnailImageURL ||
    work.work.smallThumbnailImageURL ||
    work.work.imageURL ||
    config.defaultOgpImageUrl

  // 「この作品は『モデル』で生成された『タグ』タグがついた『作者』さんのAIイラストです。」＋作者の説明
  const descriptionSource = {
    userName: work.work.user?.name ?? null,
    model: work.work.model ?? null,
    tagNames: work.work.tagNames ?? [],
    style: work.work.style ?? null,
    type: work.work.type ?? null,
    isPromptPublic:
      work.work.promptAccessType === "PUBLIC" && Boolean(work.work.prompt),
  }
  const descriptionJa = buildWorkMetaDescription(
    {
      ...descriptionSource,
      title: work.work.title,
      description: work.work.description ?? null,
    },
    "ja",
  )
  const descriptionEn = buildWorkMetaDescription(
    {
      ...descriptionSource,
      title: work.work.enTitle || work.work.title,
      description: work.work.enDescription || work.work.description || null,
    },
    "en",
  )

  // その言語の訳（API の titleTranslations）があればそれ、なければ今までどおり（日本語以外は英語の欄、それもなければ原文）
  const locale = toLocaleFromLang(props.params.lang)
  // 日本語のページでは、英語など（ラテン文字だけ）のタイトルは訳さずそのまま（画面のタイトルと同じ。~/hooks/use-content-text）
  const localizedTitle =
    (locale === DEFAULT_LOCALE && isLatinOnly(work.work.title)
      ? work.work.title
      : undefined) ??
    work.work.titleTranslations.find((item) => item.locale === locale)?.text ??
    (usesEnglishContent(props.params.lang) && work.work.enTitle.length > 0
      ? work.work.enTitle
      : work.work.title)

  // 日本語・英語以外は、その言語のタイトルと作者の説明の訳で説明文を作る
  const description =
    locale === DEFAULT_LOCALE
      ? descriptionJa
      : locale === INTERNATIONAL_LOCALE
        ? descriptionEn
        : buildLocalizedWorkMetaDescription(
            {
              ...descriptionSource,
              title: localizedTitle,
              description:
                work.work.descriptionTranslations.find(
                  (item) => item.locale === locale,
                )?.text ?? null,
            },
            getLinguiI18n(locale),
          )

  const metaTags = createMeta(
    META.POSTS,
    {
      title: `${localizedTitle}${userPart}`,
      enTitle: `${localizedTitle}${userPart}`,
      description,
      enDescription: description,
      url: metaImageUrl,
      pageUrl,
    },
    props.params.lang,
  )

  // メイン画像の先読みは、画面に合う縮小版を選べる Link ヘッダー（app/lib/image-preload-links.ts）で行う。
  // ここで原寸の URL を preload すると、縮小版とは別に原寸も読んでいた
  if (work.work.accessType !== "PUBLIC" && work.work.accessType !== "SILENT") {
    return withWorkRobots(metaTags, isIndexed)
  }
  // URL を貼るだけで埋め込みにするサービス向け（app/lib/work-embed.ts）
  return [
    ...withWorkRobots(metaTags, isIndexed),
    {
      tagName: "link",
      rel: "alternate",
      type: "application/json+oembed",
      href: `${config.siteURL}/api/oembed?url=${encodeURIComponent(`${config.siteURL}/posts/${work.work.id}`)}&format=json`,
      title: work.work.title,
    },
  ]
}

export const headers: HeadersFunction = ({ loaderHeaders }) => {
  const robots = loaderHeaders.get("X-Robots-Tag")
  return {
    "Cache-Control":
      loaderHeaders.get("Cache-Control") ?? config.cacheControl.short,
    ...(robots && { "X-Robots-Tag": robots }),
  }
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

  if (!("work" in data) || data.work === null) {
    return null
  }

  const localePrefix = toLocalePathPrefix(toLocaleFromLang(params.lang))
  const baseUrl = `${config.siteURL}${localePrefix}`
  const lang = toLocaleFromLang(params.lang)
  const pageUrl = `${baseUrl}/posts/${encodeURIComponent(data.post)}`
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

  const imageUrl =
    data.work.imageURL ||
    data.work.largeThumbnailImageURL ||
    data.work.smallThumbnailImageURL ||
    ""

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
        name: getLinguiI18n(toLocaleFromLang(lang))._(
          msg({ message: "作品", context: "meta" }),
        ),
        item: `${baseUrl}/posts`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: pageUrl,
      },
    ],
  }

  // createdAt は unix 秒
  const createdAtIso = data.work.createdAt
    ? new Date(data.work.createdAt * 1000).toISOString()
    : undefined
  const author = data.work.user?.name
    ? {
        "@type": "Person" as const,
        name: data.work.user.name,
        url: userUrl,
      }
    : undefined

  const artwork: WithContext<VisualArtwork> = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: title,
    description: description || undefined,
    url: pageUrl,
    image: imageUrl
      ? {
          "@type": "ImageObject",
          contentUrl: imageUrl,
          thumbnailUrl: data.work.largeThumbnailImageURL || undefined,
          creator: author,
          creditText: data.work.user?.name,
          copyrightNotice: data.work.user?.name
            ? `© ${data.work.user.name}`
            : undefined,
          acquireLicensePage: `${baseUrl}/terms`,
        }
      : undefined,
    thumbnailUrl: data.work.largeThumbnailImageURL || undefined,
    artMedium:
      data.work.style === "REAL" ? "AI generated photo" : "AI generated image",
    artform: "Digital art",
    dateCreated: createdAtIso,
    datePublished: createdAtIso,
    contentRating: data.work.rating ?? undefined,
    creditText: data.work.user?.name,
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "LikeAction" },
        userInteractionCount: data.work.likesCount,
      },
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "WatchAction" },
        userInteractionCount: data.work.viewsCount,
      },
      {
        "@type": "InteractionCounter",
        interactionType: { "@type": "CommentAction" },
        userInteractionCount: data.work.commentsCount,
      },
    ],
    inLanguage: lang,
    keywords: data.work.tagNames?.length
      ? data.work.tagNames.join(", ")
      : undefined,
    author,
    creator: author,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
  }

  return (
    <>
      <AppBreadcrumbScript breadcrumb={breadcrumb} />
      <AppJsonLdScript jsonLd={artwork} />
      {/* 作品ごとに作り直す。使い回すと、戻る・進むで作品が変わったときに下の一覧など同じ要素が前の作品での位置から
          動いたことになり、元の位置に戻すスクロールと重なって画面ごとずれたと数えられていた（スマホの CLS）。
          前の作品の状態（説明の高さなど）が 1 フレーム残ることもなくなる */}
      <WorkContainer
        key={data.post}
        post={data.post}
        work={data.work}
        discoveryTarget={data.discoveryTarget}
      />
    </>
  )
}

export const workCommentsQuery = graphql(
  `query WorkComments($workId: ID!) {
    work(id: $workId) {
      id
      comments(offset: 0, limit: 128) {
        ...Comment
      }
    }
  }`,
  [CommentListItemFragment],
)

const workQuery = graphql(
  `query Work($id: ID!, $indexLocales: [String!]) {
    work(id: $id) {
      ...WorkArticle
      indexTitleTranslations: titleTranslations(locales: $indexLocales) {
        locale
        text
      }
    }
  }`,
  [workArticleFragment],
)

export const newCommentsQuery = graphql(
  `query NewComments {
    newComments: newComments(
      offset: 0,
      limit: 8,
      where: {
        isSensitive: false,
        isTextOnly: true,
        ratings: [G],
      }
    ) {
      ...HomeNewComments
    }
  }`,
  [HomeNewCommentsFragment],
)
