/**
 * .icon-motion を付けた行・ボタンにマウスが乗った（キーボードで選んだ）ら、中のアイコンの動きを最後まで再生する。
 * CSS の :hover だけだと、途中でマウスが外れたときに動きが切れて元の形に飛ぶので、
 * 乗った瞬間に .icon-motion-play を付けて、いちばん長い動き（約 0.9 秒）が終わるまで残す（app/icon-motion.css）
 */

export const ICON_MOTION_SELECTOR = ".icon-motion"
export const ICON_MOTION_PLAY_CLASS = "icon-motion-play"
export const ICON_MOTION_DURATION_MS = 1000

/**
 * 1 回再生する。再生中にもう一度乗っても最初からにはしない（行の中を動くたびにがたつかないように）
 */
export const playIconMotion = (
  element: Element,
  schedule: (callback: () => void, ms: number) => unknown = setTimeout,
): boolean => {
  if (element.classList.contains(ICON_MOTION_PLAY_CLASS)) return false
  element.classList.add(ICON_MOTION_PLAY_CLASS)
  schedule(() => {
    element.classList.remove(ICON_MOTION_PLAY_CLASS)
  }, ICON_MOTION_DURATION_MS)
  return true
}

/**
 * 外から入ってきたときだけ（行の中の子要素の間を動いたときは数えない）
 */
export const findEnteredIconMotion = (
  target: EventTarget | null,
  relatedTarget: EventTarget | null,
): Element | null => {
  if (!(target instanceof Element)) return null
  const element = target.closest(ICON_MOTION_SELECTOR)
  if (!element) return null
  if (relatedTarget instanceof Node && element.contains(relatedTarget)) {
    return null
  }
  return element
}

/**
 * ページ全体で 1 回だけ登録する。タッチの操作では動かさない（タップのたびに動くとうるさい）
 */
export const installIconMotion = (doc: Document = document): (() => void) => {
  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === "touch") return
    const element = findEnteredIconMotion(event.target, event.relatedTarget)
    if (element) playIconMotion(element)
  }
  const onFocusIn = (event: FocusEvent) => {
    if (!(event.target instanceof Element)) return
    if (!event.target.matches(":focus-visible")) return
    const element = findEnteredIconMotion(event.target, event.relatedTarget)
    if (element) playIconMotion(element)
  }
  doc.addEventListener("pointerover", onPointerOver, { passive: true })
  doc.addEventListener("focusin", onFocusIn)
  return () => {
    doc.removeEventListener("pointerover", onPointerOver)
    doc.removeEventListener("focusin", onFocusIn)
  }
}
