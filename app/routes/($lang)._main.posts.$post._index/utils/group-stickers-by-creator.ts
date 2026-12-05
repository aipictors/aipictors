type CreatorSticker = {
  id: string
  user?: { id: string; name: string } | null
}

export type StickerCreatorGroup<T> = {
  key: string
  /** 作成者名。前のページから続くまとまりは見出しを出さないので null */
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
    const creatorId = sticker.user?.id ?? ""
    const current = groups.at(-1)
    if (current && creatorId === lastCreatorId) {
      current.stickers.push(sticker)
      continue
    }
    groups.push({
      key: `${creatorId}-${sticker.id}`,
      creatorName:
        creatorId === lastCreatorId ? null : (sticker.user?.name ?? ""),
      stickers: [sticker],
    })
    lastCreatorId = creatorId
  }
  return groups
}
