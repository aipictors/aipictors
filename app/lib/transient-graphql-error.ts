/**
 * サーバーの一時的な失敗（D1 の過負荷など）かどうか。少し待てば成功するので読み取りは再試行する
 */
// 「現在のパスの取得に失敗」: プランだけ読めなかった（取り直さないと有料の人が無料の表示のままになる）
const TRANSIENT_MESSAGE =
  /overloaded|アクセスが集中|システム内部でエラー|Unexpected error|現在のパスの取得に失敗/i

export const hasTransientGraphQLError = (
  errors: ReadonlyArray<{ message: string }> | null | undefined,
) => errors?.some((error) => TRANSIENT_MESSAGE.test(error.message)) ?? false
