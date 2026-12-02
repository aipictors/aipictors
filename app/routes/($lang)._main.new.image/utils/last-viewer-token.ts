/**
 * 投稿に使うログインのトークンを決める。
 * ログイン状態を読み直している一瞬は viewer の取得が止まり token が空になるので、
 * ログアウトしていなければ直前に取れた token を使い続ける（空のまま投稿ボタンを押すと
 * 「ログイン情報が正しく取得できていません」で投稿が止まっていた）
 */
export const toPostToken = (props: {
  currentToken: string | null | undefined
  lastToken: string | null
  isNotLoggedIn: boolean
}): string | null => {
  if (props.isNotLoggedIn) return null
  if (props.currentToken) return props.currentToken
  return props.lastToken
}
