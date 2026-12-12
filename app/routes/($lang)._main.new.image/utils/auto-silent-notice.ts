import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { toast } from "sonner"

/**
 * 「公開」で投稿したのに、サーバーが「新着非公開」にしたか。
 * 前後 30 分に公開の作品が 2 件以上あると、3 件目からは自動で新着非公開になる（API の create-work.ts）
 */
export const isAutoSilent = (
  requestedAccessType: string | null | undefined,
  createdAccessType: string | null | undefined,
) => requestedAccessType === "PUBLIC" && createdAccessType === "SILENT"

/** 自動で新着非公開になったことを投稿した人に知らせる（画面上で分からず不具合と思われていたため） */
export const notifyAutoSilent = (
  i18n: I18n,
  requestedAccessType: string | null | undefined,
  createdAccessType: string | null | undefined,
) => {
  if (!isAutoSilent(requestedAccessType, createdAccessType)) return false
  toast(
    i18n._(
      msg`短い時間に続けて投稿したため、この作品は「新着非公開」で投稿されました。作品ページやプロフィールには表示され、新着一覧にだけ表示されません。`,
    ),
    { duration: 15000 },
  )
  return true
}
