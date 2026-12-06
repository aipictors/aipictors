import type { IntrospectionEnum } from "~/lib/introspection-enum"

/**
 * サーバーで描くシリーズ一覧の年齢制限（だれにでも同じ HTML を返すので、閲覧者の設定によらない）
 * 全年齢のメニューから開くページなので全年齢と R-15。R-15 を隠すのは一覧の上の「R-15」ボタンで、画面で取り直す
 */
export const SERVER_ALBUMS_RATINGS: IntrospectionEnum<"AlbumRating">[] = [
  "G",
  "R15",
]

/**
 * R18 のシリーズ一覧でサーバーが描く年齢制限（R18G は見る人が自分で表示を選ぶものなので、画面で取り直すときだけ足す）
 */
export const SERVER_SENSITIVE_ALBUMS_RATINGS: IntrospectionEnum<"AlbumRating">[] =
  ["R18"]
