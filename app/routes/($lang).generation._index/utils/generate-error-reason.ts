import { getOriginalErrorMessage } from "~/lib/server-error-messages"

/**
 * 生成タスクを作れなかった理由を、操作の記録（generate_error の reason）に残す短い種類にする。
 * 文言はサーバー（aipictors-system の create-image-generation-task / create-reserved-image-generation-task）が返すもの。
 * 文言そのものは送らない（長く、日時などが入るため）
 */
const REASONS: [pattern: string, reason: string][] = [
  ["コイン残高が不足", "coin_shortage"],
  ["同時生成数の上限", "concurrent_limit"],
  ["画像修正は", "image_edit_limit"],
  ["i2iを利用可能", "i2i_plan"],
  ["画像が指定されていません", "image_missing"],
  ["モデルが見つかりません", "model_not_found"],
  ["モデル情報が取得できません", "model_not_found"],
  ["プロンプトが長すぎ", "prompt_too_long"],
  ["ステップ数が上限", "steps"],
  ["アップスケールサイズ", "size"],
  ["サイズ", "size"],
  ["規約違反", "suspended"],
  ["お試し生成が終了", "verify_required"],
  ["契約に同意", "agreement"],
  ["IPアドレス", "ip"],
  ["一時的に停止", "paused"],
  ["valid authentication", "auth"],
  ["プロフィールが取得できません", "profile"],
  ["プランの取得に失敗", "plan_fetch"],
  ["overloaded", "server_busy"],
  ["システム内部でエラー", "server_internal"],
  ["不明なエラー", "server_unknown"],
  ["謎のエラー", "server_unknown"],
]

export function toGenerateErrorReason(error: {
  message: string
  networkError?: unknown
  graphQLErrors?: readonly { extensions?: { [key: string]: unknown } }[]
}): string {
  for (const [pattern, reason] of REASONS) {
    if (getOriginalErrorMessage(error).includes(pattern)) return reason
  }
  // 通信が切れた・タイムアウト（スマホで画面を離れたときなど）
  if (error.networkError) return "network"
  // 知らない文でも、サーバーのエラーの種類（INTERNAL など）だけは残す
  const code = error.graphQLErrors?.[0]?.extensions?.code
  return typeof code === "string" && /^[A-Z_]{2,40}$/.test(code)
    ? `other_${code.toLowerCase()}`
    : "other"
}
