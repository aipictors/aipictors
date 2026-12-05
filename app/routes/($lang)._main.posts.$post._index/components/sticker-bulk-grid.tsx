import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { StickerButtonFragment } from "~/routes/($lang)._main.posts.$post._index/components/sticker-button"
import { StickerCreatorGroups } from "~/routes/($lang)._main.posts.$post._index/components/sticker-creator-groups"

const PER_PAGE = 120

type StickerItem = {
  id: string
  title: string
  imageUrl: string | null
  isUsable?: boolean
}

type Props = {
  orderBy: "DATE_USED" | "DATE_CREATED" | "CREATOR"
  maxCount: number
  renderSticker: (sticker: StickerItem) => ReactNode
}

/**
 * 保存したスタンプを 1 つの一覧に続けて表示する（下まで送ると次を読む）
 */
export function StickerBulkGrid(props: Props) {
  const [pageCount, setPageCount] = useState(1)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const hasMore = pageCount * PER_PAGE < props.maxCount

  useEffect(() => {
    setPageCount(1)
  }, [props.orderBy])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPageCount((count) => count + 1)
        }
      },
      {
        // 一覧はダイアログの中でスクロールする。画面全体を基準にすると余白が効かず、一番下に着いてから読み始めて止まる
        root: sentinel.closest("[data-radix-scroll-area-viewport]"),
        rootMargin: "800px 0px",
      },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, pageCount])

  return (
    <>
      {Array.from({ length: pageCount }, (_, page) => (
        <StickerBulkPage
          // biome-ignore lint/suspicious/noArrayIndexKey: ページの番号がそのまま識別子になる
          key={page}
          offset={page * PER_PAGE}
          orderBy={props.orderBy}
          renderSticker={props.renderSticker}
        />
      ))}
      <div ref={sentinelRef} className="h-px w-full" />
    </>
  )
}

function StickerBulkPage(props: {
  offset: number
  orderBy: Props["orderBy"]
  renderSticker: Props["renderSticker"]
}) {
  const isCreatorOrder = props.orderBy === "CREATOR"

  const { data } = useQuery(viewerUserStickersBulkQuery, {
    variables: {
      limit: PER_PAGE,
      offset: props.offset,
      orderBy: props.orderBy,
      withCreator: isCreatorOrder,
    },
    fetchPolicy: "cache-first",
  })

  // 作成者別: 前のページの最後と同じ作成者なら見出しを繰り返さない（前のページは読み込み済み）
  const { data: previousPage } = useQuery(viewerUserStickersBulkQuery, {
    skip: !isCreatorOrder || props.offset === 0,
    variables: {
      limit: PER_PAGE,
      offset: props.offset - PER_PAGE,
      orderBy: props.orderBy,
      withCreator: true,
    },
    fetchPolicy: "cache-only",
  })

  const stickers = data?.viewer?.userStickers

  if (!stickers) {
    // 読み込み中は先読みの範囲より大きく場所を取り、次のページを続けて読みに行かないようにする
    return (
      <div className="h-[200vh] w-full animate-pulse rounded-md bg-muted" />
    )
  }

  if (isCreatorOrder) {
    return (
      <StickerCreatorGroups
        stickers={stickers}
        previousCreatorId={
          previousPage?.viewer?.userStickers.at(-1)?.userId ?? null
        }
        renderSticker={props.renderSticker}
      />
    )
  }

  return <>{stickers.map((sticker) => props.renderSticker(sticker))}</>
}

const viewerUserStickersBulkQuery = graphql(
  `query ViewerUserStickersBulk($offset: Int!, $limit: Int!, $orderBy: StickerOrderBy, $withCreator: Boolean = false) {
    viewer {
      id
      userStickers(offset: $offset, limit: $limit, orderBy: $orderBy) {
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
