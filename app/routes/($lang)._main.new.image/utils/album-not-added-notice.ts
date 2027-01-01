import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { toast } from "sonner"

/**
 * シリーズを選んで投稿したのに、作品がシリーズに入らなかったか。
 * シリーズの作品数が上限に達していると、作品だけが投稿される（API の create-work.ts）
 */
export const isAlbumNotAdded = (
  requestedAlbumId: string | null | undefined,
  createdAlbum: { id: string } | null | undefined,
) => Boolean(requestedAlbumId) && createdAlbum === null

/** シリーズに入らなかったことを投稿した人に知らせる */
export const notifyAlbumNotAdded = (
  i18n: I18n,
  requestedAlbumId: string | null | undefined,
  createdAlbum: { id: string } | null | undefined,
) => {
  if (!isAlbumNotAdded(requestedAlbumId, createdAlbum)) return false
  toast(
    i18n._(
      msg`作品は投稿できましたが、シリーズには追加できませんでした。シリーズの作品数が上限に達していないかご確認ください。`,
    ),
    { duration: 15000 },
  )
  return true
}
