import type { I18n } from "@lingui/core"
import { getLinguiI18n, getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData, useParams } from "@remix-run/react"
import { ClientOnly } from "remix-utils/client-only"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { config, META } from "~/config"
import {
  callUserModelsApi,
  fetchPublicUserModels,
  resolveUserModelsProxy,
} from "~/lib/server/user-models.server"
import { normalizeUserModel } from "~/lib/user-models/client"
import { baseModelLabel, kindLabel } from "~/lib/user-models/constants"
import { splitTriggerWords } from "~/lib/user-models/generation"
import type { UserModel } from "~/lib/user-models/types"
import { UserModelDetail } from "~/routes/($lang)._main.models.u.$id/components/user-model-detail"
import { createMeta } from "~/utils/create-meta"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

/**
 * 公開情報と似ているモデルをサーバーで取得する（失敗してもクライアントで再取得する）
 */
export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const id = params.id ?? ""
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    throw new Response(null, { status: 404 })
  }

  let model: UserModel | null = null
  try {
    const resolved = await resolveUserModelsProxy({
      request: new Request(request.url),
      context,
      requireViewer: false,
    })
    if (resolved.ok) {
      const response = await callUserModelsApi({
        proxy: resolved.value,
        path: `/internal/user-models/${id}`,
        method: "GET",
        fallbackError: "",
      })
      // 非公開のモデルはログインした作者にしか返らない（この取得は未ログイン）。
      // 404 でもここでは返さず、画面がログインして再取得して、見つからなければ「見つかりません」を出す
      if (response.status === 404) {
        return { model: null, relatedModels: [] }
      }
      const json = (await response.json()) as { data: UserModel | null }
      model = json.data ? normalizeUserModel(json.data) : null
    }
  } catch (error) {
    if (error instanceof Response) {
      throw error
    }
  }

  // 同じ系統・種類のモデル（内部リンクと回遊のため）
  const related = model
    ? await fetchPublicUserModels(context, {
        sort: "popular",
        kind: model.kind,
        baseModel: model.baseModel,
        limit: 13,
      })
    : { models: [] }

  return {
    model,
    relatedModels: related.models
      .filter((item) => item.id !== id)
      .slice(0, 12)
      .map(normalizeUserModel),
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control":
    "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
})

const isSensitiveRating = (rating: string) =>
  rating === "R18" || rating === "R18G"

/**
 * 検索結果の説明文（説明が短いモデルでも内容が伝わるように種類・系統・トリガーワードを入れる）
 */
const toModelDescription = (model: UserModel, i18n: I18n) => {
  const triggerWords = splitTriggerWords(model.triggerWords).slice(0, 5)
  const name = model.name
  const baseModel = baseModelLabel(model.baseModel, i18n)
  const kind = kindLabel(model.kind)
  const words = triggerWords.join(", ")
  const parts = [
    i18n._(msg`${name}は${baseModel}向けの${kind}です。`),
    triggerWords.length > 0 ? i18n._(msg`トリガーワード: ${words}。`) : "",
    model.description
      ? model.description.replace(/\s+/g, " ").slice(0, 80)
      : "",
    i18n._(msg`Aipictors の画像生成でそのまま使えます。`),
  ]
  return parts.filter(Boolean).join(" ")
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const model = props.data?.model
  const i18n = getLinguiI18nForLang(props.params.lang)
  if (!model) {
    return createMeta(
      { ...META.USER_MODEL, isIndex: false },
      {
        title: i18n._(msg({ message: "モデル", context: "meta" })),
        description: i18n._(msg`Aipictors のみんなのモデル`),
        url: "",
      },
      props.params.lang,
    )
  }
  const modelName = model.name
  const modelKind = kindLabel(model.kind)
  const modelBaseModel = baseModelLabel(model.baseModel, i18n)
  return createMeta(
    {
      ...META.USER_MODEL,
      // 公開中の全年齢・R15 のモデルだけ検索結果に出す
      isIndex: model.status === "READY" && !isSensitiveRating(model.rating),
    },
    {
      title: i18n._(msg`${modelName}（${modelKind}・${modelBaseModel}）`),
      description: toModelDescription(model, i18n),
      // R-18 のモデルのサムネイルは SNS の共有画像に出さない
      url: isSensitiveRating(model.rating)
        ? config.defaultOgpImageUrl
        : (model.thumbnailUrl ?? config.defaultOgpImageUrl),
    },
    props.params.lang,
  )
}

export default function UserModelPage() {
  const data = useLoaderData<typeof loader>()
  const params = useParams()
  const model = data.model

  if (!model) {
    return (
      <ClientOnly fallback={<div className="min-h-screen" />}>
        {() => (
          <UserModelDetail
            key={params.id}
            id={params.id ?? ""}
            initialModel={null}
          />
        )}
      </ClientOnly>
    )
  }

  const lang = toLocaleFromLang(params.lang)
  const i18n = getLinguiI18n(lang)
  const homeUrl = `${config.siteURL}${toLocalePathPrefix(lang)}`
  const pageUrl = `${homeUrl}/models/u/${model.id}`
  const images = [model.thumbnailUrl, ...model.sampleImageUrls].filter(
    (url): url is string => typeof url === "string" && url.length > 0,
  )

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": pageUrl,
      name: model.name,
      url: pageUrl,
      description: toModelDescription(model, i18n),
      genre: `${kindLabel(model.kind)} (${baseModelLabel(model.baseModel, i18n)})`,
      keywords: [
        kindLabel(model.kind),
        baseModelLabel(model.baseModel, i18n),
        ...model.tags,
        ...splitTriggerWords(model.triggerWords).slice(0, 10),
      ].join(", "),
      image: isSensitiveRating(model.rating) ? undefined : images.slice(0, 5),
      dateCreated: model.createdAt
        ? new Date(model.createdAt * 1000).toISOString()
        : undefined,
      dateModified: model.updatedAt
        ? new Date(model.updatedAt * 1000).toISOString()
        : undefined,
      isBasedOn: model.sourceUrl ?? undefined,
      creator: model.sourceCreator
        ? { "@type": "Person", name: model.sourceCreator }
        : model.user
          ? {
              "@type": "Person",
              name: model.user.name,
              url: `${homeUrl}/users/${model.user.login}`,
            }
          : undefined,
      contentRating: model.rating,
      interactionStatistic: {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/UseAction",
        userInteractionCount: model.useCount,
      },
      isPartOf: { "@type": "WebSite", name: "Aipictors", url: homeUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Aipictors", item: homeUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: i18n._(msg({ message: "モデル", context: "meta" })),
          item: `${homeUrl}/models`,
        },
        { "@type": "ListItem", position: 3, name: model.name, item: pageUrl },
      ],
    },
  ]

  return (
    <>
      {model.status === "READY" && !isSensitiveRating(model.rating) && (
        <AppJsonLdScript
          jsonLd={
            jsonLd as unknown as Parameters<typeof AppJsonLdScript>[0]["jsonLd"]
          }
        />
      )}
      {/* 別のモデルへ移ったとき、選んでいた画像などの状態を前のモデルから持ち越さない */}
      <UserModelDetail
        key={params.id}
        id={params.id ?? ""}
        initialModel={model}
        relatedModels={data.relatedModels}
      />
    </>
  )
}
