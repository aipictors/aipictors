import { getApps } from "firebase/app"
import { getAuth, getIdToken } from "firebase/auth"
import { readAuthBackup, waitForAuthRestore } from "~/utils/auth-session-backup"

/** トークンを強制的に取り直す間隔（断られ続けるアカウントで Firebase に何度も取りに行かない） */
const FORCE_REFRESH_INTERVAL_MS = 60 * 1000

const AUTH_READY_TIMEOUT_MS = 5000

let lastForceRefreshAt = 0

/**
 * ログインしているはず（控えがある）なのにユーザーがまだ・一時的にいないとき、戻るのを待つ。
 * ページを開いた直後の Firebase の準備中と、控えの書き戻し中の 2 つがある
 */
export const waitForSignedInUser = async () => {
  const auth = getAuth()
  if (auth.currentUser !== null || readAuthBackup() === null) return
  await Promise.race([
    auth.authStateReady(),
    new Promise<void>((r) => setTimeout(r, AUTH_READY_TIMEOUT_MS)),
  ])
  if (auth.currentUser !== null) return
  // ユーザーが消えたことが画面側（auth-context-provider）に届き、書き戻しが始まるのを待つ
  await new Promise<void>((r) => setTimeout(r, 100))
  await waitForAuthRestore()
}

/** API に「ログインしていない」と断られたとき、ログインを確かめ直す。送り直してよければ true */
export const recoverAuthSession = async (hadToken: boolean) => {
  if (getApps().length === 0) return false
  await waitForSignedInUser()
  const user = getAuth().currentUser
  if (user === null) return false
  // トークンを付けずに送っていたなら、付けて送り直すだけでよい
  if (!hadToken) return true
  const now = Date.now()
  if (now - lastForceRefreshAt < FORCE_REFRESH_INTERVAL_MS) return false
  lastForceRefreshAt = now
  await getIdToken(user, true)
  return true
}
