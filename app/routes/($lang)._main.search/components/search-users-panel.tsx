import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react"
import { useState } from "react"
import { FollowButton } from "~/components/button/follow-button"
import { PictorChanSays } from "~/components/pictor-chan-says"
import { Button } from "~/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Skeleton } from "~/components/ui/skeleton"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

const PAGE_SIZE = 20

type UserSearchOrderBy =
  | "RELEVANCE"
  | "WORKS_COUNT"
  | "AWARDS_COUNT"
  | "LIKES_COUNT"
  | "COMMENTS_COUNT"
  | "VIEWS_COUNT"
  | "LOGGED_IN_DAYS"
  | "FOLLOWERS_COUNT"
  | "ACTIVITY_PERIOD"

const ORDER_OPTIONS: { value: UserSearchOrderBy; label: MessageDescriptor }[] =
  [
    { value: "RELEVANCE", label: msg`おすすめ` },
    { value: "WORKS_COUNT", label: msg`投稿数` },
    { value: "AWARDS_COUNT", label: msg`入賞数` },
    { value: "LIKES_COUNT", label: msg`いいね数` },
    { value: "COMMENTS_COUNT", label: msg`コメント数` },
    { value: "VIEWS_COUNT", label: msg`閲覧数` },
    { value: "LOGGED_IN_DAYS", label: msg`活動日数` },
    { value: "FOLLOWERS_COUNT", label: msg`フォロワー数` },
    { value: "ACTIVITY_PERIOD", label: msg`活動期間` },
  ]

const WORKS_OPTIONS = [0, 1, 10, 50, 100]
const AWARDS_OPTIONS = [0, 1, 10, 50]
const ACTIVITY_OPTIONS: { days: number; label: MessageDescriptor }[] = [
  { days: 0, label: msg`活動期間: 指定なし` },
  { days: 30, label: msg`1か月以上` },
  { days: 180, label: msg`半年以上` },
  { days: 365, label: msg`1年以上` },
  { days: 730, label: msg`2年以上` },
]

/**
 * 名前・ユーザー ID に言葉を含むユーザー（アプリの検索の「ユーザー」タブと同じ）
 */
