/**
 * 推しに添えるひとことメッセージ（任意）。API（aipictors-api）も 200 文字まで・リンクや強い言葉は断る
 */

export const SUPPORT_MESSAGE_MAX_LENGTH = 200

/** API の応答コード */
export const SUPPORT_MESSAGE_ERROR_CODES = [
  "SUPPORT_MESSAGE_TOO_LONG",
  "SUPPORT_MESSAGE_BLOCKED",
  "SUPPORT_MESSAGE_RESTRICTED",
  "SUPPORT_MESSAGE_REJECTED",
] as const

export type SupportMessageErrorCode =
  (typeof SUPPORT_MESSAGE_ERROR_CODES)[number]

export function isSupportMessageErrorCode(
  code: string | null | undefined,
): code is SupportMessageErrorCode {
  return (
    code !== null &&
    code !== undefined &&
    (SUPPORT_MESSAGE_ERROR_CODES as readonly string[]).includes(code)
  )
}

/** 前後の空白を除き、上限の文字数（コードポイント）で切る。空なら null */
export function normalizeSupportMessage(value: string): string | null {
  const text = Array.from(value.trim())
    .slice(0, SUPPORT_MESSAGE_MAX_LENGTH)
    .join("")
    .trim()
  return text.length > 0 ? text : null
}

export function countSupportMessageLength(value: string): number {
  return Array.from(value).length
}
