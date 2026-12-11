/**
 * 作品の生成情報（プロンプト・設定）が非公開かどうか。
 * API は投稿者本人には非公開の内容も返すので、参照生成では公開（PUBLIC）以外は読み込まない
 */
export function isWorkPromptPrivate(promptAccessType: string | null | undefined) {
  return promptAccessType !== "PUBLIC"
}
