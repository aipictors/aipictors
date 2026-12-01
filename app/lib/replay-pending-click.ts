/** これより前に押されたものは押し直さない（忘れた頃に動くと驚くので） */
const MAX_PENDING_MS = 8000

type PendingClick = { el: HTMLElement; at: number }

declare global {
  interface Window {
    __aipictorsHydrated?: boolean
    __aipictorsPendingClick?: PendingClick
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
    for (const type of ["mousedown", "mouseup"]) {
      pending.el.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }),
      )
    }
  }
  pending.el.click()
  return true
}
