import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { type ResultOf, graphql } from "gql.tada"
import {
  ChevronDownIcon,
  CornerDownRightIcon,
  HeartIcon,
  InboxIcon,
  Loader2Icon,
  MessageCircleIcon,
  MessageSquareReplyIcon,
  SendIcon,
} from "lucide-react"
import { useContext, useState } from "react"
import { appFilterChipClassName } from "~/components/app/app-pill-tab"
import { Button } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { isEmptyComment } from "~/utils/empty-comment"
import { toDateTimeText } from "~/utils/to-date-time-text"
import { toJstDisplayDate } from "~/utils/to-jst-display-date"

const PAGE_SIZE = 20

type Tab = "sent" | "received"
type SentFilter = "all" | "work" | "reply"
type ReceivedFilter = "all" | "unreplied" | "replied"

/**
 * コメント履歴（マイページ）。
 * 「付けたコメント」は作品へのコメントと返信を新しい順に、返信先と、もらった返信もいっしょに見せる。
 * 「もらったコメント」は自分の作品に付いたコメントと、自分が返したかどうかを見せる
 */
export function MyCommentHistory() {
  const { t } = useLingui()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab: Tab = searchParams.get("tab") === "received" ? "received" : "sent"

  const changeTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams)
    if (next === "sent") params.delete("tab")
    else params.set("tab", next)
    setSearchParams(params, { replace: true, preventScrollReset: true })
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 pb-12">
      <header className="space-y-1">
        <h1 className="font-bold text-xl">{t`コメント履歴`}</h1>
        <p className="text-muted-foreground text-sm">
          {t`付けたコメントと、もらった返信。自分の作品に付いたコメントもここで見返せます。`}
        </p>
      </header>

      {/* 2 つの一覧の切り替え（URL の ?tab= に残すので、戻っても同じ方が開く） */}
      <div
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
        role="tablist"
        aria-label={t`コメントの種類`}
      >
        <TabButton
          isActive={tab === "sent"}
          onClick={() => changeTab("sent")}
          icon={<SendIcon className="size-4" />}
          label={t`付けたコメント`}
        />
        <TabButton
          isActive={tab === "received"}
          onClick={() => changeTab("received")}
          icon={<InboxIcon className="size-4" />}
          label={t`もらったコメント`}
        />
      </div>

      {tab === "sent" ? <SentComments /> : <ReceivedComments />}
    </div>
  )
}

function TabButton(props: {
  isActive: boolean
  onClick(): void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={props.isActive}
      onClick={props.onClick}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg font-medium text-sm transition-colors",
        props.isActive
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {props.icon}
      {props.label}
    </button>
  )
}

/* ---------------- 付けたコメント ---------------- */

type SentComment = ResultOf<
  typeof viewerCreatedCommentsQuery
>["viewerCreatedComments"][number]

function SentComments() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [filter, setFilter] = useState<SentFilter>("all")
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  const isResponse =
    filter === "reply" ? true : filter === "work" ? false : undefined

  const { data, loading, error, fetchMore } = useQuery(
    viewerCreatedCommentsQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
      variables: { offset: 0, limit: PAGE_SIZE, isResponse },
      fetchPolicy: "cache-and-network",
      onCompleted(result) {
        setHasMore(result.viewerCreatedComments.length >= PAGE_SIZE)
      },
    },
  )

  const comments = data?.viewerCreatedComments ?? []

  const loadMore = async () => {
    setIsFetchingMore(true)
    try {
      const result = await fetchMore({
        variables: { offset: comments.length },
        updateQuery(previous, { fetchMoreResult }) {
          const seen = new Set(
            previous.viewerCreatedComments.map((item) => item.id),
          )
          return {
            viewerCreatedComments: [
              ...previous.viewerCreatedComments,
              ...fetchMoreResult.viewerCreatedComments.filter(
                (item) => !seen.has(item.id),
              ),
            ],
          }
        },
      })
      setHasMore(result.data.viewerCreatedComments.length >= PAGE_SIZE)
    } finally {
      setIsFetchingMore(false)
    }
  }

  const filters: { key: SentFilter; label: string }[] = [
    { key: "all", label: t`すべて` },
    { key: "work", label: t`作品へのコメント` },
    { key: "reply", label: t`返信` },
  ]

  return (
    <section className="space-y-4">
      <FilterRow>
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => {
              setFilter(item.key)
              setHasMore(true)
            }}
            className={cn(appFilterChipClassName(filter === item.key), "h-9")}
          >
            {item.label}
          </button>
        ))}
      </FilterRow>

      {loading && comments.length === 0 ? (
        <ListSkeleton />
      ) : error && comments.length === 0 ? (
        <EmptyState
          icon={<MessageCircleIcon className="size-6" />}
          title={t`読み込めませんでした`}
          description={t`時間をおいて開き直してください`}
        />
      ) : comments.length === 0 ? (
        <EmptyState
          icon={<SendIcon className="size-6" />}
          title={
            filter === "reply"
              ? t`まだ返信したことはありません`
              : t`まだコメントしたことはありません`
          }
          description={t`気になった作品にコメントすると、ここに残ります`}
        />
      ) : (
        <DayGroups
          items={comments}
          renderItem={(comment) => (
            <SentCommentCard key={comment.id} comment={comment} />
          )}
        />
      )}

      {comments.length > 0 && hasMore && (
        <LoadMoreButton
          isLoading={isFetchingMore}
          onClick={() => void loadMore()}
        />
      )}
    </section>
  )
}

