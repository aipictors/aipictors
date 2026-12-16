/**
 * 作品のコメントを取り直すのに失敗したときの扱い。
 *
 * 作品ページはまずサーバーの描画でコメントを出し、ブラウザで取り直して差し替える。取り直しが失敗すると
 * （サーバーの DB が混み合っている間など）空の一覧で差し替わり、「表示されたコメントやスタンプが消える」ように見えていた。
 * 失敗したときは前に読めたコメント（無ければサーバーの描画）を残し、少し間を空けて取り直す
 */

/** 取り直しの間隔（ミリ秒）。DB の混み合いは数十秒続くことがあるので、だんだん空ける */
export const COMMENTS_RETRY_DELAYS_MS = [5_000, 15_000, 45_000] as const

/** attempt 回目（0 から）の取り直しまでの待ち。もう取り直さないときは null */
export const nextCommentsRetryDelay = (attempt: number): number | null =>
  COMMENTS_RETRY_DELAYS_MS[attempt] ?? null

/**
 * 表示するコメント。今の結果があればそれ、無ければ同じ作品で前に読めたもの、それも無ければ null（まだ読めていない）
 */
export const pickShownComments = <T>(props: {
  post: string
  current: T[] | null | undefined
  lastGood: { post: string; comments: T[] } | null
}): T[] | null => {
  if (props.current) return props.current
  if (props.lastGood?.post === props.post) return props.lastGood.comments
  return null
}
