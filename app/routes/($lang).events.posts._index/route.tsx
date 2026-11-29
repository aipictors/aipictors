import { useLingui } from "@lingui/react/macro"
import { gql } from "@apollo/client/index"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { Form, type MetaFunction, useLoaderData } from "@remix-run/react"
import { useMemo } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { config, META } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { loaderClient } from "~/lib/loader-client"
import {
  AppEventCard,
  type EventCardItem,
} from "~/routes/($lang).events._index/components/app-event-card"
import { createMeta } from "~/utils/create-meta"

const EVENTS_PAGE_LIMIT = 24

const normalizeOfficialEvent = (event: any): EventCardItem => ({
  id: event.id,
  slug: event.slug,
  title: event.title,
  description: event.description,
  thumbnailImageUrl: event.thumbnailImageUrl,
  startAt: event.startAt,
  endAt: event.endAt,
  tags: event.tag ? [event.tag] : [],
  status: event.status,
  isOfficial: true,
  rankingEnabled: false,
  entryCount: event.worksCount ?? 0,
  participantCount: 0,
  userIconUrl: null,
  userName: "Aipictors",
})

type SortType = "ONGOING_FIRST" | "POPULAR" | "CLOSING_SOON" | "NEWEST"

const sortEvents = (events: EventCardItem[], sort: SortType) => {
  const copied = [...events]

  if (sort === "POPULAR") {
    return copied.sort((a, b) => b.entryCount - a.entryCount)
  }

  if (sort === "CLOSING_SOON") {
    return copied.sort((a, b) => a.endAt - b.endAt)
  }

  if (sort === "NEWEST") {
    return copied.sort((a, b) => b.startAt - a.startAt)
  }

  const getEventPriority = (status: string) => {
    if (status === "UPCOMING") return 1
    if (status === "ENDED") return 2
    return 0
  }

  return copied.sort((a, b) => {
    const priorityDiff = getEventPriority(a.status) - getEventPriority(b.status)
    if (priorityDiff !== 0) return priorityDiff

    if (a.status === "ENDED") {
      return b.endAt - a.endAt
    }

    return a.endAt - b.endAt
  })
}

export const meta: MetaFunction = (props) => {
  return createMeta(META.EVENTS, undefined, props.params.lang)
}

export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)

  const page = Number(url.searchParams.get("page") ?? "0")
  const keyword = url.searchParams.get("q")?.trim() ?? ""
  const status = url.searchParams.get("status")?.trim() ?? ""
  const sort = (url.searchParams.get("sort")?.trim() ??
    "ONGOING_FIRST") as SortType

  const appEventWhere =
    keyword.length > 0 || status.length > 0
      ? {
          ...(keyword.length > 0 && { keyword }),
          ...(status.length > 0 && { status }),
        }
      : undefined

  const resp = await loaderClient.query({
    fetchPolicy: "no-cache",
    query: officialEventsQuery,
    variables: {
      offset: page * EVENTS_PAGE_LIMIT,
      limit: EVENTS_PAGE_LIMIT,
      appEventWhere,
    },
  })

  const officialEvents = resp.data.appEvents.map(normalizeOfficialEvent)

  return {
    officialEvents: sortEvents(officialEvents, sort),
    filters: {
      keyword,
      status,
      sort,
    },
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export default function EventsPostsIndexRoute() {
  const data = useLoaderData<typeof loader>()
  const t = useContentText()
  const { t: tl } = useLingui()

  const title = useMemo(
    () => tl({ message: `企画・コンテスト一覧`, context: "Official events" }),
    [t],
  )

  return (
    <>
      <h1 className="text-center font-bold text-2xl">{title}</h1>

      <div className="mt-4 flex flex-col space-y-4">
        <Form
          className="grid gap-3 rounded-lg border p-4 md:grid-cols-2 xl:grid-cols-[1fr_180px_180px_auto]"
          method="get"
        >
          <Input
            name="q"
            defaultValue={data.filters.keyword}
            placeholder={tl`イベント名・説明・タグで検索`}
          />

          <select
            name="status"
            defaultValue={data.filters.status}
            className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="">{tl`すべての状態`}</option>
            <option value="ONGOING">{tl`開催中`}</option>
            <option value="UPCOMING">{tl`開催予定`}</option>
            <option value="ENDED">{tl`終了`}</option>
          </select>

          <select
            name="sort"
            defaultValue={data.filters.sort}
            className="h-10 rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="ONGOING_FIRST">{tl`開催中優先`}</option>
            <option value="POPULAR">{tl`人気順`}</option>
            <option value="CLOSING_SOON">{tl`締切が近い順`}</option>
            <option value="NEWEST">{tl`新着順`}</option>
          </select>

          <div className="flex gap-2">
            <Button className="w-full md:w-auto" type="submit">
              {tl`検索`}
            </Button>
            <Button asChild variant="secondary" className="w-full md:w-auto">
              <a href=".">{tl`リセット`}</a>
            </Button>
          </div>
        </Form>

        <div className="grid gap-2 rounded-lg md:grid-cols-2 xl:grid-cols-3">
          {data.officialEvents.map((appEvent) => (
            <div key={appEvent.id}>
              <AppEventCard appEvent={appEvent} />
            </div>
          ))}
        </div>

        {data.officialEvents.length === 0 && (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground text-sm">
            {tl`条件に一致するイベントは見つかりませんでした。別のキーワードや状態でお試しください。`}
          </div>
        )}
      </div>
    </>
  )
}

const officialEventsQuery = gql`
  query OfficialEventsIndex(
    $limit: Int!
    $offset: Int!
    $appEventWhere: AppEventsWhereInput
  ) {
    appEvents(limit: $limit, offset: $offset, where: $appEventWhere) {
      id
      description
      title
      slug
      thumbnailImageUrl
      startAt
      endAt
      tag
      status
      worksCount
    }
  }
`