function SentCommentCard(props: { comment: SentComment }) {
  const { t } = useLingui()
  const { comment } = props
  const parent = comment.parentComment
  // 返信は返信先のコメントの作品に付いている
  const work = parent?.work ?? comment.work
  const responses = (comment.responses ?? []).filter(
    (response) => !isEmptyComment(response),
  )
  const workHref = work ? `/posts/${work.id}#comment-${comment.id}` : null

  return (
    <article className="overflow-hidden rounded-2xl border bg-card">
      <WorkHeader
        work={work}
        href={workHref}
        label={
          parent
            ? t`${parent.user?.name ?? t`匿名`} さんへの返信`
            : t`作品へのコメント`
        }
        icon={
          parent ? (
            <CornerDownRightIcon className="size-3.5" />
          ) : (
            <MessageCircleIcon className="size-3.5" />
          )
        }
        createdAt={comment.createdAt}
      />

      <div className="space-y-3 p-3 sm:p-4">
        {/* 返信のときは、何に返したのかを上に引用する */}
        {parent && (
          <div className="rounded-xl border-muted-foreground/30 border-l-2 bg-muted/40 py-2 pr-3 pl-3">
            <CommentAuthor user={parent.user} size="sm" />
            {parent.isDeleted ? (
              <p className="mt-1 text-muted-foreground text-xs italic">
                {t`このコメントは削除されました`}
              </p>
            ) : (
              <CommentBody
                text={parent.text}
                sticker={parent.sticker}
                className="mt-1 line-clamp-3 text-muted-foreground text-xs"
                stickerClassName="size-12"
              />
            )}
          </div>
        )}

        <CommentBody
          text={comment.text}
          sticker={comment.sticker}
          className="text-sm leading-6"
          stickerClassName="size-20"
        />

        <div className="flex items-center gap-4 text-muted-foreground text-xs">
          <span className="inline-flex items-center gap-1">
            <HeartIcon className="size-3.5" />
            {comment.likesCount}
          </span>
          {comment.isWorkOwnerLiked && (
            <span className="inline-flex items-center gap-1 text-rose-500">
              <HeartIcon className="size-3.5 fill-current" />
              {t`作者がいいね`}
            </span>
          )}
          {workHref && (
            <Link
              to={workHref}
              className="ml-auto inline-flex min-h-6 items-center font-medium text-foreground hover:underline"
            >
              {t`作品で見る`}
            </Link>
          )}
        </div>
      </div>

      {responses.length > 0 && (
        <ResponseList
          responses={responses}
          title={t`もらった返信 ${responses.length} 件`}
        />
      )}
    </article>
  )
}

/* ---------------- もらったコメント ---------------- */

type ReceivedComment = ResultOf<
  typeof receivedCommentHistoryQuery
>["receivedWorkComments"][number]

