import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useSearchParams } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { graphql } from "gql.tada"
import {
  CalendarDaysIcon,
  CopyIcon,
  EllipsisIcon,
  EyeIcon,
  FilePenIcon,
  FlagIcon,
  GlobeIcon,
  ImagesIcon,
  LockIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  StarIcon,
  TrophyIcon,
  UsersIcon,
  Trash2Icon,
} from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Input } from "~/components/ui/input"
import { Skeleton } from "~/components/ui/skeleton"
import { META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import { createMeta } from "~/utils/create-meta"

type VisibilityType = "DRAFT" | "PUBLIC" | "PRIVATE"

type MyEvent = {
  id: string
  slug: string
  title: string
  thumbnailImageUrl: string | null
  headerImageUrl: string | null
  mainTag: string
  status: string
  visibilityType: VisibilityType
  startAt: number
  endAt: number
  entryCount: number
  participantCount: number
  viewCount: number
  favoriteCount: number
  rankingEnabled: boolean
}

type MyEventsQueryData = { userEvents: MyEvent[] }

type MyEventsQueryVars = {
  offset: number
  limit: number
  where: { onlyMine: boolean; sort: string }
}

type UpdateStatusData = {
  updateUserEventStatus: { id: string; slug: string; status: string } | null
}

type UpdateStatusVars = {
  input: { slug: string; visibilityType: VisibilityType; forceEnd: boolean }
}

export const meta: MetaFunction = (props) => {
  return createMeta(META.MY, { title: "マイイベント" }, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({})

/**
 * 公開状態を先に見て、公開中のものだけ開催の状態で分ける
 */
const toPhase = (event: MyEvent) => {
  if (event.visibilityType === "DRAFT") return "DRAFT"
  if (event.visibilityType === "PRIVATE") return "PRIVATE"
  if (event.status === "ONGOING") return "ONGOING"
  if (event.status === "UPCOMING") return "UPCOMING"
  return "ENDED"
}

const PHASES = {
  ONGOING: {
    label: msg`開催中`,
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  UPCOMING: {
    label: msg`開催予定`,
    className: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  ENDED: {
    label: msg`終了`,
    className: "bg-muted text-muted-foreground",
  },
  DRAFT: {
    label: msg`下書き`,
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  PRIVATE: {
    label: msg`非公開`,
    className: "bg-muted text-muted-foreground",
  },
} as const

type Phase = keyof typeof PHASES

const toDateText = (seconds: number) => {
  const date = new Date(seconds * 1000)
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
}

type PendingAction = {
  event: MyEvent
  /** 下書きを削除する（公開状態の変更ではない） */
  isDelete?: boolean
  visibilityType: VisibilityType
  forceEnd: boolean
  title: string
  description: string
  label: string
}

/**
 * 自分が作ったイベント: 状態で絞り込み、タイトルで検索。公開状態を変える操作は確認してから行う
 */
export default function MyEventsRoute() {
  const { t: tl, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [pending, setPending] = useState<PendingAction | null>(null)

  const phase = searchParams.get("status")
  const activePhase =
    phase !== null && phase in PHASES ? (phase as Phase) : null

  const { data, refetch } = useQuery<MyEventsQueryData, MyEventsQueryVars>(
    myEventsQuery as never,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
      fetchPolicy: "cache-and-network",
      variables: {
        offset: 0,
        limit: 100,
        where: { onlyMine: true, sort: "NEWEST" },
      },
    },
  )

  const [updateStatus, { loading: isUpdating }] = useMutation<
    UpdateStatusData,
    UpdateStatusVars
  >(updateUserEventStatusMutation as never)

  const [deleteEvent, { loading: isDeleting }] = useMutation<
    { deleteUserEvent: boolean },
    { input: { slug: string } }
  >(deleteUserEventMutation as never)

  const events = data?.userEvents

  const countOf = (target: Phase) =>
    events?.filter((event) => toPhase(event) === target).length ?? 0

  const keyword = search.trim().toLowerCase()

  const visibleEvents = events?.filter((event) => {
    if (activePhase !== null && toPhase(event) !== activePhase) return false
    if (keyword === "") return true
    return (
      event.title.toLowerCase().includes(keyword) ||
      event.mainTag.toLowerCase().includes(keyword)
    )
  })

  const onConfirm = async () => {
    if (pending === null) return
    if (pending.isDelete) {
      try {
        await deleteEvent({
          variables: { input: { slug: pending.event.slug } },
        })
        toast(tl`下書きを削除しました`)
        void refetch()
      } catch {
        toast.error(tl`削除できませんでした`)
      }
      setPending(null)
      return
    }
    try {
      await updateStatus({
        variables: {
          input: {
            slug: pending.event.slug,
            visibilityType: pending.visibilityType,
            forceEnd: pending.forceEnd,
          },
        },
      })
      toast(tl`イベントの状態を更新しました`)
      void refetch()
    } catch {
      toast.error(
        tl({
          message: `更新できませんでした`,
          context: "Failed to update event status",
        }),
      )
    }
    setPending(null)
  }

  const onCopyUrl = (event: MyEvent) => {
    void navigator.clipboard
      .writeText(`${window.location.origin}/events/${event.slug}`)
      .then(() => toast(tl`URLをコピーしました`))
  }

  return (
    <div className="flex flex-col gap-3 pb-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-bold text-xl">{tl`マイイベント`}</h1>
          <p className="text-muted-foreground text-xs">
            {tl`作成したイベントの確認と、公開状態の変更ができます`}
          </p>
        </div>
        <Button className="h-10 shrink-0 gap-1.5 rounded-full" asChild>
          <Link to="/events/new">
            <PlusIcon className="size-4" />
            {tl`新規作成`}
          </Link>
        </Button>
      </div>

      <div className="relative">
        <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={tl`タイトル・タグで検索`}
          aria-label={tl`タイトル・タグで検索`}
          className="h-10 pl-9"
        />
      </div>

      <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {([null, ...Object.keys(PHASES)] as (Phase | null)[]).map((item) => (
          <button
            key={item ?? "all"}
            type="button"
            aria-pressed={activePhase === item}
            onClick={() => {
              const next = new URLSearchParams(searchParams)
              if (item === null) {
                next.delete("status")
              } else {
                next.set("status", item)
              }
              setSearchParams(next, { replace: true, preventScrollReset: true })
            }}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 font-medium text-sm transition-colors",
              activePhase === item
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {item === null ? tl`すべて` : i18n._(PHASES[item].label)}
            <span className="text-xs tabular-nums opacity-70">
              {item === null ? (events?.length ?? 0) : countOf(item)}
            </span>
          </button>
        ))}
      </div>

      {events === undefined && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      )}

      {visibleEvents?.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <CalendarDaysIcon className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">
            {events?.length === 0
              ? tl`まだ作成したイベントはありません。最初の企画を作成しましょう`
              : tl`条件に合うイベントはありません`}
          </p>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {visibleEvents?.map((event) => {
          const current = toPhase(event)
          const canEnd = current === "ONGOING" || current === "UPCOMING"
          const isPublic = event.visibilityType === "PUBLIC"
          // 下書きは詳細ページが 404 になるため、編集画面へ案内する
          const eventPath =
            event.visibilityType === "DRAFT"
              ? `/events/${event.slug}/edit`
              : `/events/${event.slug}`
          return (
            <li
              key={event.id}
              className="flex gap-3 rounded-xl border p-3 md:gap-4"
            >
              <Link
                to={eventPath}
                className="block size-20 shrink-0 overflow-hidden rounded-lg bg-muted md:size-28"
              >
                <img
                  alt=""
                  src={
                    event.thumbnailImageUrl ||
                    event.headerImageUrl ||
                    "/images/opepnepe.png"
                  }
                  loading="lazy"
                  className="size-full object-cover"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "mr-1.5 inline-block rounded-full px-2 py-0.5 align-middle font-medium text-[11px]",
                        PHASES[current].className,
                      )}
                    >
                      {i18n._(PHASES[current].label)}
                    </span>
                    <Link
                      to={eventPath}
                      className="break-words align-middle font-medium text-sm hover:underline md:text-base"
                    >
                      {event.title}
                    </Link>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={tl`その他の操作`}
                        className="size-8 shrink-0 rounded-full"
                      >
                        <EllipsisIcon className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/events/${event.slug}/edit`}>
                          <PencilIcon className="mr-2 size-4" />
                          {tl`編集する`}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onCopyUrl(event)}>
                        <CopyIcon className="mr-2 size-4" />
                        {tl`URLをコピー`}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {!isPublic && (
                        <DropdownMenuItem
                          onSelect={() =>
                            setPending({
                              event,
                              visibilityType: "PUBLIC",
                              forceEnd: false,
                              title: tl`イベントを公開しますか？`,
                              description: tl`イベント一覧に表示され、誰でも見られるようになります。`,
                              label: tl`公開する`,
                            })
                          }
                        >
                          <GlobeIcon className="mr-2 size-4" />
                          {tl`公開する`}
                        </DropdownMenuItem>
                      )}
                      {event.visibilityType !== "DRAFT" && (
                        <DropdownMenuItem
                          onSelect={() =>
                            setPending({
                              event,
                              visibilityType: "DRAFT",
                              forceEnd: false,
                              title: tl`下書きに戻しますか？`,
                              description: tl`イベント一覧から消え、ほかの人は見られなくなります。`,
                              label: tl`下書きに戻す`,
                            })
                          }
                        >
                          <FilePenIcon className="mr-2 size-4" />
                          {tl`下書きに戻す`}
                        </DropdownMenuItem>
                      )}
                      {event.visibilityType !== "PRIVATE" && (
                        <DropdownMenuItem
                          onSelect={() =>
                            setPending({
                              event,
                              visibilityType: "PRIVATE",
                              forceEnd: false,
                              title: tl`非公開にしますか？`,
                              description: tl`イベント一覧から消え、ほかの人は見られなくなります。`,
                              label: tl({
                                message: `非公開にする`,
                                context: "Make private",
                              }),
                            })
                          }
                        >
                          <LockIcon className="mr-2 size-4" />
                          {tl({
                            message: `非公開にする`,
                            context: "Make private",
                          })}
                        </DropdownMenuItem>
                      )}
                      {event.visibilityType === "DRAFT" && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          data-testid="my-event-delete-draft"
                          onSelect={() =>
                            setPending({
                              event,
                              isDelete: true,
                              visibilityType: "DRAFT",
                              forceEnd: false,
                              title: tl`下書きを削除しますか？`,
                              description: tl`この下書きは元に戻せません。`,
                              label: tl`削除する`,
                            })
                          }
                        >
                          <Trash2Icon className="mr-2 size-4" />
                          {tl`下書きを削除`}
                        </DropdownMenuItem>
                      )}
                      {canEnd && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() =>
                            setPending({
                              event,
                              visibilityType: "PUBLIC",
                              forceEnd: true,
                              title: tl`イベントを終了しますか？`,
                              description: tl`終了日時が今の時刻になります。続けるには編集で日程を変え直す必要があります。`,
                              label: tl`終了する`,
                            })
                          }
                        >
                          <FlagIcon className="mr-2 size-4" />
                          {tl`終了する`}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p className="flex flex-wrap gap-x-2 text-muted-foreground text-xs">
                  <span className="truncate">#{event.mainTag}</span>
                  <span className="tabular-nums">
                    {toDateText(event.startAt)} 〜 {toDateText(event.endAt)}
                  </span>
                </p>
                <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground text-xs tabular-nums">
                  <span
                    className="flex items-center gap-1"
                    title={tl({ message: `作品`, context: "Entries" })}
                  >
                    <ImagesIcon className="size-3" />
                    {event.entryCount.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1" title={tl`参加者`}>
                    <UsersIcon className="size-3" />
                    {event.participantCount.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1" title={tl`閲覧`}>
                    <EyeIcon className="size-3" />
                    {event.viewCount.toLocaleString()}
                  </span>
                  <span
                    className="flex items-center gap-1"
                    title={tl({ message: `お気に入り`, context: "Favorites" })}
                  >
                    <StarIcon className="size-3" />
                    {event.favoriteCount.toLocaleString()}
                  </span>
                  {event.rankingEnabled && (
                    <span className="flex items-center gap-1">
                      <TrophyIcon className="size-3" />
                      {tl({ message: `ランキングあり`, context: "Ranking" })}
                    </span>
                  )}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tl`キャンセル`}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isUpdating || isDeleting}
              onClick={() => void onConfirm()}
            >
              {pending?.label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const myEventsQuery = graphql(
  `query MyUserEvents($offset: Int!, $limit: Int!, $where: UserEventsWhereInput) {
    userEvents(offset: $offset, limit: $limit, where: $where) {
      id
      slug
      title
      thumbnailImageUrl
      headerImageUrl
      mainTag
      status
      visibilityType
      startAt
      endAt
      entryCount
      participantCount
      viewCount
      favoriteCount
      rankingEnabled
    }
  }`,
)

const deleteUserEventMutation = graphql(
  `mutation DeleteUserEvent($input: DeleteUserEventInput!) {
    deleteUserEvent(input: $input)
  }`,
)

const updateUserEventStatusMutation = graphql(
  `mutation UpdateUserEventStatus($input: UpdateUserEventStatusInput!) {
    updateUserEventStatus(input: $input) {
      id
      slug
      status
    }
  }`,
)
