import { nullable, object, safeParse, string } from "valibot"
import { config } from "~/config"

const UPLOAD_ATTEMPTS = 3

/**
 * 通信エラー・429・5xx のときだけ、少し待って送り直す（最大 UPLOAD_ATTEMPTS 回）
 */
export const fetchWithRetry = async (
  send: () => Promise<Response>,
  wait: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const isLast = attempt >= UPLOAD_ATTEMPTS
    try {
      const response = await send()
      if (isLast || (response.status !== 429 && response.status < 500)) {
        return response
      }
    } catch (error) {
      if (isLast) throw error
    }
    await wait(500 * 3 ** (attempt - 1))
  }
}

/**
 * テキストファイルのアップロード（Markdown対応）
 * @param text テキストデータ
 * @param extension 拡張子（例: "md"、"txt"）
 * @param token 認証用トークン
 * @param existingUrl 既存のファイルURL（オプショナル）
 * @returns アップロードされたファイルのURL
 */
export const uploadTextFile = async (
  text: string,
  extension: string,
  token: string | undefined | null,
  existingUrl?: string, // 既存のファイル URL を指定するオプショナル引数
): Promise<string> => {
  if (token === null || token === undefined) throw new Error("Token is not set")

  try {
    // MIME タイプの推定
    const mimeType = (() => {
      switch (extension) {
        // 保存先（text-uploader）は text/* のファイルの改行をすべて「空白 2 つ + 改行」に、
        // 行頭の空白を nbsp に書き換えてしまう。本文は入力欄の Markdown のまま保存したいので、text/* で送らない
        // （改行の印「\」が文字として出たり、更新のたびに空行が増えたりしていた）
        case "md":
          return "application/octet-stream"
        case "txt":
          return "text/plain"
        case "json":
          return "application/json"
        default:
          return "application/octet-stream"
      }
    })()

    // 普通のテキスト文字列を直接 Blob に変換
    const blob = new Blob([text], { type: mimeType })

    // 既存の URL が指定されている場合は、ファイル ID を抽出
    const fileId = existingUrl
      ? existingUrl.split("/").pop() || crypto.randomUUID()
      : crypto.randomUUID()

    // エンドポイント URL にファイル ID をクエリパラメータとして設定
    const endpoint = `${config.uploader.uploadText}?fileid=${fileId}`

    // PUT リクエストを送信してファイルをアップロード。
    // 同じファイル ID への PUT は何度送っても同じ結果なので、通信が切れた・混み合っていたときは少し待って送り直す
    // （遠い経路の回線では ERR_HTTP2_PROTOCOL_ERROR などで切れることがあり、更新を何度も押し直す必要があった）
    const response = await fetchWithRetry(() =>
      fetch(endpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": mimeType,
        },
        body: blob,
      }),
    )

    if (response.ok) {
      const responseData = await response.json()

      // Valibot でレスポンスデータのバリデーションを実行
      const schema = object({
        data: object({
          fileId: string(),
          url: string(),
        }),
        error: nullable(string()),
      })

      const validationResult = safeParse(schema, responseData)
      if (!validationResult.success) {
        throw new Error("テキストファイルのアップロードに失敗いたしました")
      }

      return validationResult.output.data.url
    }
    throw new Error(
      `アップロードに失敗しました。ステータスコード: ${response.status}`,
    )
  } catch (error) {
    console.error(error)
    throw new Error("テキストファイルのアップロードに失敗いたしました")
  }
}
