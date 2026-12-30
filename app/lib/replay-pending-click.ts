/** これより前に押されたものは押し直さない（忘れた頃に動くと驚くので） */
const MAX_PENDING_MS = 8000

type PendingClick = {
  el: HTMLElement
  at: number
  x?: number
  y?: number
  /** 続けて 2 回押された（指だけ） */
  isDouble?: boolean
}

/**
 * hydration の前の画像のタップを伝えるイベント。ダブルタップでいいねできる画像（ImagesPreview）が受け取る。
 * 受け取った側が preventDefault したら、ふつうの押し直しはしない
 */
export const REPLAY_TAP_EVENT = "aipictors:replay-tap"

export type ReplayTapDetail = {
  at: number
  x: number
  y: number
  isDouble: boolean
}

/** 2 回目のタップがまだ来るかもしれない時間 */
const DOUBLE_TAP_WAIT_MS = 300

declare global {
  interface Window {
    __aipictorsHydrated?: boolean
    __aipictorsPendingClick?: PendingClick
    __aipictorsPendingLogin?: { href: string; at: number }
  }
}

/**
 * hydration の前に押されたボタン・data-replay-click の要素を押し直す（覚えるのは app/lib/defer-hydration.ts）。
 * data-replay-click の要素は mousedown・mouseup・click の順に起こす（作品ページの大きい画像は
 * スワイプと見分けるため mouseup で開くので、click だけでは開かない）
 */
export function replayPendingClick(now: number = Date.now()) {
  window.__aipictorsHydrated = true
  const pending = window.__aipictorsPendingClick
  window.__aipictorsPendingClick = undefined
  if (!pending || !pending.el.isConnected) return false
  if (now - pending.at > MAX_PENDING_MS) return false
  if (pending.el.dataset?.replayClick !== undefined) {
    if (pending.isDouble || now - pending.at < DOUBLE_TAP_WAIT_MS) {
      const detail: ReplayTapDetail = {
        at: pending.at,
        x: pending.x ?? 0,
        y: pending.y ?? 0,
        isDouble: pending.isDouble === true,
      }
      const isUnhandled = pending.el.dispatchEvent(
        new CustomEvent(REPLAY_TAP_EVENT, {
          bubbles: true,
          cancelable: true,
          detail,
        }),
      )
      if (!isUnhandled) return true
    }
    for (const type of ["mousedown", "mouseup"]) {
      pending.el.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }),
      )
    }
  }
  pending.el.click()
  return true
}

/** 準備のあとログインの確認が終わるまで（ヘッダーがログインボタンに変わるまで）待つ時間 */
const LOGIN_BUTTON_WAIT_MS = 5000

/**
 * 準備の前に押されたヘッダーの「ログイン」（app/lib/defer-hydration.ts が覚える）を、
 * ヘッダーのログインボタンが出たら押してダイアログを開く。出なければログインページへ移る
 */
export function replayPendingLogin(
  doc: Document = document,
  win: Window = window,
): boolean {
  const pending = win.__aipictorsPendingLogin
  win.__aipictorsPendingLogin = undefined
  if (!pending) return false
  const startedAt = Date.now()
  const tryOpen = () => {
    const button = doc.querySelector<HTMLElement>("[data-header-login] button")
    if (button) {
      button.click()
      return
    }
    if (Date.now() - startedAt > LOGIN_BUTTON_WAIT_MS) {
      win.location.href = pending.href
      return
    }
    win.setTimeout(tryOpen, 100)
  }
  tryOpen()
  return true
}
