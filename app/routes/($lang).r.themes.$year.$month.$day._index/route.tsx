import {
  type HeadersFunction,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import { PhotoAlbumWorkFragment } from "~/components/responsive-photo-works-album"
import { config, META } from "~/config"
import { loaderClient } from "~/lib/loader-client"
import { SensitiveThemeContainer } from "~/routes/($lang)._main.themes._index/components/sensitive-theme-container"
import { ThemeWorkFragment } from "~/routes/($lang)._main.themes.$year.$month.$day._index/components/theme-article"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"
import { getJstDate } from "~/utils/jst-date"
import { isOngoingThemeDay } from "~/utils/ongoing-theme-day"
import { createThemeDayMeta } from "~/utils/theme-meta"
import { toListWorks } from "~/utils/to-list-works"

export async function loader(props: LoaderFunctionArgs) {
  if (
    props.params.year === undefined ||
    props.params.month === undefined ||
    props.params.day === undefined
  ) {
    throw new Response("Invalid date", { status: 400 })
  }

  const year = Number.parseInt(props.params.year)

  const month = Number.parseInt(props.params.month)

  const day = Number.parseInt(props.params.day)

  const url = new URL(props.request.url)

  const page = url.searchParams.get("page")
    ? Number.parseInt(url.searchParams.get("page") as string) > 100
      ? 0
      : Number.parseInt(url.searchParams.get("page") as string)
    : 0

  const tab = url.searchParams.get("tab")

  // 7日前後の日付から7日前のお題を取得する
  const sevenDaysAgo = new Date(Number(year), Number(month) - 1, Number(day))

  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const sevenDaysAfter = new Date(Number(year), Number(month) - 1, Number(day))

  sevenDaysAfter.setDate(sevenDaysAgo.getDate() + 14)

  const formatDate = (date: Date) => date.toISOString().split("T")[0]

  const today = getJstDate(new Date())

  const todayYear = today.getFullYear()

  const todayMonth = today.getMonth() + 1

  const todayDay = today.getDate()

  const jstStartDate = getJstDate(new Date(today.setDate(today.getDate() + 1)))

  const jstEndDate = getJstDate(new Date(today.setDate(today.getDate() + 7)))

  const startDate = jstStartDate.toISOString().split("T")[0]

  const endDate = jstEndDate.toISOString().split("T")[0]

  // お題の取得は互いに依存しないので並行して取る（以前は 7 回を 1 つずつ待っていた）
  const [
    dailyThemesResp,
    targetThemesResp,
    afterSevenDayThemesResp,
    dailyBeforeThemes,
    todayThemesResp,
  ] = await Promise.all([
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 31,
        where: { year, month },
      },
    }),
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 1,
        where: { year, month, day },
      },
    }),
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
    loaderClient.query({
      query: dailyThemesQuery,
      variables: {
        offset: 0,
        limit: 32,
        where: { year: todayYear, month: todayMonth, day: todayDay },
      },
    }),
  ])

  const [dailyTheme = null] = dailyThemesResp.data.dailyThemes

  if (dailyTheme === null) {
    throw new Response("Not found", { status: 404 })
  }

  // 月のお題一覧（dailyThemesResp と同じ条件）
  const monthlyThemes = dailyThemesResp

  const worksResp = await loaderClient.query({
    query: themeWorksAndCountQuery,
    variables: {
      offset: page * 64,
      limit: 64,
      where: {
        subjectId: Number(targetThemesResp.data.dailyThemes[0].id),
        ratings: ["R18", "R18G"],
        orderBy: "DATE_CREATED",
        isNowCreatedAt: true,
      },
    },
  })

  // 作品が増えている途中の日（今日・昨日）は短く。HTML とページ移動のデータで同じ長さにして、ページ数がずれないようにする
  const cacheControl = isOngoingThemeDay(year, month, day)
    ? config.cacheControl.oneMinute
    : config.cacheControl.oneHour

  return json(
    {
      dailyTheme,
      worksResp: {
        ...worksResp,
        data: { ...worksResp.data, works: toListWorks(worksResp.data.works) },
      },
      year,
      month,
      day,
      page,
      monthlyThemes,
      dailyBeforeThemes,
      afterSevenDayThemes: afterSevenDayThemesResp.data.dailyThemes,
      dailyThemes: dailyThemesResp.data.dailyThemes,
      todayTheme: todayThemesResp.data.dailyThemes.length
        ? todayThemesResp.data.dailyThemes[0]
        : null,
      targetThemesResp: targetThemesResp.data.dailyThemes,
      tab,
      themeId: Number(targetThemesResp.data.dailyThemes[0].id),
    },
    { headers: { "Cache-Control": cacheControl } },
  )
}

export const meta: MetaFunction<typeof loader> = (props) => {
  if (props.data === undefined) {
    return createSensitiveMeta(
      META.SENSITIVE_THEMES,
      undefined,
      props.params.lang,
    )
  }
  const [theme = null] = props.data.targetThemesResp
  return createThemeDayMeta({
    lang: props.params.lang,
    year: props.data.year,
    month: props.data.month,
    day: props.data.day,
    theme,
    worksCount: props.data.worksResp.data.worksCount,
    page: props.data.page,
    imageUrl: null,
    isSensitive: true,
    fallback: META.SENSITIVE_THEMES,
  })
}

export const headers: HeadersFunction = (props) => ({
  "Cache-Control":
    props.loaderHeaders.get("Cache-Control") ?? config.cacheControl.oneHour,
})

export default function SensitiveDayThemePage() {
  const data = useLoaderData<typeof loader>()

  console.log(data.tab !== "list" ? "calender" : "list")

  return (
    <article>
      <SensitiveThemeContainer
        dailyThemes={data.dailyThemes}
        targetThemes={data.targetThemesResp}
        todayTheme={data.todayTheme}
        works={data.worksResp.data.works}
        afterSevenDayThemes={data.afterSevenDayThemes}
        dailyBeforeThemes={data.dailyBeforeThemes.data.dailyThemes}
        worksCount={data.worksResp.data.worksCount}
        page={data.page}
        year={data.year}
        day={data.day}
        month={data.month}
        defaultTab={data.tab === "calender" ? "calender" : "list"}
        themeId={data.themeId}
      />
    </article>
  )
}

const dailyThemesQuery = graphql(
  `query DailyThemes(
    $offset: Int!
    $limit: Int!
    $where: DailyThemesWhereInput!
  ) {
    dailyThemes(offset: $offset, limit: $limit, where: $where) {
      id
      title
      enTitle
      titleTranslations { locale text }
      note
      dateText
      year
      month
      day
      worksCount
      firstWork {
        ...PhotoAlbumWork
      }
      proposer {
        id
        name
        iconUrl
      }
    }
  }`,
  [PhotoAlbumWorkFragment],
)

const themeWorksAndCountQuery = graphql(
  `query AlbumWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...ThemeWork
    }
    worksCount(where: $where)
  }`,
  [ThemeWorkFragment],
)
