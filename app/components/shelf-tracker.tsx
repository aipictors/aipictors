import { type ReactNode, useEffect, useRef } from "react"
import { logEvent } from "~/utils/event-log"

/** 表示されたと数える、棚が画面に入った割合 */
const VIEW_THRESHOLD = 0.3

/**
 * 棚（作品・作家を並べた一段）が見られたか・押されたかを、自前の記録（/api/ev）に送る。
 * - shelf_view: 棚が初めて画面に入ったとき（ページ表示ごとに 1 回）
 * - shelf_click: 棚の中のリンクを押したとき。x に何番目のリンクか（pos）を付ける
 * source は棚の名前（home_trend・work_style など）。日ごとの集計で棚ごとのクリック率が出る。
 * 中身はサーバーで描いたまま包むだけなので、ページのキャッシュには影響しない
 */
export function ShelfTracker(props: {
  /** 棚の名前（英小文字と _。R18 の棚は r18_ を付ける） */
  name: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const name = props.name

  useEffect(() => {
    const element = ref.current
    if (element === null || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          logEvent("shelf_view", { source: name })
          observer.disconnect()
        }
      },
      { threshold: VIEW_THRESHOLD },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [name])

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 中のリンクの押下を数えるだけ（操作は中のリンク）
    // biome-ignore lint/a11y/useKeyWithClickEvents: 同上（キーボードで開いたリンクも click が届く）
    <div
      ref={ref}
      // 中の棚が出なかった（null）ときに空の枠で余白を作らない
      className={props.className ?? "empty:hidden"}
      onClick={(event) => {
        const target = event.target as HTMLElement | null
        const anchor = target?.closest("a")
        if (!anchor || !ref.current?.contains(anchor)) return
        const anchors = Array.from(ref.current.querySelectorAll("a"))
        logEvent("shelf_click", { source: name, pos: anchors.indexOf(anchor) })
      }}
    >
      {props.children}
    </div>
  )
}
