/**
 * viewer の値（プランなど）を、viewer が一時的に欠けた間は前の値のまま保つ。
 * 別の問い合わせが GraphQL のエラーで viewer: null をキャッシュに書くと、
 * プランの問い合わせの結果も一瞬 null になり、生成画面が「無料プラン」に戻って見えていた。
 * viewer が返っていてプランが null のとき（本当に無料・解約後）はそのまま null にする。
 */
export function toStableViewerValue<T>(props: {
  latest: T | null | undefined
  isViewerPresent: boolean
  previous: T | null
}): T | null {
  if (props.isViewerPresent) {
    return props.latest ?? null
  }
  return props.previous
}
