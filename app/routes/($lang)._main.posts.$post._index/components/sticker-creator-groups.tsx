import { useLingui } from "@lingui/react/macro"
import { Fragment, type ReactNode } from "react"
import { groupStickersByCreator } from "~/routes/($lang)._main.posts.$post._index/utils/group-stickers-by-creator"

type Props<T> = {
  stickers: readonly T[]
  previousCreatorId?: string | null
  renderSticker: (sticker: T) => ReactNode
}

/**
 * 「作成者別」の一覧: 作成者ごとに名前の見出しを付けて並べる（並びはサーバーが作成者ごとにまとめて返す）
 */
export function StickerCreatorGroups<
  T extends {
    id: string
    userId?: string
    creator?: { name: string } | null
  },
>(props: Props<T>) {
  const { t } = useLingui()

  const groups = groupStickersByCreator(
    props.stickers,
    props.previousCreatorId ?? null,
  )

  return (
    <>
      {groups.map((group) => (
        <Fragment key={group.key}>
          {group.creatorName !== null && (
            <p className="w-full truncate px-2 pt-3 pb-1 font-medium text-sm opacity-80">
              {group.creatorName || t`不明なユーザー`}
            </p>
          )}
          {group.stickers.map((sticker) => props.renderSticker(sticker))}
        </Fragment>
      ))}
    </>
  )
}
