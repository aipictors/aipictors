import { PREFIXED_LOCALE_PATTERN } from "~/lib/i18n/locales"

/**
 * 本文の中で position: sticky を使うページ（スタンプ作成ツールのキャンバス固定など）
 * 外側が overflow-x-hidden だとスクロールの基準がその要素になって sticky が効かないので、clip にする
 */
const STICKY_LAYOUT_PATH_PATTERN = new RegExp(
  String.raw`^(?:\/${PREFIXED_LOCALE_PATTERN})?\/stickers(?:\/|$)`,
)

export function isStickyLayoutPath(pathname: string): boolean {
  return STICKY_LAYOUT_PATH_PATTERN.test(pathname)
}
