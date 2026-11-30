import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { redirect } from "@remix-run/cloudflare"
import { useLoaderData, useParams, useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import { config, META } from "~/config"
import { loaderClient } from "~/lib/loader-client"
import { fetchSupportPeriodRanking } from "~/lib/server/support-rankings.server"
import { RankingHeader } from "~/routes/($lang)._main.rankings._index/components/ranking-header"
import {
  RankingWorkList,
  WorkAwardListItemFragment,
} from "~/routes/($lang)._main.rankings._index/components/ranking-work-list"
import { SupportPeriodRankingList } from "~/routes/($lang)._main.rankings._index/components/support-period-ranking-list"
import { createMeta } from "~/utils/create-meta"
import { getPreviousWeeklyPeriod } from "~/utils/get-weeks-in-month"
import { getFutureRankingRedirectPath } from "~/utils/rankings/future-ranking-redirect"
import { getWeekDateRange } from "~/utils/get-weeks-in-month"

export async function loader(props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  if (props.params.year === undefined) {
    throw new Response(null, { status: 404 })
  }

  if (props.params.month === undefined) {
    throw new Response(null, { status: 404 })
  }

  if (props.params.week === undefined) {
    throw new Response(null, { status: 404 })
  }

  const year = Number.parseInt(props.params.year)

  const month = Number.parseInt(props.params.month)

  const week = Number.parseInt(props.params.week)
  const rankingFamily =
    new URL(props.request.url).searchParams.get("family") === "support"
      ? "support"
      : "standard"

  const redirectPath = getFutureRankingRedirectPath(props.request.url, {
    kind: "weekly",
    year,
    month,
    week,
    pathnamePrefix: "/rankings",
  })

  if (redirectPath) {
    return redirect(redirectPath, { status: 302 })
  }

  let targetYear = year
  let targetMonth = month
  let targetWeek = week
  let workAwardsResp

  if (rankingFamily === "support") {
    const { startDate } = getWeekDateRange(year, month, week)
    const periodKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, "0")}-${String(startDate.getDate()).padStart(2, "0")}`
    const [supportReceived, supportSent] = await Promise.all([
      fetchSupportPeriodRanking({
        context: props.context,
        kind: "received",
        period: "weekly",
        periodKey,
        limit: 100,
      }).catch(() => null),
      fetchSupportPeriodRanking({
        context: props.context,
        kind: "sent",
        period: "weekly",
        periodKey,
        limit: 100,
      }).catch(() => null),
    ])

    return {
      rankingFamily,
      year,
      month,
      weekIndex: week,
      workAwards: null,
      supportReceived,
      supportSent,
    }
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    workAwardsResp = await loaderClient.query({
      query: workAwardsQuery,
      variables: {
        offset: 0,
        limit: 200,
        where: {
          year: targetYear,
          month: targetMonth,
          weekIndex: targetWeek,
        },
      },
    })

    if (workAwardsResp.data.workAwards.length > 0) {
      if (targetYear !== year || targetMonth !== month || targetWeek !== week) {
        const url = new URL(props.request.url)
        url.pathname = `/rankings/${targetYear}/${targetMonth}/weeks/${targetWeek}`
        return redirect(`${url.pathname}${url.search}`, { status: 302 })
      }
      break
    }

    const previousPeriod = getPreviousWeeklyPeriod(
      targetYear,
      targetMonth,
      targetWeek,
    )

    targetYear = previousPeriod.year
    targetMonth = previousPeriod.month
    targetWeek = previousPeriod.weekIndex
  }

  return {
    rankingFamily,
    year: targetYear,
    month: targetMonth,
    weekIndex: targetWeek,
    workAwards: workAwardsResp,
    supportReceived: null,
    supportSent: null,
  }
}

export const meta: MetaFunction = (props) => {
  return createMeta(META.RANKINGS_WEEK, undefined, props.params.lang)
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/**
 * ある月のランキングの履歴
 */
export default function MonthlyAwards() {
  const { t: tl } = useLingui()
  const params = useParams()
  const [searchParams, setSearchParams] = useSearchParams()

  if (params.year === undefined) {
    return null
  }

  if (params.month === undefined) {
    return null
  }

  const data = useLoaderData<typeof loader>()
  const rankingFamily: "standard" | "support" =
    data.rankingFamily === "support" ? "support" : "standard"

  if (data === null) {
    return null
  }

  return (
    <>
      <div className="space-y-6 pb-8">
        <RankingHeader
          isPageHeading
          year={data.year}
          month={data.month}
          day={null}
          weekIndex={data.weekIndex}
          rankingFamily={rankingFamily}
          onRankingFamilyChange={(family) => {
            const newSearchParams = new URLSearchParams(searchParams)
            if (family === "support") {
              newSearchParams.set("family", "support")
            } else {
              newSearchParams.delete("family")
            }
            setSearchParams(newSearchParams, {
              replace: true,
              preventScrollReset: true,
            })
          }}
        />
        {rankingFamily === "support" ? (
          <SupportPeriodRankingList
            receivedRanking={data.supportReceived}
            sentRanking={data.supportSent}
            periodLabel={tl({ message: "週間", context: "Ranking period" })}
          />
        ) : (
          <RankingWorkList
            year={data.year}
            month={data.month}
            day={null}
            weekIndex={data.weekIndex}
            awards={data.workAwards?.data.workAwards ?? []}
          />
        )}
      </div>
    </>
  )
}

const workAwardsQuery = graphql(
  `query WorkAwards($offset: Int!, $limit: Int!, $where: WorkAwardsWhereInput!) {
    workAwards(offset: $offset, limit: $limit, where: $where) {
      ...WorkAwardListItem
    }
  }`,
  [WorkAwardListItemFragment],
)
