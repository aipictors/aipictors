import { useLingui } from "@lingui/react/macro"
import { XIcon } from "lucide-react"
import { useRef } from "react"
import type { StudioSection } from "~/routes/($lang).generation_.studio/components/studio-side-nav"

export type StudioSheetTab = StudioSection

export type StudioSheetHeight = "collapsed" | "half" | "full"

type Props = {
  tab: StudioSheetTab
  height: StudioSheetHeight
  onChangeTab: (tab: StudioSheetTab) => void
  onChangeHeight: (height: StudioSheetHeight) => void
  /** シートの見出し（開いているツールの名前） */
  title: string
  children: React.ReactNode
}

const heights: Record<StudioSheetHeight, string> = {
  collapsed: "0px",
  half: "40dvh",
  full: "86dvh",
}

/**
 * スマホの下から引き出すシート（素材 / レイヤー / 詳細 / 生成）。つまみを上下にドラッグして高さを変える
 */
export function StudioMobileSheet(props: Props) {
  const { t } = useLingui()
  const dragRef = useRef<{ y: number; pointerId: number } | null>(null)

  const order: StudioSheetHeight[] = ["collapsed", "half", "full"]

  const step = (direction: 1 | -1) => {
    const index = order.indexOf(props.height)
    const next =
      order[Math.max(0, Math.min(order.length - 1, index + direction))]
    props.onChangeHeight(next)
  }

  if (props.height === "collapsed") return null

  return (
    <div
      className="fixed inset-x-1 bottom-1 z-40 flex flex-col rounded-3xl border border-white/10 bg-background/90 backdrop-blur-md shadow-[0_-8px_24px_rgba(0,0,0,0.18)] transition-[height] duration-200 md:hidden"
      style={{
        height: `calc(${heights[props.height]} + env(safe-area-inset-bottom))`,
        paddingBottom: "env(safe-area-inset-bottom)",
        marginBottom: "calc(env(safe-area-inset-bottom) * 0)",
      }}
    >
      <div
        className="flex h-7 shrink-0 touch-none items-center justify-center"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          dragRef.current = { y: event.clientY, pointerId: event.pointerId }
        }}
        onPointerUp={(event) => {
          const drag = dragRef.current
          dragRef.current = null
          if (drag === null) return
          const dy = event.clientY - drag.y
          // 押しただけでは動かさない（誤タップで開閉しない）
          if (Math.abs(dy) < 24) return
          step(dy < 0 ? 1 : -1)
        }}
        role="button"
        tabIndex={0}
        aria-label={t`シートの高さを変える`}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp") step(1)
          if (event.key === "ArrowDown") step(-1)
        }}
      >
        <span className="h-1.5 w-10 rounded-full bg-muted-foreground/40" />
      </div>
      <div className="flex h-9 shrink-0 items-center justify-between px-4 pb-1">
        <span className="truncate font-semibold text-sm">{props.title}</span>
        <button
          type="button"
          onClick={() => props.onChangeHeight("collapsed")}
          aria-label={t`閉じる`}
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted-foreground"
        >
          <XIcon className="size-5" />
        </button>
      </div>
      {(
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-1 pb-6">
          {props.children}
        </div>
      )}
    </div>
  )
}
