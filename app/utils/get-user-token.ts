/**
 * ローカルストレージからユーザトークンを取得
 * サーバーでの描画中は localStorage が無いので null（エラーとして記録しない）
 */
export function getUserToken(): string | null {
  if (typeof localStorage === "undefined") return null
  try {
    return localStorage.getItem("login_user_token")
  } catch (error) {
    console.error("トークンの取得に失敗しました:", error)
    return null
  }
}
