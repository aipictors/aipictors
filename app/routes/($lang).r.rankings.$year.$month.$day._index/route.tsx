import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { redirect } from "@remix-run/cloudflare"
import { useLoaderData, useParams, useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  DailyNoThemeToggle,
  isDailyNoThemeUrl,
} from "~/routes/($lang)._main.rankings._index/components/daily-no-theme-toggle"
import { config, META } from "~/config"
import { ParamsError } from "~/errors/params-error"
import { loaderClient } from "~/lib/loader-client"
import { RankingHeader } from "~/routes/($lang)._main.rankings._index/components/ranking-header"
import { RankingSensitiveUserList } from "~/routes/($lang)._main.rankings._index/components/ranking-sensitive-user-list"
import {
  RankingSensitiveWorkList,
  SensitiveWorkAwardListItemFragment,
} from "~/routes/($lang)._main.rankings._index/components/ranking-sensitive-work-list"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"
import { getFutureRankingRedirectPath } from "~/utils/rankings/future-ranking-redirect"

export const meta: MetaFunction = (props) => {
  return createSensitiveMeta(META.SENSITIVE_RANKINGS_DAY, undefined, props.params.lang)
}

export async function loader(props: LoaderFunctionArgs) {
  if (
    props.params.year === undefined ||
    props.params.month === undefined ||
    props.params.day === undefined
  ) {
    throw new Response(null, { status: 404 })
  }

  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  const year = Number.parseInt(props.params.year)

  const month = Number.parseInt(props.params.month)

  const day = Number.parseInt(props.params.day)

  const redirectPath = getFutureRankingRedirectPath(props.request.url, {
    kind: "daily",
    year,
    month,
    day,
    pathnamePrefix: "/r/rankings",
  })

  if (redirectPath) {
    return redirect(redirectPath, { status: 302 })
  }

  const workAwardsResp = await loaderClient.query({
    query: workAwardsQuery,
    variables: {
      offset: 0,
      limit: 16,
      where: {
        year: year,
        month: month,
        day: day,
        isSensitive: true,
        ...(isDailyNoThemeUrl(props.request.url)
          ? { type: "DAILY_NO_THEME" as const }
          : {}),
      },
    },
  })

  return {
    year,
    month,
    day,
    workAwards: workAwardsResp.data.workAwards,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export default function SensitiveAwardsPage() {
  const data = useLoaderData<typeof loader>()
  const params = useParams<"year" | "month" | "day">()
  const [searchParams, setSearchParams] = useSearchParams()

  // URL パラメータから直接状態を取得（useState は使わない）
  const typeParam = searchParams.get("type")
  const rankingType: "works" | "users" =
    typeParam === "users" ? "users" : "works"

  // ランキングタイプが変更された時のハンドラー
  const handleRankingTypeChange = (type: "works" | "users") => {
    // URLパラメータを更新
    const newSearchParams = new URLSearchParams(searchParams)
    if (type === "users") {
      newSearchParams.set("type", "users")
    } else {
      newSearchParams.delete("type")
    }
    setSearchParams(newSearchParams, {
      replace: true,
      preventScrollReset: true,
    })
  }

  if (
    params.year === undefined ||
    params.month === undefined ||
    params.day === undefined
  ) {
    throw new ParamsError()
  }

  const year = Number.parseInt(params.year)

  const month = Number.parseInt(params.month)

  const day = Number.parseInt(params.day)

  if (data === null) {
    return null
  }

  return (
    <>
      <div className="space-y-6 pb-8">
        <RankingHeader
          isPageHeading
          year={year}
          month={month}
          day={day}
          weekIndex={null}
          rankingType={rankingType}
          onRankingTypeChange={handleRankingTypeChange}
          pathnamePrefix="/r/rankings"
          defaultPathnamePrefix="/r/rankings"
          aiPathnamePrefix="/r/ai-rankings"
        />
      {rankingType !== "users" && <DailyNoThemeToggle />}
      {rankingType === "users" ? (
        <RankingSensitiveUserList
          year={year}
          month={month}
          day={day}
          awards={[]}
          weekIndex={null}
        />
      ) : (
        <RankingSensitiveWorkList
          year={year}
          month={month}
          day={day}
          awards={data.workAwards}
          weekIndex={null}
          isDailyNoTheme={searchParams.get("daily") === "no-theme"}
        />
      )}
      </div>
    </>
  )
}

const workAwardsQuery = graphql(
  `query WorkAwards($offset: Int!, $limit: Int!, $where: WorkAwardsWhereInput!) {
    workAwards(offset: $offset, limit: $limit, where: $where) {
      ...SensitiveWorkAwardListItem
    }
  }`,
  [SensitiveWorkAwardListItemFragment],
)
