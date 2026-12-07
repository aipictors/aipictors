import { useEffect, useLayoutEffect, useSyncExternalStore } from "react"

/**
 * 読み足す一覧（無限スクロール）が続きを持っている間は、ページ下のフッターを出さない。
 *
 * 一番下までスクロールするとフッターが見え、続きが届くたびにフッターが画面ごと押し下げられていた。
 * スクロールは操作に数えられないので、これが表示のずれ（CLS）になり、自前の記録（cls_shift）で
 * 新着・通知・フォロー中・ユーザーのページなどの上位（フッターの枠「div.w-full.aip-sidebar-expanded」）だった。
 * 一覧が終わったらフッターを出す（下に足されるだけなので、見えているものは動かない）
 */
let blockers = 0
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const notify = () => {
  for (const listener of listeners) listener()
}

/** サーバーでは useLayoutEffect が警告を出すので、ブラウザだけ useLayoutEffect にする */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect

/**
 * active の間フッターを隠す。描画の前（layout effect）に隠す。useEffect だと、hydration で一覧が
 * サーバーの HTML より短くなった 1 フレームのあいだフッターが見えたまま上がってきて、それがずれになっていた
 */
export function useHideFooterWhile(active: boolean) {
  useIsomorphicLayoutEffect(() => {
    if (!active) return
    blockers += 1
    notify()
    return () => {
      blockers -= 1
      notify()
    }
  }, [active])
}

/** フッターを隠すか（サーバーの描画・hydration ではいつも false） */
export function useIsFooterHidden(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => blockers > 0,
    () => false,
  )
}
