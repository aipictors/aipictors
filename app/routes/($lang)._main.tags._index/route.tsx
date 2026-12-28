import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import { config, META } from "~/config"
import { createContentText } from "~/hooks/use-content-text"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { loaderClient } from "~/lib/loader-client"
import { TagsIndexView } from "~/routes/($lang)._main.tags._index/components/tags-index-view"
import { loadFanWorkTagGroups } from "~/routes/($lang)._main.tags._index/fan-work-tags.server"
import { toHotTagThumbnailUrl } from "~/routes/($lang)._main.tags._index/hot-tag-thumbnail"
import { isR18Path } from "~/utils/content-mode"
import { createMeta } from "~/utils/create-meta"
import { isFeaturableSensitiveTag } from "~/utils/sensitive-tag-filter"

export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const isSensitive = isR18Path(url.pathname)

  const [hotResp, popularResp] = await Promise.all([
    loaderClient.query({ query: hotTagsQuery, variables: {} }),
    loaderClient.query({
      query: popularTagsQuery,
      variables: { limit: 48, where: { isSensitive } },
    }),
  ])

  const hotTags = (
    isSensitive ? hotResp.data.hotSensitiveTags : hotResp.data.hotTags
  )
    .map((tag) => ({
      name: tag.name,
      enName: tag.enName ?? null,
      worksCount: tag.worksCount,
      thumbnailUrl: toHotTagThumbnailUrl(tag.firstWork, isSensitive),
    }))
    .filter((tag) => !isSensitive || isFeaturableSensitiveTag(tag.name))
    .slice(0, 12)

  const hotNames = new Set(hotTags.map((tag) => tag.name))
  const popularTags = popularResp.data.recommendedTags
    .filter((tag) => !hotNames.has(tag.tagName))
    .filter((tag) => !isSensitive || isFeaturableSensitiveTag(tag.tagName))
    .map((tag) => ({
      name: tag.tagName,
      enName: tag.enTagName ?? null,
      thumbnailUrl: tag.thumbnailUrl,
    }))

  const usedNames = new Set([
    ...hotNames,
    ...popularTags.map((tag) => tag.name),
  ])
  const commonTags = isSensitive
    ? []
    : hotResp.data.homeTags
        .filter((tag) => !usedNames.has(tag.name))
        .map((tag) => ({ name: tag.name, enName: tag.enName ?? null }))

  const fanWorkGroups = loadFanWorkTagGroups(isSensitive)

  return { isSensitive, hotTags, popularTags, commonTags, fanWorkGroups }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control":
    "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
})

export const meta: MetaFunction<typeof loader> = (props) => {
  const isSensitive = props.data?.isSensitive ?? false
  const sample = [
    ...(props.data?.hotTags ?? []).map((tag) => tag.name),
    ...(props.data?.popularTags ?? []).map((tag) => tag.name),
  ]
    .slice(0, 6)
    .join("・")
  const enSample = [
    ...(props.data?.hotTags ?? []),
    ...(props.data?.popularTags ?? []),
  ]
    .map((tag) => createContentText(true).tag(tag.name, tag.enName))
    .filter((name): name is string => name !== null)
    .slice(0, 6)
    .join(", ")
  const i18n = getLinguiI18nForLang(props.params.lang)
  return createMeta(
    { ...META.TAGS, isIndex: !isSensitive },
    {
      title: isSensitive ? "R18 のタグ一覧" : "タグ一覧・人気のタグ",
      enTitle: i18n._(
        isSensitive
          ? msg({ message: "R18 のタグ一覧", context: "meta" })
          : msg({ message: "タグ一覧・人気のタグ", context: "meta" }),
      ),
      description: `AIイラストを人気のタグ・いま増えているタグから探せます。${
        sample ? `${sample}など、` : ""
      }タグごとにAIイラスト・AI画像の一覧を見られます。`,
      enDescription: i18n._(
        !isSensitive && enSample
          ? {
              ...msg({
                message:
                  "AIイラストを人気のタグ・いま増えているタグから探せます。{sample}など、タグごとにAIイラスト・AI画像の一覧を見られます。",
                context: "meta",
              }),
              values: { sample: enSample },
            }
          : msg({
              message:
                "AIイラストを人気のタグ・いま増えているタグから探せます。タグごとにAIイラスト・AI画像の一覧を見られます。",
              context: "meta",
            }),
      ),
      url:
        props.data?.hotTags?.[0]?.thumbnailUrl ??
        props.data?.popularTags?.[0]?.thumbnailUrl ??
        config.defaultOgpImageUrl,
    },
    props.params.lang,
  )
}

export default function Tags() {
  const data = useLoaderData<typeof loader>()
  return <TagsIndexView {...data} />
}

const hotTagsQuery = graphql(`
  query TagsIndexHotTags {
    hotTags {
      name
      enName
      worksCount
      firstWork {
        smallThumbnailImageURL
        largeThumbnailImageURL
        rating
      }
    }
    hotSensitiveTags {
      name
      enName
      worksCount
      firstWork {
        smallThumbnailImageURL
        largeThumbnailImageURL
        rating
      }
    }
    homeTags {
      name
      enName
    }
  }
`)

const popularTagsQuery = graphql(`
  query TagsIndexPopularTags($limit: Int!, $where: RecommendedTagsWhereInput!) {
    recommendedTags(limit: $limit, where: $where) {
      tagName
      enTagName
      thumbnailUrl
    }
  }
`)
