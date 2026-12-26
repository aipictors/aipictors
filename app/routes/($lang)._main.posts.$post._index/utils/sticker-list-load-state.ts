/**
 * スタンプを選ぶ画面の一覧が「読めなかった」か。
 * 通信エラー・viewer が返らない（ログインが伝わらなかった）・保存数はあるのに一覧が空、のとき。
 * 本当にスタンプが無い人（保存数も 0）は読めなかったことにしない
 */
export const isStickerListLoadFailed = (props: {
  hasError: boolean
  /** 一覧の結果が届いたか */
  isLoaded: boolean
  hasViewer: boolean
  stickerCount: number
  /** スタンプの数（まだ読めていなければ null） */
  totalCount: number | null
}) => {
  if (props.hasError) return true
  if (!props.isLoaded) return false
  if (!props.hasViewer) return true
  return props.stickerCount === 0 && (props.totalCount ?? 0) > 0
}
