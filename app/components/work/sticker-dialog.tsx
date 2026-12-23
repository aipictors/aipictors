import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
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
import { StickerCreatorGroups } from "~/routes/($lang)._main.posts.$post._index/components/sticker-creator-groups"
import {
  StickerButton,
  StickerButtonFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/sticker-button"
import {
  StickerDialogOptions,
  useStickerViewMode,
} from "~/routes/($lang)._main.posts.$post._index/components/sticker-dialog-options"
import {
  readRecentStickerIds,
  recordRecentStickerId,
  sortStickersByRecent,
} from "~/utils/sticker-recent"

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
  const expires = new Date()
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
}

/**
 * スタンプ送信ダイアログ（作品ダイアログ用）
 */
export function StickerDialog(props: Props): React.ReactNode {
  const appContext = useContext(AuthContext)

  const [createdSortStickerPage, setCreatedSortStickerPage] = useState(0)

  const [type, setType] = useState("RELATED")

  const { viewMode, toggleViewMode } = useStickerViewMode()

  const [isPinEditing, setIsPinEditing] = useState(false)

  const { pinnedStickers, isPinned, togglePin } = usePinnedStickers({
    skip: !props.isOpen,
  })
  const [recentStickerIds, setRecentStickerIds] = useState<string[]>([])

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
    skip: !props.isOpen || appContext.isNotLoggedIn,
    variables: {
      limit: maxStickersPage,
      offset: createdSortStickerPage * maxStickersPage,
      orderBy,
      withCreator: orderBy === "CREATOR",
    },
    notifyOnNetworkStatusChange: true,
    errorPolicy: "all",
  })

  const { data: replyBookmarkedStickers = null } = useQuery(
    viewerReplyBookmarkedStickersQuery,
    {
      skip: !props.isOpen || appContext.isNotLoggedIn,
    },
  )

  const { data: stickersCount = null } = useQuery(
    viewerUserStickersCountQuery,
    {
      skip: !props.isOpen || appContext.isNotLoggedIn,
    },
  )

  const maxCount = stickersCount?.viewer?.userStickersCount ?? 0

  const { t } = useLingui()

  // フォーカスタイムアウト検知
  const isTimeout = useFocusTimeout()

  // ダイアログが開かれた時やログイン状態が変化した時にリフェッチ
  useEffect(() => {
    if (props.isOpen && appContext.isLoggedIn && !appContext.isLoading) {
      setRecentStickerIds(readRecentStickerIds())
      refetch()
    }
  }, [props.isOpen, appContext.isLoggedIn, appContext.isLoading, refetch])

  // フォーカスタイムアウト時の自動リフレッシュ
  useEffect(() => {
    if (isTimeout && props.isOpen && appContext.isLoggedIn) {
      refetch().catch((error) => {
        console.warn("Failed to refresh stickers after timeout:", error)
      })
    }
  }, [isTimeout, props.isOpen, appContext.isLoggedIn, refetch])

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
  // 既定のスタンプもサーバーが日付の位置に並べて返す
  const allStickers = stickers?.viewer?.userStickers ?? []
  const sortedStickers = sortStickersByRecent(allStickers, recentStickerIds)
  const recentStickers = sortedStickers.slice(0, 24)
  const replyStickers = (
    replyBookmarkedStickers?.viewer?.bookmarkedStickers ?? []
  ).filter(
    (sticker) =>
      !recentStickers.some((recentSticker) => recentSticker.id === sticker.id),
  )
  const remainingStickers = sortedStickers.filter(
    (sticker) =>
      !recentStickers.some(
        (recentSticker) => recentSticker.id === sticker.id,
      ) &&
      !replyStickers.some((replySticker) => replySticker.id === sticker.id),
  )

  const onSelectSticker = (sticker: {
    id: string
    title: string
    imageUrl: string | null
    isUsable?: boolean
  }) => {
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
      setRecentStickerIds(recordRecentStickerId(sticker.id))
      props.onSend(sticker.id, sticker.imageUrl ?? "")
      props.onClose()
    }
  }

  const renderStickerButton = (sticker: {
    id: string
    title: string
    imageUrl: string | null
    isUsable?: boolean
  }) => (
    <StickerButton
      key={sticker.id}
      imageUrl={sticker.imageUrl ?? ""}
      title={sticker.title}
      onClick={() => onSelectSticker(sticker)}
      size={stickerSize}
      disabled={props.isTargetUserBlocked && !isPinEditing}
      isPinned={isPinned(sticker.id)}
      isUnusable={sticker.isUsable === false}
    />
  )

  const renderStickerSection = (
    title: string,
    sectionStickers: typeof allStickers,
  ) => {
    if (sectionStickers.length === 0) {
      return null
    }

    return (
      <div className="mb-4 w-full">
        <p className="mb-2 px-2 font-medium text-sm opacity-80">{title}</p>
        <div className="flex flex-wrap overflow-y-auto">
          {sectionStickers.map((sticker) => (
            <StickerButton
              key={sticker.id}
              imageUrl={sticker.imageUrl ?? ""}
              title={sticker.title}
              onClick={() => onSelectSticker(sticker)}
              size={stickerSize}
              disabled={props.isTargetUserBlocked && !isPinEditing}
              isPinned={isPinned(sticker.id)}
              isUnusable={sticker.isUsable === false}
            />
          ))}
        </div>
      </div>
    )
  }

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
          <Tabs value={type} defaultValue={"RELATED"}>
            <TabsList>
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
                  setType("CREATED")
                }}
                className="w-full"
                value="CREATED"
              >
                {t`すべて`}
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
        {/* 通信が一時的に切れてスタンプを読めなかったとき、空のまま（暗いまま）にせず読み直せるようにする。Discord #不具合 1585322606603804735 */}
        {stickersError && !isStickersLoading && !stickers?.viewer?.userStickers?.length && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-muted-foreground text-sm">
            <span>{t`スタンプを読み込めませんでした`}</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                void refetch()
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
            {type === "RELATED" ? (
              <div className="w-full">
                {renderStickerSection(t`最近使用`, recentStickers)}
                {renderStickerSection(t`返信用`, replyStickers)}
                {renderStickerSection(
                  t({ message: `その他`, context: "Others" }),
                  remainingStickers,
                )}
              </div>
            ) : viewMode === "BULK" ? (
              <StickerBulkGrid
                orderBy={orderBy}
                maxCount={maxCount}
                renderSticker={renderStickerButton}
              />
            ) : orderBy === "CREATOR" ? (
              <StickerCreatorGroups
                stickers={allStickers}
                renderSticker={renderStickerButton}
              />
            ) : (
              allStickers.map((sticker) => renderStickerButton(sticker))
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

const viewerReplyBookmarkedStickersQuery = graphql(
  `query ViewerReplyBookmarkedStickers {
    viewer {
      id
      bookmarkedStickers(offset: 0, limit: 24, type: reply) {
        ...StickerButton
      }
    }
  }`,
  [StickerButtonFragment],
)
