type CreatorSticker = {
  id: string
  userId?: string
  /** 退会などで作成者が見つからなければ null */
  creator?: { name: string } | null
}

export type StickerCreatorGroup<T> = {
  key: string
  /** 作成者名（見つからなければ ""）。前のページから続くまとまりは見出しを出さないので null */
  creatorName: string | null
  stickers: T[]
}

/**
 * 「作成者別」の一覧（サーバーが作成者ごとにまとめて返す）を、続いている作成者ごとに分ける。
 * previousCreatorId は前のページの最後のスタンプの作成者（同じなら見出しを繰り返さない）
 */
export const groupStickersByCreator = <T extends CreatorSticker>(
  stickers: readonly T[],
  previousCreatorId: string | null = null,
): StickerCreatorGroup<T>[] => {
  const groups: StickerCreatorGroup<T>[] = []
  let lastCreatorId = previousCreatorId
  for (const sticker of stickers) {
    const creatorId = sticker.userId ?? ""
    const current = groups.at(-1)
    if (current && creatorId === lastCreatorId) {
      current.stickers.push(sticker)
      continue
    }
    groups.push({
      key: `${creatorId}-${sticker.id}`,
      creatorName:
        creatorId === lastCreatorId ? null : (sticker.creator?.name ?? ""),
      stickers: [sticker],
    })
    lastCreatorId = creatorId
  }
  return groups
}
