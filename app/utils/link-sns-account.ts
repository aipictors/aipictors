import { msg } from "@lingui/core/macro"
import type { I18n } from "@lingui/core"
import {
  type AuthProvider,
  browserPopupRedirectResolver,
  getAuth,
  linkWithPopup,
  reload,
  unlink,
} from "firebase/auth"

const toCode = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : ""

/**
 * 今のログインのまま SNS を足し、その SNS での ID を返す。
 * signInWithPopup は使わない: SNS のほうへログインが切り替わり、Firebase のログイン前の処理
 * （aipictors-functions）が空のアカウントを作って、そちらに紐付いてしまう
 */
export const linkSnsAccount = async (provider: AuthProvider) => {
  const user = getAuth().currentUser
  if (user === null) throw new Error("Login required")

  const findUid = () =>
    user.providerData.find((item) => item.providerId === provider.providerId)
      ?.uid

  try {
    await linkWithPopup(user, provider, browserPopupRedirectResolver)
  } catch (error) {
    // 前に紐付けたが記録だけ残せなかったとき。記録をやり直せるように、そのまま続ける
    if (toCode(error) !== "auth/provider-already-linked") throw error
    await reload(user)
  }

  const uid = findUid()
  if (uid === undefined) throw new Error("Linked account not found")
  return uid
}

/** その SNS でログインできないようにする（つながっていなければ何もしない） */
export const unlinkSnsAccount = async (providerId: string) => {
  const user = getAuth().currentUser
  if (user === null) throw new Error("Login required")
  try {
    await unlink(user, providerId)
  } catch (error) {
    if (toCode(error) !== "auth/no-such-provider") throw error
  }
}

/** SNS の紐付け・解除の失敗を表示用の文にする。自分で閉じたときは何も出さない（null） */
export const toLinkSnsErrorMessage = (
  error: unknown,
  name: string,
  i18n: I18n,
): string | null => {
  switch (toCode(error)) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null
    case "auth/popup-blocked":
      return i18n._(
        msg`ログイン用の画面がブロックされました。ブラウザでポップアップを許可してから、もう一度お試しください。`,
      )
    case "auth/credential-already-in-use":
    case "auth/email-already-in-use":
      return i18n._(
        msg`この${name}アカウントは、別のAipictorsアカウントで使われています。使っていないほうのアカウントを退会すると、ここに紐付けられます。`,
      )
    case "auth/requires-recent-login":
    case "auth/user-token-expired":
      return i18n._(
        msg`安全のため、一度ログアウトしてログインし直してから、もう一度お試しください。`,
      )
    case "auth/network-request-failed":
      return i18n._(
        msg`通信に失敗しました。接続を確認して、もう一度お試しください。`,
      )
    default:
      return i18n._(msg`紐付けに失敗しました`)
  }
}