function ReceivedComments() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [filter, setFilter] = useState<ReceivedFilter>("all")
  const [isFetchingMore, setIsFetchingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  const { data, loading, error, fetchMore } = useQuery(
    receivedCommentHistoryQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
      variables: { offset: 0, limit: PAGE_SIZE },
      fetchPolicy: "cache-and-network",
      onCompleted(result) {
        setHasMore(result.receivedWorkComments.length >= PAGE_SIZE)
      },
    },
  )

  const viewerId = authContext.userId
  // 自分の作品に自分で付けたコメントと、中身のない（推しだけの）コメントは出さない
  const all = (data?.receivedWorkComments ?? []).filter(
    (comment) => comment.userId !== viewerId && !isEmptyComment(comment),
  )
  const isReplied = (comment: ReceivedComment) =>
    (comment.responses ?? []).some((response) => response.userId === viewerId)
  const unrepliedCount = all.filter((comment) => !isReplied(comment)).length
  const comments = all.filter((comment) =>
    filter === "unreplied"
      ? !isReplied(comment)
      : filter === "replied"
        ? isReplied(comment)
        : true,
  )

  const loadMore = async () => {
    setIsFetchingMore(true)
    try {
      const result = await fetchMore({
        variables: { offset: data?.receivedWorkComments.length ?? 0 },
        updateQuery(previous, { fetchMoreResult }) {
          const seen = new Set(
            previous.receivedWorkComments.map((item) => item.id),
          )
          return {
            receivedWorkComments: [
              ...previous.receivedWorkComments,
              ...fetchMoreResult.receivedWorkComments.filter(
                (item) => !seen.has(item.id),
              ),
            ],
          }
        },
      })
      setHasMore(result.data.receivedWorkComments.length >= PAGE_SIZE)
    } finally {
      setIsFetchingMore(false)
    }
  }

  const filters: { key: ReceivedFilter; label: string }[] = [
    { key: "all", label: t`すべて` },
    {
      key: "unreplied",
      label: unrepliedCount > 0 ? t`未返信 ${unrepliedCount}` : t`未返信`,
    },
    { key: "replied", label: t`返信済み` },
  ]

  return (
    <section className="space-y-4">
      <FilterRow>
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={cn(appFilterChipClassName(filter === item.key), "h-9")}
          >
            {item.label}
          </button>
        ))}
      </FilterRow>
      {filter !== "all" && hasMore && (
        <p className="text-muted-foreground text-xs">
          {t`読み込んだ分の中から絞り込んでいます。古いコメントは「もっと見る」で読み込めます。`}
        </p>
      )}

      {loading && all.length === 0 ? (
        <ListSkeleton />
      ) : error && all.length === 0 ? (
        <EmptyState
          icon={<MessageCircleIcon className="size-6" />}
          title={t`読み込めませんでした`}
          description={t`時間をおいて開き直してください`}
        />
      ) : comments.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="size-6" />}
          title={
            filter === "unreplied"
              ? t`未返信のコメントはありません`
              : t`まだコメントは届いていません`
          }
          description={
            filter === "unreplied"
              ? t`届いたコメントにはすべて返信しています`
              : t`作品にコメントが付くと、ここに届きます`
          }
        />
      ) : (
        <DayGroups
          items={comments}
          renderItem={(comment) => (
            <ReceivedCommentCard
              key={comment.id}
              comment={comment}
              isReplied={isReplied(comment)}
            />
          )}
        />
      )}

      {all.length > 0 && hasMore && (
        <LoadMoreButton
          isLoading={isFetchingMore}
          onClick={() => void loadMore()}
        />
      )}
    </section>
  )
}

function ReceivedCommentCard(props: {
  comment: ReceivedComment
  isReplied: boolean
}) {
  const { t } = useLingui()
  const { comment } = props
  const responses = (comment.responses ?? []).filter(
    (response) => !isEmptyComment(response),
  )
  const workHref = comment.work
    ? `/posts/${comment.work.id}#comment-${comment.id}`
    : null

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-card",
        !props.isReplied && "border-l-4 border-l-primary",
      )}
    >
      <WorkHeader
        work={comment.work}
        href={workHref}
        label={t`あなたの作品へのコメント`}
        icon={<InboxIcon className="size-3.5" />}
        createdAt={comment.createdAt}
      />
      <div className="space-y-3 p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <CommentAuthor user={comment.user} />
          <span
            className={cn(
              "ml-auto shrink-0 rounded-full px-2 py-0.5 font-medium text-[11px]",
              props.isReplied
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-primary/10 text-primary",
            )}
          >
            {props.isReplied ? t`返信済み` : t`未返信`}
          </span>
        </div>
        <CommentBody
          text={comment.text}
          sticker={comment.sticker}
          className="text-sm leading-6"
          stickerClassName="size-20"
        />
        <div className="flex items-center gap-4 text-muted-foreground text-xs">
          <span className="inline-flex items-center gap-1">
            <HeartIcon className="size-3.5" />
            {comment.likesCount}
          </span>
          {workHref && (
            <Button
              asChild
              size="sm"
              variant={props.isReplied ? "ghost" : "secondary"}
              className="ml-auto h-8 gap-1.5 rounded-full"
            >
              <Link to={workHref}>
                <MessageSquareReplyIcon className="size-3.5" />
                {props.isReplied ? t`作品で見る` : t`返信する`}
              </Link>
            </Button>
          )}
        </div>
      </div>
      {responses.length > 0 && (
        <ResponseList
          responses={responses}
          title={t`返信 ${responses.length} 件`}
        />
      )}
    </article>
  )
}

