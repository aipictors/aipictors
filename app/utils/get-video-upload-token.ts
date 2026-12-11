import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/**
 * 動画のアップロードに送るトークンを返す。
 * /api/upload-stream-video は Firebase のログイントークンを確かめるので、
 * 作品投稿の viewer.token（WordPress 互換のトークン。画像のアップロード用）ではなく、
 * ログイン中の Firebase トークンを使う（viewer.token を送ると Unauthorized になる）。
 * Firebase のログインが取れないときだけ、渡されたトークンで送る
 */
export const getVideoUploadToken = async (
  fallbackToken: string | null | undefined,
  getHeaders: typeof getViewerRequestHeaders = getViewerRequestHeaders,
): Promise<string | null> => {
  try {
    const authorization = (await getHeaders()).authorization
    if (authorization?.startsWith("Bearer ")) {
      return authorization.slice("Bearer ".length)
    }
  } catch {
    // ログインが取れないときは下で渡されたトークンを使う
  }
  return fallbackToken ?? null
}
