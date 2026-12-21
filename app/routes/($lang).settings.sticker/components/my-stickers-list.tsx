import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  DownloadIcon,
  ImageUpIcon,
  Loader2Icon,
  LockIcon,
  SearchIcon,
  StampIcon,
  StoreIcon,
  WandSparklesIcon,
} from "lucide-react"
import { lazy, Suspense, useContext, useEffect, useState } from "react"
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
import { Skeleton } from "~/components/ui/skeleton"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { AddStickerDialog } from "~/routes/($lang)._main.posts.$post._index/components/add-sticker-dialog"
import {
  MyStickerDialog,
  MyStickerFragment,
  type MyStickerTab,
  toStickerTitle,
} from "~/routes/($lang).settings.sticker/components/my-sticker-dialog"
import { toResizedImageUrl } from "~/utils/resized-image-url"

// 作成ツールはとても大きいので、開いたときに読み込む
const StickerCreator = lazy(() =>
  import(
    "~/routes/($lang)._main.stickers._index/components/sticker-creator"
  ).then((module) => ({ default: module.StickerCreator })),
)

const PER_PAGE = 60

const TABS = [
  {
    param: "added",
    value: "DOWNLOADED",
    label: msg`マイスタンプ`,
    hint: msg`広場から追加したスタンプです。標準の5種類は追加しなくても使えます。`,
  },
  {
    param: "private",
    value: "PRIVATE_CREATED",
    label: msg`作成（非公開）`,
    hint: msg`自分だけが使えます。押すと見え方の確認や公開ができます。`,
  },
  {
    param: "public",
    value: "PUBLIC_CREATED",
    label: msg`作成（公開）`,
    hint: msg`広場に並んでいて、誰でも追加して使えます。`,
  },
] as const

/**
 * 設定のスタンプ一覧。タブ、検索、並び順、ページは URL に残す
 */