/* ---------------- 共通の部品 ---------------- */

type CommentUser = {
  id: string
  name: string
  login: string
  iconUrl?: string | null
} | null

type Sticker = { imageUrl?: string | null; title?: string | null } | null

type ResponseItem = {
  id: string
  text: string
  createdAt: number
  user: CommentUser
  sticker: Sticker
}

/** 作品のサムネイルと題名、コメントの種類と日時（カードの上の帯） */
function WorkHeader(props: {
  work: {
    id: string
    title: string
    smallThumbnailImageURL: string
  } | null
  href: string | null
  label: string
  icon: React.ReactNode
  createdAt: number
}) {
  const { t } = useLingui()
  const title = props.work?.title || t({ message: `作品`, context: "the work" })
  const inner = (
    <>
      <span className="size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
        {props.work?.smallThumbnailImageURL && (
          <img
            src={props.work.smallThumbnailImageURL}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-sm">
          {props.work ? title : t`削除された作品`}
        </span>
        <span className="flex items-center gap-1 text-muted-foreground text-xs">
          {props.icon}
          <span className="truncate">{props.label}</span>
          <span aria-hidden>·</span>
          <time className="shrink-0 tabular-nums">
            {toDateTimeText(props.createdAt, true).slice(11)}
          </time>
        </span>
      </span>
    </>
  )
  const className =
    "flex items-center gap-3 border-b bg-muted/30 px-3 py-2 sm:px-4"
  return props.href ? (
    <Link to={props.href} className={cn(className, "hover:bg-muted/60")}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  )
}

function CommentAuthor(props: { user: CommentUser; size?: "sm" | "md" }) {
  const { t } = useLingui()
  const isSmall = props.size === "sm"
  const name = props.user?.name || t`匿名`
  const inner = (
    <>
      <span
        className={cn(
          "shrink-0 overflow-hidden rounded-full bg-muted",
          isSmall ? "size-5" : "size-8",
        )}
      >
        {props.user?.iconUrl && (
          <img
            src={props.user.iconUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        )}
      </span>
      <span
        className={cn("truncate font-medium", isSmall ? "text-xs" : "text-sm")}
      >
        {name}
      </span>
    </>
  )
  return props.user?.login ? (
    <Link
      to={`/users/${props.user.login}`}
      className="inline-flex min-h-6 min-w-0 items-center gap-2 hover:underline"
    >
      {inner}
    </Link>
  ) : (
    <span className="inline-flex min-w-0 items-center gap-2">{inner}</span>
  )
}

function CommentBody(props: {
  text: string
  sticker: Sticker
  className?: string
  stickerClassName?: string
}) {
  const text = props.text.trim()
  return (
    <div className="space-y-2">
      {text.length > 0 && (
        <p
          className={cn(
            "whitespace-pre-wrap break-words [overflow-wrap:anywhere]",
            props.className,
          )}
        >
          {text}
        </p>
      )}
      {props.sticker?.imageUrl && (
        <img
          src={props.sticker.imageUrl}
          alt={props.sticker.title ?? ""}
          loading="lazy"
          className={cn("object-contain", props.stickerClassName)}
        />
      )}
    </div>
  )
}

/** コメントに付いた返信（2 件までは開いたまま、それより多いときは畳む） */
function ResponseList(props: { responses: ResponseItem[]; title: string }) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(props.responses.length <= 2)
  // 古い順に並べて、会話として読めるようにする
  const ordered = [...props.responses].sort((a, b) => a.createdAt - b.createdAt)
  return (
    <div className="border-t bg-muted/20">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((value) => !value)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-xs sm:px-4"
      >
        <CornerDownRightIcon className="size-3.5 text-muted-foreground" />
        {props.title}
        <ChevronDownIcon
          className={cn(
            "ml-auto size-4 text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {isOpen && (
        <ul className="space-y-3 px-3 pb-3 sm:px-4">
          {ordered.map((response) => (
            <li key={response.id} className="flex gap-2 pl-5">
              <div className="min-w-0 flex-1 rounded-xl bg-background px-3 py-2">
                <div className="flex items-center gap-2">
                  <CommentAuthor user={response.user} size="sm" />
                  <time className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {toDateTimeText(response.createdAt, true)}
                  </time>
                </div>
                <CommentBody
                  text={response.text}
                  sticker={response.sticker}
                  className="mt-1 text-sm leading-6"
                  stickerClassName="mt-1 size-14"
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {!isOpen && props.responses.length > 0 && (
        <p className="px-3 pb-2 pl-10 text-muted-foreground text-xs sm:px-4 sm:pl-11">
          {t`押すと開きます`}
        </p>
      )}
    </div>
  )
}

/** 日付ごとに見出しを付けて並べる（今日・昨日・それより前は日付） */
function DayGroups<T extends { id: string; createdAt: number }>(props: {
  items: T[]
  renderItem(item: T): React.ReactNode
}) {
  const { t } = useLingui()
  const toDayKey = (time: number) => {
    const date = toJstDisplayDate(time * 1000)
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  }
  const now = Math.floor(Date.now() / 1000)
  const today = toDayKey(now)
  const yesterday = toDayKey(now - 86_400)

  const groups: { key: string; label: string; items: T[] }[] = []
  for (const item of props.items) {
    const key = toDayKey(item.createdAt)
    const last = groups.at(-1)
    if (last && last.key === key) {
      last.items.push(item)
      continue
    }
    const label =
      key === today
        ? t`今日`
        : key === yesterday
          ? t`昨日`
          : toDateTimeText(item.createdAt, true).slice(0, 10)
    groups.push({ key, label, items: [item] })
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.key} className="space-y-2">
          <h2 className="sticky top-[7.5rem] z-10 inline-flex rounded-full bg-background/90 px-2.5 py-0.5 font-medium text-muted-foreground text-xs backdrop-blur">
            {group.label}
          </h2>
          <div className="space-y-3">
            {group.items.map((item) => props.renderItem(item))}
          </div>
        </section>
      ))}
    </div>
  )
}

function FilterRow(props: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{props.children}</div>
}

function LoadMoreButton(props: { isLoading: boolean; onClick(): void }) {
  const { t } = useLingui()
  return (
    <div className="flex justify-center">
      <Button
        variant="secondary"
        className="rounded-full px-6"
        disabled={props.isLoading}
        onClick={props.onClick}
      >
        {props.isLoading && (
          <Loader2Icon className="mr-2 size-4 animate-spin" />
        )}
        {t`もっと見る`}
      </Button>
    </div>
  )
}

function EmptyState(props: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {props.icon}
      </span>
      <p className="font-medium text-sm">{props.title}</p>
      <p className="text-muted-foreground text-xs">{props.description}</p>
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="space-y-3 rounded-2xl border p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="h-4 w-4/5" />
        </div>
      ))}
    </div>
  )
}

