import { useApolloClient } from "@apollo/client/index"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { Bookmark, Search, Users, X } from "lucide-react"
import { useContext, useEffect, useMemo, useState } from "react"
import {
  appPillRowClassName,
  appPillTabClassName,
} from "~/components/app/app-pill-tab"
import type { AlbumsIndexData } from "~/components/album/albums-index-loader.server"
import {
  ALBUMS_PER_PAGE,
  type AlbumsOrderParam,
  type AlbumsTypeParam,
  toAlbumsWhere,
} from "~/components/album/albums-index-params"
import {
  AlbumsIndexCountQuery,
  AlbumsIndexQuery,
} from "~/components/album/albums-index-query"
import { AlbumsRecommendShelves } from "~/components/album/albums-recommend-shelves"
import { PublicAlbumList } from "~/components/album/public-album-list"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { ViewerRatingToggle } from "~/components/viewer-rating-toggle"
import { AuthContext } from "~/contexts/auth-context"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  SERVER_ALBUMS_RATINGS,
  SERVER_SENSITIVE_ALBUMS_RATINGS,
} from "~/routes/($lang).albums._index/albums-rating"
import { isSameRatings } from "~/utils/viewer-ratings"

const ORDER_LABELS: Record<AlbumsOrderParam, MessageDescriptor> = {
  DATE_UPDATED: msg`更新が新しい順`,
  DATE_CREATED: msg`作成が新しい順`,
  LIKES_COUNT: msg({ message: "人気順", context: "Most liked" }),
}

const TYPE_TABS: { value: AlbumsTypeParam | null; label: MessageDescriptor }[] =
  [
    { value: null, label: msg({ message: "すべて", context: "All" }) },
    { value: "novel", label: msg({ message: `小説`, context: "Novels" }) },
    { value: "column", label: msg`コラム` },
  ]

type Props = {
  data: AlbumsIndexData
}

/**
 * シリーズの一覧（全年齢の /albums と R18 の /r/albums で同じ作り）
 * 検索・フォロー中・お気に入り・小説/コラム・タグ・並び順・R-15/R18G の切り替え。
 * 1 ページ目で条件がないときは、上におすすめの棚（あなたにおすすめ・タグ・新着・人気）を出す
 */
