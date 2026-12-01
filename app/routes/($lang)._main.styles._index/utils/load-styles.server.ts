import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { graphql } from "gql.tada"
import { StyleCreatorFragment } from "~/components/style-creators/style-creator-card"
import { isKnownStyle } from "~/components/style-creators/style-names"
import { loaderClient } from "~/lib/loader-client"
import { STYLES_PER_PAGE } from "~/routes/($lang)._main.styles._index/utils/styles-page-config"

/** /styles と /r/styles の loader（R18 は R18 の作品で集計した作家） */
export async function loadStylesPage(
  props: LoaderFunctionArgs,
  options: { isSensitive?: boolean } = {},
) {
  const isSensitive = options.isSensitive === true
  const url = new URL(props.request.url)
  const styleParam = url.searchParams.get("style")
  const style = isKnownStyle(styleParam) ? styleParam : null
  const page = Math.max(
    1,
    Math.min(10, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1),
  )
  const result = await loaderClient.query({
    query: stylesPageQuery,
    variables: {
      style,
      offset: (page - 1) * STYLES_PER_PAGE,
      limit: STYLES_PER_PAGE + 1,
      isSensitive,
    },
  })
  return {
    isSensitive,
    style,
    page,
    styles: result.data.creatorStyles,
    creators: result.data.styleCreators,
  }
}

export type StylesPageData = Awaited<ReturnType<typeof loadStylesPage>>

const stylesPageQuery = graphql(
  `query StylesPage($style: String, $offset: Int!, $limit: Int!, $isSensitive: Boolean) {
    creatorStyles(isSensitive: $isSensitive) {
      id
      creatorCount
    }
    styleCreators(style: $style, offset: $offset, limit: $limit, isSensitive: $isSensitive) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)
