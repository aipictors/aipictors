import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { useContentMode } from "~/hooks/use-content-mode"

/**
 * R18 向けの表示を出してよいか: ログイン中で、ヘッダーの切り替えが R18（年齢確認済みで R18 を表示する設定）のとき
 * 未ログイン・全年齢のときは出さない
 */
export function useR18Allowed() {
  const authContext = useContext(AuthContext)
  const contentMode = useContentMode()
  return authContext.isLoggedIn === true && contentMode === "r18"
}
