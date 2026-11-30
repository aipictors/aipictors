import { useLingui } from "@lingui/react/macro"
import { useContentText } from "~/hooks/use-content-text"
import { loaderClient } from "~/lib/loader-client"
import { type MetaFunction, useLoaderData, useParams } from "@remix-run/react"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { graphql } from "gql.tada"
import { ThemeListItemFragment } from "~/routes/($lang)._main.themes._index/components/theme-list"
import { config, META } from "~/config"
import { createCollectionJsonLd } from "~/utils/collection-json-ld"
import { createMeta } from "~/utils/create-meta"
import { ThemeWorkFragment } from "~/routes/($lang)._main.themes.$year.$month.$day._index/components/theme-article"
import { getJstDate } from "~/utils/jst-date"
import { ThemeContainer } from "~/routes/($lang)._main.themes._index/components/theme-container"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"

export async function loader(props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  const url = new URL(props.request.url)

  const page = url.searchParams.get("page")
    ? Number.parseInt(url.searchParams.get("page") as string) > 100
      ? 0
      : Number.parseInt(url.searchParams.get("page") as string)
    : 0

  const year = new Date().getFullYear()

  const month = new Date().getMonth() + 1

  const today = getJstDate(new Date())

  const todayYear = today.getFullYear()

  const todayMonth = today.getMonth() + 1

  const todayDay = today.getDate()

  const getJSTDate = (date: Date) => {
    const offsetJST = 9 * 60 // JST は UTC +9 時間
    const utcDate = date.getTime() + date.getTimezoneOffset() * 60 * 1000
    const jstDate = new Date(utcDate + offsetJST * 60 * 1000)
    return jstDate
  }

  const jstStartDate = getJSTDate(new Date(today.setDate(today.getDate() + 1)))

  const jstEndDate = getJSTDate(new Date(today.setDate(today.getDate() + 7)))

  const startDate = jstStartDate.toISOString().split("T")[0]

  const endDate = jstEndDate.toISOString().split("T")[0]

  const sevenDaysAgo = new Date(
    Number(todayYear),
    Number(todayMonth) - 1,
    Number(todayDay),
  )

  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 1)

  const sevenDaysAfter = new Date(
    Number(todayYear),
    Number(todayMonth) - 1,
    Number(todayDay),
  )

  sevenDaysAfter.setDate(sevenDaysAgo.getDate() + 8)
  sevenDaysAfter.setHours(sevenDaysAgo.getHours() + 9)

  const formatDate = (date: Date) => date.toISOString().split("T")[0]

  const todayThemesPromise = loaderClient.query({
    query: dailyThemesQuery,
    variables: {
      offset: 0,
      limit: 31,
      where: { year: todayYear, month: todayMonth, day: todayDay },
    },
  })

  // 今日のお題の作品は、今日のお題が分かりしだい取りに行く
  const worksPromise = todayThemesPromise.then((todayThemesResp) =>
    todayThemesResp.data.dailyThemes.length
      ? loaderClient.query({
          query: themeWorksQuery,
          variables: {
            offset: 64 * page,
            limit: 64,
            where: {
              subjectId: Number(todayThemesResp.data.dailyThemes[0].id),
              ratings: ["G", "R15"],
              orderBy: "DATE_CREATED",
              isNowCreatedAt: true,
            },
          },
        })
      : null,
  )

  // 互いに依存しない取得は並行して行う（以前は 1 つずつ待っていた）
  const [
    dailyThemesResp,
    todayThemesResp,
    recentThemeProposalsResp,
    worksResp,
    afterSevenDayThemesResp,
    dailyBeforeThemes,
  ] = await Promise.all([
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 31,
        where: { year: year, month: month },
      },
    }),
    todayThemesPromise,
    loaderClient.query({
      query: recentThemeProposalsQuery,
      variables: {
        offset: 0,
        limit: 12,
      },
    }),
    worksPromise,
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 7,
        where: { startDate, endDate },
      },
    }),
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 14,
        where: {
          startDate: formatDate(sevenDaysAgo),
          endDate: formatDate(sevenDaysAfter),
          orderBy: "DATE_STARTED",
          sort: "ASC",
        },
      },
    }),
  ])

  return {
    dailyThemes: dailyThemesResp.data.dailyThemes,
    year,
    month,
    todayTheme: todayThemesResp.data.dailyThemes.length
      ? todayThemesResp.data.dailyThemes[0]
      : null,
    works: worksResp ? worksResp.data.works : null,
    afterSevenDayThemes: afterSevenDayThemesResp.data.dailyThemes,
    dailyBeforeThemes: dailyBeforeThemes.data.dailyThemes,
    recentThemeProposals: recentThemeProposalsResp.data.themeProposals,
    worksCount: worksResp ? worksResp.data.worksCount : null,
    page,
    themeId: Number(todayThemesResp.data.dailyThemes[0]?.id ?? 0),
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.THEMES, undefined, props.params.lang)
}

export default function Themes() {
  const { t: tl } = useLingui()
  const t = useContentText()
  const data = useLoaderData<typeof loader>()
  const params = useParams()

  if (data === null) {
    return null
  }

  const todayThemeTitle = data.todayTheme?.title

  return (
    <>
      <AppJsonLdScript
        jsonLd={createCollectionJsonLd({
          name: todayThemeTitle
            ? tl`お題「${todayThemeTitle}」の作品`
            : tl`お題`,
          path: "/themes",
          lang: params.lang,
          items: (data.works ?? []).map((work) => ({
            name: t.workTitle(work.title, work.enTitle, work),
            path: `/posts/${work.id}`,
          })),
        })}
      />
      <ThemeContainer
        dailyThemes={data.dailyThemes}
        todayTheme={data.todayTheme}
        works={data.works ?? []}
        afterSevenDayThemes={data.afterSevenDayThemes}
        dailyBeforeThemes={data.dailyBeforeThemes}
        recentThemeProposals={data.recentThemeProposals ?? []}
        worksCount={data.worksCount ?? 0}
        page={data.page}
        year={data.year}
        month={data.month}
        themeId={data.themeId}
      />
    </>
  )
}

const dailyThemesQuery = graphql(
  `query DailyThemes(
    $offset: Int!
    $limit: Int!
    $where: DailyThemesWhereInput!
  ) {
    dailyThemes(offset: $offset, limit: $limit, where: $where) {
      ...ThemeListItem
    }
  }`,
  [ThemeListItemFragment],
)

const themeWorksQuery = graphql(
  `query AlbumWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...ThemeWork
    }
    worksCount(where: $where)
  }`,
  [ThemeWorkFragment],
)

const recentThemeProposalsQuery = graphql(
  `query RecentThemeProposals($offset: Int!, $limit: Int!) {
    themeProposals(offset: $offset, limit: $limit) {
      id
      inputTheme
      proposerUserId
      proposerName
      proposerIconUrl
      createdAt
    }
  }`,
)
