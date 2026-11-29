import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * 有料リクエストの通知は API が日本語の文で保存している（aipictors-api src/lib/coin-requests/notify.ts）。
 * 日本語の画面ではそのまま、ほかの言語では文の種類を見分けて画面の言語の一文にする（依頼のタイトルは「」の中をそのまま使う）
 */
const toText = (i18n: I18n, text: string, title: string): string => {
  if (/にメッセージ:/.test(text))
    return i18n._(msg`リクエスト${title}にメッセージが届きました`)
  if (/運営によりキャンセル/.test(text))
    return i18n._(msg`リクエスト${title}は運営によりキャンセルされました`)
  if (/納期を過ぎたため自動でキャンセル/.test(text))
    return i18n._(
      msg`リクエスト${title}は納期を過ぎたため自動でキャンセルされました`,
    )
  if (
    /承諾されなかったため取り消され|承諾の期限を過ぎたため取り消され/.test(text)
  )
    return i18n._(
      msg`リクエスト${title}は期限までに承諾されなかったため取り消されました`,
    )
  if (/承諾の期限が近づいて/.test(text))
    return i18n._(msg`リクエスト${title}の承諾の期限が近づいています`)
  if (/納期が近づいて/.test(text))
    return i18n._(msg`リクエスト${title}の納期が近づいています`)
  if (/取引が完了/.test(text))
    return i18n._(msg`リクエスト${title}の取引が完了しました`)
  if (/修正のお願い/.test(text))
    return i18n._(msg`${title}に修正のお願いが届きました`)
  if (/納品が届きました/.test(text))
    return i18n._(msg`リクエスト${title}の納品が届きました。確認してください`)
  if (/をお断りしました/.test(text))
    return i18n._(
      msg`リクエスト${title}はお断りされました。コインは全額返却されました`,
    )
  if (/をキャンセルしました/.test(text))
    return i18n._(msg`リクエスト${title}は依頼した人がキャンセルしました`)
  if (/を承諾しました/.test(text))
    return i18n._(msg`リクエスト${title}が承諾されました`)
  if (/リクエスト.*が届きました/.test(text))
    return i18n._(msg`新しいリクエスト${title}が届きました`)
  return i18n._(msg`リクエストに更新があります`)
}

export const toRequestNotificationText = (
  message: string | null,
  i18n: I18n,
) => {
  const text = message ?? ""
  if (i18n.locale === DEFAULT_LOCALE) return text
  const match = text.match(/「([^」]*)」/)
  const title = match ? `"${match[1]}"` : ""
  return toText(i18n, text, title).replace(/\s+/g, " ").trim()
}