export function SearchUsersPanel(props: {
  query: string
  isSensitiveMode: boolean
  pagePrefix: string
}) {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [orderBy, setOrderBy] = useState<UserSearchOrderBy>("RELEVANCE")
  const [sort, setSort] = useState<"DESC" | "ASC">("DESC")
  const [minWorksCount, setMinWorksCount] = useState(0)
  const [minAwardsCount, setMinAwardsCount] = useState(0)
  const [minActivityDays, setMinActivityDays] = useState(0)
  const isFiltered =
    minWorksCount > 0 || minAwardsCount > 0 || minActivityDays > 0

  const { data, loading, error, fetchMore, refetch } = useQuery(
    searchUsersQuery,
    {
      variables: {
        offset: 0,
        limit: PAGE_SIZE,
        where: {
          search: props.query,
          orderBy,
          sort,
          ...(minWorksCount > 0 ? { minWorksCount } : {}),
          ...(minAwardsCount > 0 ? { minAwardsCount } : {}),
          ...(minActivityDays > 0 ? { minActivityDays } : {}),
        },
        ratings: props.isSensitiveMode ? ["R18"] : ["G", "R15"],
      },
      onCompleted: (result) => setHasMore(result.users.length >= PAGE_SIZE),
    },
  )

  const users = data?.users ?? []

  const controls = (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Select
        value={orderBy}
        onValueChange={(value) => setOrderBy(value as UserSearchOrderBy)}
      >
        <SelectTrigger
          className="h-9 w-auto min-w-32 rounded-full"
          aria-label={tl({ message: `並び順`, context: "Sort by" })}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ORDER_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {i18n._(option.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {orderBy !== "RELEVANCE" && (
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-1 rounded-full"
          onClick={() => setSort(sort === "DESC" ? "ASC" : "DESC")}
        >
          {sort === "DESC" ? (
            <ArrowDownWideNarrow className="size-4" />
          ) : (
            <ArrowUpNarrowWide className="size-4" />
          )}
          {sort === "DESC" ? tl`多い順` : tl`少ない順`}
        </Button>
      )}
      <Select
        value={String(minWorksCount)}
        onValueChange={(value) => setMinWorksCount(Number(value))}
      >
        <SelectTrigger
          className="h-9 w-auto min-w-28 rounded-full"
          aria-label={tl`投稿数`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {WORKS_OPTIONS.map((count) => (
            <SelectItem key={count} value={String(count)}>
              {count === 0 ? tl`投稿数: 指定なし` : tl`投稿 ${count} 件以上`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={String(minAwardsCount)}
        onValueChange={(value) => setMinAwardsCount(Number(value))}
      >
        <SelectTrigger
          className="h-9 w-auto min-w-28 rounded-full"
          aria-label={tl`入賞数`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {AWARDS_OPTIONS.map((count) => (
            <SelectItem key={count} value={String(count)}>
              {count === 0 ? tl`入賞: 指定なし` : tl`入賞 ${count} 回以上`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={String(minActivityDays)}
        onValueChange={(value) => setMinActivityDays(Number(value))}
      >
        <SelectTrigger
          className="h-9 w-auto min-w-28 rounded-full"
          aria-label={tl`活動期間`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ACTIVITY_OPTIONS.map((option) => (
            <SelectItem key={option.days} value={String(option.days)}>
              {i18n._(option.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isFiltered && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 rounded-full"
          onClick={() => {
            setMinWorksCount(0)
            setMinAwardsCount(0)
            setMinActivityDays(0)
          }}
        >
          {tl`絞り込みを解除`}
        </Button>
      )}
    </div>
  )

  const loadMore = async () => {
    setIsLoadingMore(true)
    try {
      const result = await fetchMore({
        variables: { offset: users.length },
        updateQuery: (prev, { fetchMoreResult }) => {
          const known = new Set(prev.users.map((user) => user.id))
          return {
            users: [
              ...prev.users,
              ...fetchMoreResult.users.filter((user) => !known.has(user.id)),
            ],
          }
        },
      })
      setHasMore(result.data.users.length >= PAGE_SIZE)
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (loading && users.length === 0) {
    return (
      <div className="space-y-3">
        {controls}
        {Array.from({ length: 6 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (error && users.length === 0) {
    return (
      <div>
        {controls}
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center text-sm">
          <p>{tl`ユーザーを読み込めませんでした`}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tl`もう一度読み込む`}
          </Button>
        </div>
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div>
        {controls}
        <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed p-6">
          <PictorChanSays>
            {isFiltered
              ? tl`条件に合う「${props.query}」のユーザーは見つかりませんでした。絞り込みをゆるめてみてください`
              : tl`「${props.query}」のユーザーは見つかりませんでした。名前やユーザー ID の一部でも探せますよ！`}
          </PictorChanSays>
        </div>
      </div>
    )
  }

  return (
    <div>
      {controls}
      <ul className="divide-y">
        {users.map((user) => (
          <li key={user.id} className="flex flex-col gap-3 py-4">
            <div className="flex items-center gap-3">
              <Link
                to={`${props.pagePrefix}/users/${user.login}`}
                className="shrink-0"
              >
                <UserAvatarWithFrame
                  alt={user.name}
                  frame={user.avatarFrame}
                  isAnimated={false}
                  sizeClassName="size-12"
                  src={toIconImageUrl(user.iconUrl)}
                />
              </Link>
              <Link
                to={`${props.pagePrefix}/users/${user.login}`}
                className="min-w-0 flex-1"
              >
                <p className="truncate font-bold">{user.name}</p>
                <p className="truncate text-muted-foreground text-xs">
                  @{user.login}
                </p>
                {(user.worksCount > 0 || user.awardsCount > 0) && (
                  <p className="mt-0.5 text-muted-foreground text-xs">
                    {tl`投稿 ${user.worksCount}・入賞 ${user.awardsCount}`}
                  </p>
                )}
                {user.biography && (
                  <p className="mt-0.5 line-clamp-1 text-muted-foreground text-xs">
                    {user.biography}
                  </p>
                )}
              </Link>
              <FollowButton
                targetUserId={user.id}
                isFollow={user.isFollowee}
                isFollower={user.isFollower}
                targetUserName={user.name}
                className="w-auto shrink-0 px-4"
              />
            </div>
            {user.works && user.works.length > 0 && (
              <div className="grid grid-cols-4 gap-1.5 sm:max-w-md">
                {user.works.map((work) => (
                  <Link
                    key={work.id}
                    to={`${props.pagePrefix}/posts/${work.id}`}
                    className="block aspect-square overflow-hidden rounded-md bg-muted"
                  >
                    <img
                      src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                      alt={t.workTitle(work.title, work.enTitle, work)}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {hasMore && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="outline"
            className="h-11 rounded-full px-8"
            disabled={isLoadingMore}
            onClick={loadMore}
          >
            {isLoadingMore
              ? tl`読み込み中…`
              : tl({ message: `もっと見る`, context: "Load more" })}
          </Button>
        </div>
      )}
    </div>
  )
}

const searchUsersQuery = graphql(
  `query SearchPageUsers(
    $offset: Int!,
    $limit: Int!,
    $where: UsersWhereInput,
    $ratings: [Rating!]
  ) {
    users(offset: $offset, limit: $limit, where: $where) {
      id
      login
      name
      iconUrl
      biography
      isFollowee
      isFollower
      worksCount
      awardsCount
      avatarFrame {
        id
        frameType
        backgroundStyle
        overlayImageUrl
        borderPadding
      }
      works(offset: 0, limit: 4, where: { ratings: $ratings }) {
        id
        title
        enTitle
        titleTranslations { locale text }
        sourceLocale
        smallThumbnailImageURL
      }
    }
  }`,
)
