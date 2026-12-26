import { useLingui } from "@lingui/react/macro"
import { type ApolloClient, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { MinusIcon, PlusIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { AuthContext } from "~/contexts/auth-context"
import { useFocusTimeout } from "~/hooks/use-focus-timeout"
import { usePinnedStickers } from "~/hooks/use-pinned-stickers"
import { AddStickerButton } from "~/routes/($lang)._main.posts.$post._index/components/add-sticker-button"
import { StickerBulkGrid } from "~/routes/($lang)._main.posts.$post._index/components/sticker-bulk-grid"
import {
  StickerButton,
  StickerButtonFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/sticker-button"
import { StickerCreatorGroups } from "~/routes/($lang)._main.posts.$post._index/components/sticker-creator-groups"
import {
  StickerDialogOptions,
  useStickerViewMode,
} from "~/routes/($lang)._main.posts.$post._index/components/sticker-dialog-options"
import { isStickerListLoadFailed } from "~/routes/($lang)._main.posts.$post._index/utils/sticker-list-load-state"

type Props = {
  isOpen: boolean
  onClose(): void
  onSend(stickerId: string, stickerImageURL: string): void
  isTargetUserBlocked?: boolean
}

/**
 * クッキーの値を取得する関数
 */
function getCookie(name: string) {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop()?.split(";").shift()
  return undefined
}

/**
 * クッキーに値を設定する関数
 */
function setCookie(name: string, value: string, days: number) {
  if (typeof document === "undefined") return

  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  const cookieString = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`

  try {
    // biome-ignore lint/complexity/useLiteralKeys: Legacy cookie API required for compatibility
    document["cookie"] = cookieString
  } catch (error) {
    console.warn("Failed to set cookie:", error)
  }
}

/**
 * スタンプ送信ダイアログ
 */
export function StickerDialog(props: Props) {
  const appContext = useContext(AuthContext)

  const [createdSortStickerPage, setCreatedSortStickerPage] = useState(0)

  const [type, setType] = useState("CREATED")

  const { viewMode, toggleViewMode } = useStickerViewMode()

  const [isPinEditing, setIsPinEditing] = useState(false)

  const { pinnedStickers, isPinned, togglePin } = usePinnedStickers({
    skip: !props.isOpen,
  })

  // スクロール位置を保持するためのref
  const scrollAreaRef = useRef<React.ElementRef<typeof ScrollArea>>(null)
  const [savedScrollPositions, setSavedScrollPositions] = useState<
    Record<number, number>
  >({})

  const maxStickersPage = 120

  const orderBy =
    type === "RELATED"
      ? "DATE_USED"
      : type === "CREATOR"
        ? "CREATOR"
        : "DATE_CREATED"

  const {
    data: stickers = null,
    refetch,
    error: stickersError,
    loading: isStickersLoading,
  } = useQuery(viewerUserStickersQuery, {
    skip: !props.isOpen || appContext.isNotLoggedIn || viewMode === "BULK",
    variables: {
      limit: maxStickersPage,
      offset: createdSortStickerPage * maxStickersPage,
      orderBy,
      withCreator: orderBy === "CREATOR",
    },
    // 一度開いたら前回の一覧をすぐ出し、裏で新しくする
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: true,
    errorPolicy: "all",
  })

  const {
    data: stickersCount = null,
    refetch: refetchCount,
    loading: isCountLoading,
  } = useQuery(viewerUserStickersCountQuery, {
    skip: !props.isOpen || appContext.isNotLoggedIn,
    errorPolicy: "all",
  })

  const maxCount = stickersCount?.viewer?.userStickersCount ?? 0

  const { t } = useLingui()

  // フォーカスタイムアウト検知
  const isTimeout = useFocusTimeout()

  // ログインの確認が終わる前に読んだ結果（空・ページ数なし）が残らないよう、開いたときと
  // ログインが分かったときに読み直す。Discord #不具合 サントリナさん 1586407846881525883
  useEffect(() => {
    if (props.isOpen && appContext.isLoggedIn && !appContext.isLoading) {
      if (viewMode !== "BULK") void refetch()
      void refetchCount()
    }
  }, [
    props.isOpen,
    appContext.isLoggedIn,
    appContext.isLoading,
    viewMode,
    refetch,
    refetchCount,
  ])

  // 一覧は出ているのにページ数が読めていないとき（ページ切り替えが出ない）は 2 回まで読み直す
  const countRetryRef = useRef(0)
  const hasStickers = (stickers?.viewer?.userStickers?.length ?? 0) > 0
  const hasCount = stickersCount?.viewer?.userStickersCount !== undefined
  useEffect(() => {
    if (!props.isOpen) {
      countRetryRef.current = 0
      return
    }
    if (
      hasStickers &&
      !hasCount &&
      !isCountLoading &&
      countRetryRef.current < 2
    ) {
      countRetryRef.current += 1
      void refetchCount()
    }
  }, [props.isOpen, hasStickers, hasCount, isCountLoading, refetchCount])

  // 一覧を読めなかったとき（ログインが伝わらず viewer が空など）は、再読み込みを押さなくても 2 回まで読み直す
  const isListFailed =
    viewMode !== "BULK" &&
    isStickerListLoadFailed({
      hasError: stickersError !== undefined,
      isLoaded: stickers !== null,
      hasViewer: (stickers?.viewer ?? null) !== null,
      stickerCount: stickers?.viewer?.userStickers?.length ?? 0,
      totalCount: stickersCount?.viewer?.userStickersCount ?? null,
    })
  const listRetryRef = useRef(0)
  useEffect(() => {
    if (!props.isOpen) {
      listRetryRef.current = 0
      return
    }
    if (
      isListFailed &&
      !isStickersLoading &&
      appContext.isLoggedIn &&
      !appContext.isLoading &&
      listRetryRef.current < 2
    ) {
      listRetryRef.current += 1
      void refetch()
      void refetchCount()
    }
  }, [
    props.isOpen,
    isListFailed,
    isStickersLoading,
    appContext.isLoggedIn,
    appContext.isLoading,
    refetch,
    refetchCount,
  ])

  // フォーカスタイムアウト時の自動リフレッシュ
  useEffect(() => {
    if (isTimeout && props.isOpen && appContext.login) {
      console.log("Focus timeout detected, refreshing stickers...")
      refetch().catch((error) => {
        console.warn("Failed to refresh stickers after timeout:", error)
      })
    }
  }, [isTimeout, props.isOpen, appContext.login, refetch])

  // サイズ設定
  const sizeOptions: Array<80 | 100 | 120> = [80, 100, 120]
  const [sizeIndex, setSizeIndex] = useState(1)

  // クッキーからサイズ設定を読み込み
  useEffect(() => {
    const savedSizeIndex = getCookie("stickerSizeIndex")
    if (savedSizeIndex !== undefined) {
      setSizeIndex(Number.parseInt(savedSizeIndex, 10))
    }
  }, [])

  // サイズ設定をクッキーに保存
  useEffect(() => {
    setCookie("stickerSizeIndex", sizeIndex.toString(), 365)
  }, [sizeIndex])

  const decreaseSize = () => {
    setSizeIndex((prevIndex) => Math.max(prevIndex - 1, 0))
  }

  const increaseSize = () => {
    setSizeIndex((prevIndex) => Math.min(prevIndex + 1, sizeOptions.length - 1))
  }

  // スクロール位置の保存
  const saveScrollPosition = () => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]",
      )
      if (scrollElement) {
        setSavedScrollPositions((prev) => ({
          ...prev,
          [createdSortStickerPage]: scrollElement.scrollTop,
        }))
      }
    }
  }

  // スクロール位置の復元
  const restoreScrollPosition = () => {
    if (
      scrollAreaRef.current &&
      savedScrollPositions[createdSortStickerPage] !== undefined
    ) {
      const scrollElement = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]",
      )
      if (scrollElement) {
        setTimeout(() => {
          scrollElement.scrollTop = savedScrollPositions[createdSortStickerPage]
        }, 50) // DOMの更新を待つ
      }
    }
  }

  // ページ変更時にスクロール位置を保存
  const handlePageChange = (page: number) => {
    saveScrollPosition()
    setCreatedSortStickerPage(page)
  }

  // ページ変更後にスクロール位置を復元
  useEffect(() => {
    restoreScrollPosition()
  }, [createdSortStickerPage, stickers])

  // ダイアログが閉じられる時にスクロール位置をリセット
  useEffect(() => {
    if (!props.isOpen) {
      setSavedScrollPositions({})
    }
  }, [props.isOpen])

  useEffect(() => {
    setCreatedSortStickerPage(0)
  }, [type])

  const sizeMap = {
    80: "large",
    100: "x-large",
    120: "2x-large",
  } as const
  const stickerSize = sizeMap[sizeOptions[sizeIndex]]

  const renderSticker = (sticker: {
    id: string
    title: string
    imageUrl: string | null
    isUsable?: boolean
  }) => (
    <StickerButton
      key={sticker.id}
      imageUrl={sticker.imageUrl ?? ""}
      title={sticker.title}
      onClick={() => {
        if (isPinEditing) {
          togglePin(sticker)
          return
        }
        if (sticker.isUsable === false) {
          toast(
            t`このスタンプは作者が非公開にしたため使えません。「設定 > スタンプ」の「マイスタンプ」から外せます`,
          )
          return
        }
        if (!props.isTargetUserBlocked) {
          props.onSend(sticker.id, sticker.imageUrl ?? "")
          props.onClose()
        }
      }}
      size={stickerSize}
      disabled={props.isTargetUserBlocked && !isPinEditing}
      isPinned={isPinned(sticker.id)}
      isUnusable={sticker.isUsable === false}
    />
  )

  return (
    <Dialog onOpenChange={props.onClose} open={props.isOpen}>
      <DialogContent className="flex h-[80vh] min-h-[32vw] w-[80vw] min-w-[80vw] flex-col px-2">
        <DialogHeader>
          <DialogTitle>
            {t({ message: `スタンプ`, context: "Stickers" })}
          </DialogTitle>
        </DialogHeader>
        {props.isTargetUserBlocked && (
          <div className="mb-4 rounded-md bg-gray-100 p-3 text-gray-600 text-sm dark:bg-gray-800 dark:text-gray-400">
            {t`ブロック中のユーザーにはスタンプを送信できません`}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={type} defaultValue={"CREATED"}>
            <TabsList>
              <TabsTrigger
                onClick={() => {
                  setType("CREATED")
                }}
                className="w-full"
                value="CREATED"
              >
                {t`保存日`}
              </TabsTrigger>
              <TabsTrigger
                onClick={() => {
                  setType("RELATED")
                }}
                className="w-full"
                value="RELATED"
              >
                {t`最近の使用`}
              </TabsTrigger>
              <TabsTrigger
                onClick={() => {
                  setType("CREATOR")
                }}
                className="w-full"
                value="CREATOR"
              >
                {t`作成者別`}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex items-center space-x-2">
            <Button size="icon" variant={"secondary"} onClick={increaseSize}>
              <PlusIcon className="w-8" />
            </Button>
            <Button size="icon" variant={"secondary"} onClick={decreaseSize}>
              <MinusIcon className="w-8" />
            </Button>
          </div>
          <StickerDialogOptions
            viewMode={viewMode}
            onToggleViewMode={toggleViewMode}
            isPinEditing={isPinEditing}
            onTogglePinEditing={() => setIsPinEditing((value) => !value)}
            pinnedCount={pinnedStickers.length}
          />
        </div>
        {/* 通信が一時的に切れて一覧を読めなかったとき、空のままにせず読み直せるようにする */}
        {isListFailed &&
          !isStickersLoading &&
          !appContext.isLoading &&
          appContext.isLoggedIn && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-muted-foreground text-sm">
              <span>{t`スタンプを読み込めませんでした`}</span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  void refetch()
                  void refetchCount()
                }}
              >
                {t`再読み込み`}
              </Button>
            </div>
          )}
        <ScrollArea
          ref={scrollAreaRef}
          className="-mr-2 min-h-0 flex-1 [&_[data-radix-scroll-area-viewport]>div]:!block"
        >
          <div className="flex w-full flex-wrap">
            <AddStickerButton
              onAddedSicker={() => {
                refetch()
              }}
            />
            {viewMode === "BULK" ? (
              <StickerBulkGrid
                orderBy={orderBy}
                maxCount={maxCount}
                renderSticker={renderSticker}
              />
            ) : (
              <>
                {stickers === null &&
                  stickersError === undefined &&
                  Array.from({ length: 24 }).map((_, index) => (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠は順番が変わらない
                      key={index}
                      className="animate-pulse rounded-md bg-muted"
                      style={{ width: stickerSize, height: stickerSize }}
                    />
                  ))}
                {/* 既定のスタンプもサーバーが日付の位置（作成者別は作成者のまとまり）に並べて返す */}
                {orderBy === "CREATOR" ? (
                  <StickerCreatorGroups
                    stickers={stickers?.viewer?.userStickers ?? []}
                    renderSticker={renderSticker}
                  />
                ) : (
                  (stickers?.viewer?.userStickers ?? []).map((sticker) =>
                    renderSticker(sticker),
                  )
                )}
              </>
            )}
          </div>
        </ScrollArea>
        {type !== "RELATED" && viewMode === "PAGED" && (
          <div className="mt-1 mb-1">
            <ResponsivePagination
              perPage={maxStickersPage}
              maxCount={maxCount}
              currentPage={createdSortStickerPage}
              onPageChange={handlePageChange}
              disableScrollToTop={true}
            />
          </div>
        )}
        <DialogFooter>
          <Button
            variant={"secondary"}
            className="m-auto w-full"
            onClick={props.onClose}
          >
            {t`キャンセル`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const viewerUserStickersCountQuery = graphql(
  `query ViewerUserStickersCount($where: UserStickersWhereInput) {
    viewer {
      id
      userStickersCount(where: $where, includesDefaultStickers: true)
    }
  }`,
)

/** ダイアログの最初のページ（ボタンにマウスを乗せた時点で読み始める） */
export const prefetchViewerStickers = (client: ApolloClient<object>) =>
  client
    .query({
      query: viewerUserStickersQuery,
      variables: { limit: 120, offset: 0, orderBy: "DATE_CREATED" },
      fetchPolicy: "cache-first",
    })
    .catch(() => {})

const viewerUserStickersQuery = graphql(
  `query ViewerUserStickers($offset: Int!, $limit: Int!, $orderBy: StickerOrderBy, $where: UserStickersWhereInput, $withCreator: Boolean = false) {
    viewer {
      id
      userStickers(offset: $offset, limit: $limit, orderBy: $orderBy, where: $where) {
        ...StickerButton
        userId @include(if: $withCreator)
        creator @include(if: $withCreator) {
          id
          name
        }
      }
    }
  }`,
  [StickerButtonFragment],
)