export function MyStickersList() {
  const authContext = useContext(AuthContext)
  const { t: tl, i18n } = useLingui()

  const [searchParams, setSearchParams] = useSearchParams()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isCreatorOpen, setIsCreatorOpen] = useState(false)

  const isSkipped = authContext.isLoading || authContext.isNotLoggedIn

  const { data: countsData, refetch: refetchCounts } = useQuery(countsQuery, {
    skip: isSkipped,
    fetchPolicy: "cache-and-network",
  })

  const counts = countsData?.viewer

  const countOf = (tab: MyStickerTab) => {
    if (counts === undefined || counts === null) return null
    if (tab === "DOWNLOADED") return counts.downloadedCount
    if (tab === "PRIVATE_CREATED") return counts.privateCount
    return counts.publicCount
  }

  const toDefaultTab = (): MyStickerTab => {
    // 追加したスタンプがなければ、中身のあるタブを最初に見せる
    if (countOf("DOWNLOADED") !== 0) return "DOWNLOADED"
    if ((countOf("PRIVATE_CREATED") ?? 0) > 0) return "PRIVATE_CREATED"
    if ((countOf("PUBLIC_CREATED") ?? 0) > 0) return "PUBLIC_CREATED"
    return "DOWNLOADED"
  }

  const tab =
    TABS.find((item) => item.param === searchParams.get("tab"))?.value ??
    toDefaultTab()
  const currentTab = TABS.find((item) => item.value === tab) ?? TABS[0]

  const search = searchParams.get("q") ?? ""
  const sort = searchParams.get("sort") === "used" ? "used" : "added"
  // 使える・使えないの絞り込み（作者が非公開にしたものがあるのは追加したスタンプだけ）
  const usableParam = searchParams.get("usable")
  const usable: "all" | "yes" | "no" =
    tab !== "DOWNLOADED"
      ? "all"
      : usableParam === "yes"
        ? "yes"
        : usableParam === "no"
          ? "no"
          : "all"
  const unusableCount = counts?.unusableCount ?? 0
  const page = Math.max(
    Number.parseInt(searchParams.get("page") ?? "0") || 0,
    0,
  )

  const updateParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    // ページ以外を変えたら最初のページに戻す
    next.delete("page")
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }

  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    if (searchInput === search) return
    const timer = setTimeout(() => {
      updateParams({ q: searchInput === "" ? null : searchInput })
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  const {
    data: currentData,
    previousData,
    loading,
    refetch: refetchList,
  } = useQuery(stickersQuery, {
    skip: isSkipped,
    fetchPolicy: "cache-and-network",
    variables: {
      limit: PER_PAGE,
      offset: page * PER_PAGE,
      // DATE_CREATED は標準スタンプが先頭に混ざるので使わない
      orderBy: sort === "used" ? "DATE_USED" : "DATE_DOWNLOADED",
      where: {
        savedTypes: [tab],
        ...(search !== "" && { search }),
        ...(usable !== "all" && { isUsable: usable === "yes" }),
      },
    },
  })

  const data = currentData ?? previousData
  const stickers = data?.viewer?.userStickers
  const totalCount = data?.viewer?.userStickersCount ?? 0
  const selected = stickers?.find((sticker) => sticker.id === selectedId)

  const refetch = () => {
    void refetchList()
    void refetchCounts()
  }

  // 最後のページの最後の1枚を消したら、前のページに戻す
  useEffect(() => {
    if (page > 0 && stickers?.length === 0 && currentData !== undefined) {
      updateParams({})
    }
  }, [page, stickers?.length, currentData])

  return (
    <div className="space-y-4 pb-8">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button
          className="h-10 gap-1.5 rounded-full"
          aria-expanded={isCreatorOpen}
          onClick={() => setIsCreatorOpen((value) => !value)}
        >
          <WandSparklesIcon className="size-4" />
          {tl`ツールで作る`}
        </Button>
        <AddStickerDialog
          onAddedSicker={(isPublic) => {
            refetch()
            updateParams({
              tab: isPublic ? "public" : "private",
              q: null,
              sort: null,
            })
          }}
        >
          <Button variant="secondary" className="h-10 gap-1.5 rounded-full">
            <ImageUpIcon className="size-4" />
            {tl`画像から作る`}
          </Button>
        </AddStickerDialog>
        <Button
          variant="ghost"
          className="col-span-2 h-10 gap-1.5 rounded-full sm:ml-auto"
          asChild
        >
          <Link to="/stickers">
            <StoreIcon className="size-4" />
            {tl`スタンプ広場でさがす`}
          </Link>
        </Button>
      </div>

      {isCreatorOpen && (
        <Suspense
          fallback={
            <div className="flex h-40 items-center justify-center rounded-xl border">
              <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
            </div>
          }
        >
          <StickerCreator
            onClose={() => {
              setIsCreatorOpen(false)
              refetch()
            }}
          />
        </Suspense>
      )}

      <div
        role="tablist"
        aria-label={tl`スタンプの種類`}
        className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
      >
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => updateParams({ tab: item.param, usable: null })}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 font-medium text-sm transition-colors",
              tab === item.value
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {i18n._(item.label)}
            <span className="text-xs tabular-nums opacity-70">
              {countOf(item.value)?.toLocaleString() ?? "-"}
            </span>
          </button>
        ))}
      </div>

      <p className="text-muted-foreground text-xs leading-5">
        {i18n._(currentTab.hint)}
      </p>

      <div className="flex flex-wrap gap-2">
        <div className="relative basis-full sm:min-w-48 sm:flex-1 sm:basis-0">
          <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={tl`タイトルで検索`}
            aria-label={tl`タイトルで検索`}
            className="h-10 pl-9"
          />
        </div>
        <Select
          value={sort}
          onValueChange={(value) =>
            updateParams({ sort: value === "used" ? "used" : null })
          }
        >
          <SelectTrigger
            className="h-10 flex-1 sm:w-36 sm:flex-none"
            aria-label={tl`並び順`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="added">{tl`追加が新しい順`}</SelectItem>
            <SelectItem value="used">{tl`最近使った順`}</SelectItem>
          </SelectContent>
        </Select>
        {tab === "DOWNLOADED" && (
          <Select
            value={usable}
            onValueChange={(value) =>
              updateParams({ usable: value === "all" ? null : value })
            }
          >
            <SelectTrigger
              className="h-10 flex-1 sm:w-44 sm:flex-none"
              aria-label={tl`使えるかで絞り込む`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{tl`すべて`}</SelectItem>
              <SelectItem value="yes">{tl`使えるもの`}</SelectItem>
              <SelectItem value="no">
                {tl`使えないもの（${unusableCount.toLocaleString()}）`}
              </SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      {/* 使えなくなったスタンプをまとめて見る入口（多く追加している人ほど一覧に埋もれるため） */}
      {tab === "DOWNLOADED" && usable === "all" && unusableCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/5 px-3 py-2.5 text-sm">
          <LockIcon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="min-w-0 flex-1">
            {tl`作者が非公開にして使えなくなったスタンプが ${unusableCount.toLocaleString()} 個あります`}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="h-8 shrink-0 rounded-full"
            onClick={() => updateParams({ usable: "no" })}
          >
            {tl`まとめて見る`}
          </Button>
        </div>
      )}
      {usable === "no" && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-muted/50 px-3 py-2.5 text-sm">
          <p className="min-w-0 flex-1 text-muted-foreground">
            {tl`使えなくなったスタンプだけを表示しています。開いて「マイスタンプから外す」で整理できます`}
          </p>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 shrink-0 rounded-full"
            onClick={() => updateParams({ usable: null })}
          >
            {tl`すべて表示に戻す`}
          </Button>
        </div>
      )}

      {stickers === undefined && (
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 md:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => index).map((index) => (
            <Skeleton key={index} className="aspect-square rounded-2xl" />
          ))}
        </div>
      )}

      {stickers !== undefined && stickers.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <StampIcon className="size-8 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">
            {search !== ""
              ? tl`「${search}」に合うスタンプはありません`
              : usable === "no"
                ? tl`使えなくなったスタンプはありません`
                : usable === "yes"
                  ? tl`使えるスタンプはありません`
                  : tab === "DOWNLOADED"
                    ? tl`まだ追加したスタンプはありません`
                    : tl`このタブのスタンプはまだありません`}
          </p>
          {search === "" && tab === "DOWNLOADED" && (
            <Button variant="secondary" className="rounded-full" asChild>
              <Link to="/stickers">{tl`スタンプ広場を見る`}</Link>
            </Button>
          )}
        </div>
      )}

      {stickers !== undefined && stickers.length > 0 && (
        <div
          className={cn(
            "grid grid-cols-3 gap-x-2 gap-y-4 transition-opacity sm:grid-cols-4 md:grid-cols-5",
            loading && currentData === undefined && "opacity-60",
          )}
        >
          {stickers.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() => setSelectedId(sticker.id)}
              className="group min-w-0 text-left"
            >
              <div className="relative overflow-hidden rounded-2xl bg-muted/60 transition group-hover:bg-muted">
                <img
                  className={cn(
                    "aspect-square w-full object-contain p-1.5 transition-transform duration-200 group-hover:scale-105",
                    !sticker.isUsable && "opacity-35 grayscale",
                  )}
                  src={toResizedImageUrl(sticker.imageUrl, 240) ?? ""}
                  alt={toStickerTitle(sticker.title)}
                  width={240}
                  height={240}
                  loading="lazy"
                  decoding="async"
                />
                {tab === "PRIVATE_CREATED" && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-background/90 p-1">
                    <LockIcon className="size-3" />
                  </span>
                )}
                {sticker.isDeleted && (
                  <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-full bg-background/90 px-2 py-0.5 font-medium text-[11px] text-muted-foreground">
                    <span className="truncate">{tl`非公開済み`}</span>
                  </span>
                )}
                {!sticker.isDeleted && !sticker.isUsable && (
                  <span className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-center gap-1 rounded-full bg-background/90 px-2 py-0.5 font-medium text-[11px] text-muted-foreground">
                    <LockIcon className="size-3 shrink-0" />
                    <span className="truncate">
                      {tl`非公開になり使えません`}
                    </span>
                  </span>
                )}
              </div>
              <p
                className={cn(
                  "mt-1.5 truncate font-medium text-sm",
                  toStickerTitle(sticker.title) === "" &&
                    "text-muted-foreground",
                )}
              >
                {toStickerTitle(sticker.title) || tl`タイトルなし`}
              </p>
              {tab !== "PRIVATE_CREATED" && (
                <p className="flex items-center gap-2.5 text-muted-foreground text-xs tabular-nums">
                  <span
                    className="flex items-center gap-0.5"
                    title={tl`追加された数`}
                  >
                    <DownloadIcon className="size-3" />
                    {sticker.downloadsCount}
                  </span>
                  <span
                    className="flex items-center gap-0.5"
                    title={tl`使われた数`}
                  >
                    <StampIcon className="size-3" />
                    {sticker.usesCount}
                  </span>
                </p>
              )}
            </button>
          ))}
        </div>
      )}

      <ResponsivePagination
        perPage={PER_PAGE}
        maxCount={totalCount}
        currentPage={page}
        maxPages={Math.ceil(totalCount / PER_PAGE)}
        onPageChange={(nextPage) => {
          const next = new URLSearchParams(searchParams)
          if (nextPage === 0) {
            next.delete("page")
          } else {
            next.set("page", nextPage.toString())
          }
          setSearchParams(next, { preventScrollReset: true })
        }}
      />

      {selected !== undefined && (
        <MyStickerDialog
          key={selected.id}
          sticker={selected}
          tab={tab}
          onClose={() => setSelectedId(null)}
          onChanged={refetch}
        />
      )}
    </div>
  )
}

const countsQuery = graphql(
  `query ViewerMyStickerCounts {
    viewer {
      id
      downloadedCount: userStickersCount(where: { savedTypes: [DOWNLOADED] })
      privateCount: userStickersCount(where: { savedTypes: [PRIVATE_CREATED] })
      publicCount: userStickersCount(where: { savedTypes: [PUBLIC_CREATED] })
      unusableCount: userStickersCount(where: { savedTypes: [DOWNLOADED], isUsable: false })
    }
  }`,
)

const stickersQuery = graphql(
  `query ViewerMyStickers($offset: Int!, $limit: Int!, $orderBy: StickerOrderBy, $where: UserStickersWhereInput) {
    viewer {
      id
      userStickers(offset: $offset, limit: $limit, orderBy: $orderBy, where: $where) {
        ...MySticker
      }
      userStickersCount(where: $where)
    }
  }`,
  [MyStickerFragment],
)
