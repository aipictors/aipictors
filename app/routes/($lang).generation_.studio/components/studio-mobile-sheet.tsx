import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  LayersIcon,
  type LucideIcon,
  MountainIcon,
  Settings2Icon,
  SlidersHorizontalIcon,
  UserRoundIcon,
} from "lucide-react"
import { useRef } from "react"
import { cn } from "~/lib/utils"

export type StudioSheetTab =
  | "scene"
  | "character"
  | "object"
  | "settings"
  | "layers"
  | "detail"

export type StudioSheetHeight = "collapsed" | "half" | "full"

type Props = {
  tab: StudioSheetTab
  height: StudioSheetHeight
  onChangeTab: (tab: StudioSheetTab) => void
  onChangeHeight: (height: StudioSheetHeight) => void
  /** 何か選んでいるとき、先頭に「選択中」（設定）のタブを出す */
  hasSelection: boolean
  children: React.ReactNode
}

const heights: Record<StudioSheetHeight, string> = {
  collapsed: "4.25rem",
  half: "46dvh",
  full: "86dvh",
}

/**
 * スマホの下から引き出すシート（素材 / レイヤー / 詳細 / 生成）。つまみを上下にドラッグして高さを変える
 */
export function StudioMobileSheet(props: Props) {
  const { t } = useLingui()
  const dragRef = useRef<{ y: number; pointerId: number } | null>(null)

  const tabs: { id: StudioSheetTab; label: string; icon: LucideIcon }[] = [
    ...(props.hasSelection
      ? [
          {
            id: "detail" as const,
            label: t`選択中`,
            icon: SlidersHorizontalIcon,
          },
        ]
      : []),
    { id: "scene", label: t`シーン`, icon: MountainIcon },
    { id: "character", label: t`キャラ`, icon: UserRoundIcon },
    { id: "object", label: t`物`, icon: BoxIcon },
    { id: "settings", label: t`設定`, icon: Settings2Icon },
    { id: "layers", label: t`レイヤー`, icon: LayersIcon },
  ]

  const order: StudioSheetHeight[] = ["collapsed", "half", "full"]

  const step = (direction: 1 | -1) => {
    const index = order.indexOf(props.height)
    const next =
      order[Math.max(0, Math.min(order.length - 1, index + direction))]
    props.onChangeHeight(next)
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-2xl border-t bg-background shadow-[0_-8px_24px_rgba(0,0,0,0.18)] transition-[height] duration-200 md:hidden"
      style={{
        height: `calc(${heights[props.height]} + env(safe-area-inset-bottom))`,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div
        className="flex h-5 shrink-0 touch-none items-center justify-center"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          dragRef.current = { y: event.clientY, pointerId: event.pointerId }
        }}
        onPointerUp={(event) => {
          const drag = dragRef.current
          dragRef.current = null
          if (drag === null) return
          const dy = event.clientY - drag.y
          if (Math.abs(dy) < 8) {
            // 押しただけなら、たたむ・広げるを切り替える
            props.onChangeHeight(
              props.height === "collapsed" ? "half" : "collapsed",
            )
            return
          }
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
      <div
        className="grid shrink-0 auto-cols-fr grid-flow-col gap-0.5 px-1 pb-1"
        role="tablist"
        data-testid="studio-mobile-tabs"
      >
        {tabs.map((item) => {
          const Icon = item.icon
          const isActive = props.tab === item.id && props.height !== "collapsed"
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                if (props.tab === item.id && props.height !== "collapsed") {
                  props.onChangeHeight("collapsed")
                  return
                }
                props.onChangeTab(item.id)
                if (props.height === "collapsed") props.onChangeHeight("half")
              }}
              className={cn(
                "flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px]",
                isActive
                  ? "bg-fuchsia-500/10 font-semibold text-fuchsia-700 dark:text-fuchsia-200"
                  : "text-muted-foreground",
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          )
        })}
      </div>
      {props.height !== "collapsed" && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t px-3 pt-3 pb-6">
          {props.children}
        </div>
      )}
    </div>
  )
}
