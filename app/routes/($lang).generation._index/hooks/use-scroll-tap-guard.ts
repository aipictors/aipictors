import { useEffect, useRef } from "react"

/** スクロールが止まってからこの時間までのタップは、スクロールを止めるためのタッチとみなす */
export const SCROLL_TAP_GUARD_MS = 400

export const isTapRightAfterScroll = (
  lastScrollAt: number,
  now: number,
): boolean => now - lastScrollAt < SCROLL_TAP_GUARD_MS

/**
 * スマホでスクロールを止めようと触れたときに、指の下のボタン（モデル・スタイル見本）が押されないようにする。
 * ページ・設定欄・横並びのどこかがスクロールした直後のタップは無視する（返り値が true のとき押さなかったことにする）
 */
export function useScrollTapGuard() {
  const lastScrollAtRef = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      lastScrollAtRef.current = Date.now()
    }
    // スクロールはバブリングしないので capture で設定欄の中のスクロールも拾う
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    })
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true })
    }
  }, [])

  return () => isTapRightAfterScroll(lastScrollAtRef.current, Date.now())
}