/* ---------------- クエリ ---------------- */

const viewerCreatedCommentsQuery = graphql(
  `query MyCommentHistorySent($offset: Int!, $limit: Int!, $isResponse: Boolean) {
    viewerCreatedComments(offset: $offset, limit: $limit, isResponse: $isResponse) {
      id
      text
      createdAt
      likesCount
      isWorkOwnerLiked
      sticker {
        id
        imageUrl
        title
      }
      work {
        id
        title
        smallThumbnailImageURL
      }
      parentComment {
        id
        text
        isDeleted
        sticker {
          id
          imageUrl
          title
        }
        user {
          id
          name
          login
          iconUrl
        }
        work {
          id
          title
          smallThumbnailImageURL
        }
      }
      responses(offset: 0, limit: 20) {
        id
        text
        createdAt
        sticker {
          id
          imageUrl
          title
        }
        user {
          id
          name
          login
          iconUrl
        }
      }
    }
  }`,
)

const receivedCommentHistoryQuery = graphql(
  `query MyCommentHistoryReceived($offset: Int!, $limit: Int!) {
    receivedWorkComments(offset: $offset, limit: $limit) {
      id
      text
      createdAt
      likesCount
      userId
      sticker {
        id
        imageUrl
        title
      }
      user {
        id
        name
        login
        iconUrl
      }
      work {
        id
        title
        smallThumbnailImageURL
      }
      responses(offset: 0, limit: 20) {
        id
        text
        createdAt
        userId
        sticker {
          id
          imageUrl
          title
        }
        user {
          id
          name
          login
          iconUrl
        }
      }
    }
  }`,
)
