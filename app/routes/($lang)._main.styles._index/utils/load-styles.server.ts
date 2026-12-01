import { type LoaderFunctionArgs, redirect } from "@remix-run/cloudflare"
import { graphql } from "gql.tada"
import { StyleCreatorFragment } from "~/components/style-creators/style-creator-card"
import { isKnownStyle } from "~/components/style-creators/style-names"
import { loaderClient } from "~/lib/loader-client"
import {
  hasStylesQueryFilters,
  parseStylesFilters,
  STYLES_MAX_PAGE,
  STYLES_PER_PAGE,
  toStylesPath,
} from "~/routes/($lang)._main.styles._index/utils/styles-page-config"

/** 絞り込みのタグの候補の数 */
const TAG_CHOICES = 24

/**
 * /styles と /r/styles の loader（R18 は R18 の作品で集計した作家）。
 * フォロー中かどうかの絞り込みはログインが要るので、ここでは絞らずに画面で取り直す。
 * テイストは /styles/real のパスで受ける（options.style）。前の形の ?style=real はパスの形へ移す
 */
export async function loadStylesPage(
  props: LoaderFunctionArgs,
  options: { isSensitive?: boolean; style?: string } = {},
) {
  const isSensitive = options.isSensitive === true
  const basePath = isSensitive ? "/r/styles" : "/styles"
  const url = new URL(props.request.url)
  if (options.style !== undefined && !isKnownStyle(options.style)) {
    throw new Response(null, { status: 404 })
  }
  const queryFilters = parseStylesFilters(url.searchParams, isKnownStyle)
  if (options.style === undefined && queryFilters.style !== null) {
    const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1
    const langPrefix = props.params.lang ? `/${props.params.lang}` : ""
    throw redirect(
      `${langPrefix}${toStylesPath(basePath, queryFilters, page)}`,
      301,
    )
  }
  const filters = {
    ...queryFilters,
    style: options.style ?? null,
  }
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
  const styleCount =
    filters.style === null
      ? null
      : (result.data.creatorStyles.find((s) => s.id === filters.style)
          ?.creatorCount ?? 0)
  return {
    isSensitive,
    filters,
    page,
    /** 検索に載せるか（絞り込み・2 ページ目以降・作家の少ないテイストは載せない） */
    isIndexable:
      !hasStylesQueryFilters(filters, page) &&
      (styleCount === null || styleCount >= 2),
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
