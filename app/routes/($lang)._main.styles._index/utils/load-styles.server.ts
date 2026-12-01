import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { graphql } from "gql.tada"
import { StyleCreatorFragment } from "~/components/style-creators/style-creator-card"
import { isKnownStyle } from "~/components/style-creators/style-names"
import { loaderClient } from "~/lib/loader-client"
import {
  parseStylesFilters,
  STYLES_MAX_PAGE,
  STYLES_PER_PAGE,
} from "~/routes/($lang)._main.styles._index/utils/styles-page-config"

/** 絞り込みのタグの候補の数 */
const TAG_CHOICES = 24

/**
 * /styles と /r/styles の loader（R18 は R18 の作品で集計した作家）。
 * フォロー中かどうかの絞り込みはログインが要るので、ここでは絞らずに画面で取り直す
 */
export async function loadStylesPage(
  props: LoaderFunctionArgs,
  options: { isSensitive?: boolean } = {},
) {
  const isSensitive = options.isSensitive === true
  const url = new URL(props.request.url)
  const filters = parseStylesFilters(url.searchParams, isKnownStyle)
  const page = Math.max(
    1,
    Math.min(
      STYLES_MAX_PAGE,
      Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1,
    ),
  )
  const result = await loaderClient.query({
    query: stylesPageQuery,
    variables: {
      style: filters.style,
      tag: filters.tag,
      activeOnly: filters.activeOnly,
      sort: filters.sort,
      offset: (page - 1) * STYLES_PER_PAGE,
      limit: STYLES_PER_PAGE + 1,
      isSensitive,
      tagLimit: TAG_CHOICES,
    },
  })
  return {
    isSensitive,
    filters,
    page,
    styles: result.data.creatorStyles,
    tags: result.data.styleCreatorTags,
    creators: filters.follow === null ? result.data.styleCreators : [],
  }
}

export type StylesPageData = Awaited<ReturnType<typeof loadStylesPage>>

const stylesPageQuery = graphql(
  `query StylesPage($style: String, $tag: String, $activeOnly: Boolean, $sort: String, $offset: Int!, $limit: Int!, $isSensitive: Boolean, $tagLimit: Int!) {
    creatorStyles(isSensitive: $isSensitive) {
      id
      creatorCount
    }
    styleCreatorTags(limit: $tagLimit, isSensitive: $isSensitive) {
      name
      creatorCount
      isFanWork
    }
    styleCreators(style: $style, tag: $tag, activeOnly: $activeOnly, sort: $sort, offset: $offset, limit: $limit, isSensitive: $isSensitive) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)