export function AlbumsIndexPage(props: Props) {
  const { t: tl, i18n } = useLingui()
  const { data } = props
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const apolloClient = useApolloClient()
  const authContext = useContext(AuthContext)
  const [searchText, setSearchText] = useState(data.search ?? "")
  const searchWord = data.search
  const [viewerAlbums, setViewerAlbums] = useState(data.albums)
  const [viewerAlbumsCount, setViewerAlbumsCount] = useState(data.albumsCount)
  const [isViewerQueryLoading, setIsViewerQueryLoading] = useState(false)

  const basePath = data.isSensitive ? "/r/albums" : "/albums"
  const needsViewerFilters = data.followingOnly || data.favoritesOnly

  // サーバーの一覧は全年齢＋R-15（R18 は R18 だけ）。一覧の上の「R-15」「R18G」ボタンや閲覧の設定で区分が変わるときは画面で取り直す
  const viewerRatings = useViewerRatings()
  const serverRatings = data.isSensitive
    ? SERVER_SENSITIVE_ALBUMS_RATINGS
    : SERVER_ALBUMS_RATINGS
  const listRatings = data.isSensitive
    ? viewerRatings.sensitiveRatings
    : viewerRatings.normalRatings
  const needsRatingList =
    viewerRatings.isReady && !isSameRatings(listRatings, serverRatings)
  const needsClientList = authContext.isLoggedIn || needsRatingList

  useEffect(() => {
    setSearchText(data.search ?? "")
  }, [data.search])

  const clientWhere = useMemo(
    () => ({
      ...toAlbumsWhere(data, listRatings),
      ...(data.followingOnly && { isFollowing: true }),
      ...(data.favoritesOnly && { isWatched: true }),
    }),
    [data, listRatings],
  )

  useEffect(() => {
    if (authContext.isLoading || !viewerRatings.isReady) {
      return
    }

    if (!needsClientList) {
      setViewerAlbums(data.albums)
      setViewerAlbumsCount(data.albumsCount)
      setIsViewerQueryLoading(false)
      return
    }

    let isCancelled = false

    const fetchViewerAlbums = async () => {
      // 条件を変えたら、前の条件の結果を残さずにまずサーバーの結果を出す
      setViewerAlbums(data.albums)
      setViewerAlbumsCount(data.albumsCount)
      setIsViewerQueryLoading(true)

      try {
        const albumsResp = await apolloClient.query({
          query: AlbumsIndexQuery,
          variables: {
            offset: data.page * ALBUMS_PER_PAGE,
            limit: ALBUMS_PER_PAGE,
            where: clientWhere,
          },
          fetchPolicy: "network-only",
        })

        const countResp =
          needsViewerFilters || needsRatingList
            ? await apolloClient.query({
                query: AlbumsIndexCountQuery,
                variables: { where: clientWhere },
                fetchPolicy: "network-only",
              })
            : null

        if (isCancelled) {
          return
        }

        setViewerAlbums(albumsResp.data.albums ?? [])
        setViewerAlbumsCount(
          countResp?.data.albumsCount ?? data.albumsCount ?? 0,
        )
      } catch (error) {
        console.error("Error fetching viewer filtered albums", error)

        if (isCancelled) {
          return
        }

        setViewerAlbums(data.albums)
        setViewerAlbumsCount(data.albumsCount)
      } finally {
        if (!isCancelled) {
          setIsViewerQueryLoading(false)
        }
      }
    }

    fetchViewerAlbums()

    return () => {
      isCancelled = true
    }
  }, [
    apolloClient,
    authContext.isLoading,
    clientWhere,
    data.albums,
    data.albumsCount,
    data.page,
    needsClientList,
    needsRatingList,
    needsViewerFilters,
    viewerRatings.isReady,
  ])

  const isLoggedOutViewerFilter =
    needsViewerFilters && !authContext.isLoggedIn && authContext.isNotLoading

  const albums = isLoggedOutViewerFilter
    ? []
    : needsClientList
      ? viewerAlbums
      : data.albums

  const albumsCount = isLoggedOutViewerFilter
    ? 0
    : needsClientList
      ? viewerAlbumsCount
      : data.albumsCount

  const isClientRefreshing = isViewerQueryLoading

  /** 今の条件に updates を重ねた一覧の URL */
  const toListHref = (updates: Record<string, string | null>) => {
    const nextSearchParams = new URLSearchParams(searchParams)

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        nextSearchParams.delete(key)
      } else {
        nextSearchParams.set(key, value)
      }
    }

    const query = nextSearchParams.toString()
    return query === "" ? basePath : `${basePath}?${query}`
  }

  const updateSearchParams = (updates: Record<string, string | null>) => {
    navigate(toListHref(updates))
  }

  const submitSearch = () => {
    updateSearchParams({
      search: searchText.trim() || null,
      page: null,
    })
  }

  const renderViewerFilterButton = (props: {
    active: boolean
    label: string
    description: string
    icon: React.ReactNode
    paramKey: "following" | "favorites"
  }) => {
    const triggerButton = (
      <Button
        type="button"
        variant={props.active ? "default" : "outline"}
        className="h-9 gap-2 rounded-full px-4"
        onClick={
          authContext.isLoggedIn
            ? () => {
                updateSearchParams({
                  [props.paramKey]: props.active ? null : "1",
                  page: null,
                })
              }
            : undefined
        }
      >
        {props.icon}
        <span>{props.label}</span>
      </Button>
    )

    if (authContext.isLoggedIn) {
      return triggerButton
    }

    if (authContext.isLoading) {
      return (
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-2 rounded-full px-4"
          disabled
        >
          {props.icon}
          <span>{props.label}</span>
        </Button>
      )
    }

    return (
      <LoginDialogButton
        description={props.description}
        triggerChildren={triggerButton}
      />
    )
  }

  const hasFilters =
    data.search !== null ||
    data.followingOnly ||
    data.favoritesOnly ||
    data.tag !== null

  // 1 ページ目で検索・絞り込みをしていないときだけ、おすすめの棚を出す
  const showsShelves = data.page === 0 && !hasFilters

  const typeName =
    data.type === "novel"
      ? tl`小説のシリーズ`
      : data.type === "column"
        ? tl`コラムのシリーズ`
        : tl`すべてのシリーズ`

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <header
        className={cn(
          "space-y-4 rounded-2xl border p-4 md:p-6",
          data.isSensitive
            ? "bg-linear-to-br from-rose-50 via-background to-violet-50 dark:from-rose-950/30 dark:to-violet-950/30"
            : "bg-linear-to-br from-sky-50 via-background to-violet-50 dark:from-sky-950/30 dark:to-violet-950/30",
        )}
      >
        <div className="space-y-1">
          <h1 className="font-bold text-2xl md:text-3xl">
            {data.isSensitive ? tl`R18 のシリーズ` : tl`シリーズ`}
          </h1>
          <p className="text-muted-foreground text-sm">
            {tl`作品をまとめたシリーズを探せます。気に入ったシリーズはブックマークで「お気に入り」に入ります。`}
          </p>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            submitSearch()
          }}
        >
          <div className="relative flex-1">
            <Search
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value)
              }}
              aria-label={tl`シリーズを検索`}
              placeholder={tl`シリーズ名・説明・タグで検索（空白で複数語）`}
              className="h-11 rounded-xl bg-background pr-10 pl-9 text-base md:text-sm"
            />
            {searchText.length > 0 && (
              <button
                type="button"
                className="-translate-y-1/2 absolute top-1/2 right-2 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                aria-label={tl`検索語を消す`}
                onClick={() => {
                  setSearchText("")
                  if (data.search) {
                    updateSearchParams({ search: null, page: null })
                  }
                }}
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Button type="submit" className="h-11 rounded-xl px-5">
            {tl`検索`}
          </Button>
        </form>
        {/* 小説・コラムのシリーズだけの一覧 */}
        <nav
          aria-label={tl`シリーズの種類`}
          className={`w-full sm:w-fit ${appPillRowClassName}`}
        >
          {TYPE_TABS.map((tab) => (
            <Link
              key={tab.value ?? "all"}
              to={toListHref({ type: tab.value, page: null })}
              preventScrollReset={true}
              aria-current={tab.value === data.type ? "page" : undefined}
              className={appPillTabClassName(tab.value === data.type)}
            >
              {i18n._(tab.label)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          {renderViewerFilterButton({
            active: data.followingOnly,
            label: tl`フォロー中`,
            description: tl`フォローしているユーザのシリーズを見るにはログインが必要です。`,
            icon: <Users className="size-4" />,
            paramKey: "following",
          })}
          {renderViewerFilterButton({
            active: data.favoritesOnly,
            label: tl({ message: "お気に入り", context: "Favorites" }),
            description: tl`お気に入りシリーズの一覧を見るにはログインが必要です。`,
            icon: <Bookmark className="size-4" />,
            paramKey: "favorites",
          })}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Select
              value={data.orderBy}
              onValueChange={(value) => {
                updateSearchParams({
                  orderBy: value === "DATE_UPDATED" ? null : value,
                  page: null,
                })
              }}
            >
              <SelectTrigger
                className="h-9 w-36 rounded-full bg-background"
                aria-label={tl({ message: "並び順", context: "Sort order" })}
              >
                <SelectValue
                  placeholder={tl({ message: "並び順", context: "Sort order" })}
                />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(ORDER_LABELS) as AlbumsOrderParam[]).map(
                  (value) => (
                    <SelectItem key={value} value={value}>
                      {i18n._(ORDER_LABELS[value])}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            {/* 作品の一覧と同じ、R-15（R18 の一覧では R18G）をその場で出す・隠すボタン */}
            <ViewerRatingToggle
              mode={data.isSensitive ? "sensitive" : "normal"}
              divider="start"
            />
          </div>
        </div>
      </header>
      {showsShelves && (
        <AlbumsRecommendShelves
          isSensitive={data.isSensitive}
          type={data.type}
          ratings={listRatings}
          toListHref={toListHref}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm" aria-live="polite">
          {showsShelves && (
            <span className="mr-2 font-bold text-base md:text-lg">
              {typeName}
            </span>
          )}
          {data.tag !== null && (
            <span className="mr-1 font-bold">#{data.tag}</span>
          )}
          {data.search ? (
            <>
              <span className="font-bold">「{data.search}」</span>
              {tl`の検索結果 `}
            </>
          ) : null}
          <span className="font-bold">{albumsCount.toLocaleString()}</span>
          {tl({ message: "件", context: " series" })}
          {isClientRefreshing && (
            <span className="ml-2 text-muted-foreground">
              {tl`読み込み中…`}
            </span>
          )}
        </p>
        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            onClick={() => {
              setSearchText("")
              navigate(
                data.type === null ? basePath : `${basePath}?type=${data.type}`,
              )
            }}
          >
            <X className="size-4" />
            {tl({ message: "条件をクリア", context: "Clear filters" })}
          </Button>
        )}
      </div>
      {isLoggedOutViewerFilter && (
        <div className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground text-sm">
          {tl`フォロー中・お気に入りのシリーズを見るにはログインが必要です。`}
        </div>
      )}
      <div
        className={
          isClientRefreshing
            ? "pointer-events-none opacity-60 transition"
            : "transition"
        }
      >
        {albums.length > 0 ? (
          <PublicAlbumList albums={albums} />
        ) : (
          !isClientRefreshing &&
          !(needsViewerFilters && !authContext.isLoggedIn) && (
            <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground text-sm">
              {searchWord
                ? tl`「${searchWord}」に一致するシリーズは見つかりませんでした。別の言葉でお試しください。`
                : tl`条件に一致するシリーズはありません。`}
            </div>
          )
        )}
      </div>
      <ResponsivePagination
        perPage={ALBUMS_PER_PAGE}
        maxCount={albumsCount}
        currentPage={data.page}
        onPageChange={(page) => {
          updateSearchParams({ page: String(page) })
        }}
      />
    </div>
  )
}
