/**
 * AI 画像修正（Gemini Nano Banana で画像を描き直す）を使えるプラン
 * サーバー（create-gemini-image-generation-task）はライト・スタンダード・プレミアムだけを通す
 */
export const canUseAiImageModification = (passType: string | null) =>
  passType === "LITE" || passType === "STANDARD" || passType === "PREMIUM"

/**
 * サーバーがプランの制限で返したエラーか
 * （ダイアログを開いた時点ではプランを読めていなかったときの保険。トーストではなくプランの案内を出す）
 */
export const isAiImageModificationPlanError = (message: string | undefined) =>
  message !== undefined && message.includes("プラン限定")
