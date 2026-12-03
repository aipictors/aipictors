export type AlbumFormValues = {
  title: string
  description: string
  rating: string
  workIds: string[]
  /** 新しく選んだカバー画像（なければ空） */
  thumbnail: string
  isThumbnailCleared?: boolean
}

/**
 * シリーズの作成・編集ダイアログで、開いたときから内容が変わったか
 * 変わっていたら枠の外を押しても閉じない（押し間違いで書きかけが消えていた）
 */
export function isAlbumFormChanged(
  current: AlbumFormValues,
  initial: AlbumFormValues,
): boolean {
  if (current.title !== initial.title) return true
  if (current.description !== initial.description) return true
  if (current.rating !== initial.rating) return true
  if (current.thumbnail !== initial.thumbnail) return true
  if (
    Boolean(current.isThumbnailCleared) !== Boolean(initial.isThumbnailCleared)
  )
    return true
  if (current.workIds.length !== initial.workIds.length) return true
  return current.workIds.some((id, index) => id !== initial.workIds[index])
}
