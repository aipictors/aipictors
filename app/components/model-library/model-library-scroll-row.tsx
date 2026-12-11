import { useLingui } from "@lingui/react/macro"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import {
  scrollEdgeState,
  wheelToHorizontalDelta,
} from "~/components/model-library/model-library-utils"
import { cn } from "~/lib/utils"

/**
 * 横に並べたチップの列。スマホは指で、PC はマウスホイール・左右の矢印・ドラッグで横に動かせる
 */
export function ModelLibraryScrollRow(props: {
  children: React.ReactNode
  className?: string
  testId?: string
}) {
  const { t } = useLingui()
  const rowRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{
    startX: number
    startScrollLeft: number
    isMoved: boolean
  } | null>(null)
  const [edge, setEdge] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  })

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => {
      const next = scrollEdgeState(row)
      setEdge((current) =>
        current.canScrollLeft === next.canScrollLeft &&
        current.canScrollRight === next.canScrollRight
          ? current
          : next
      )
    }
    update()
    row.addEventListener("scroll", update, { passive: true })
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    observer?.observe(row)
    for (const child of Array.from(row.children)) observer?.observe(child)
    // 縦のホイールを横に回す（passive にすると preventDefault できない）
    const onWheel = (event: WheelEvent) => {
      const delta = wheelToHorizontalDelta(event)
      if (delta === null) return
      const canMove =
        (delta < 0 && row.scrollLeft > 0) ||
        (delta > 0 && row.scrollLeft + row.clientWidth < row.scrollWidth)
      if (!canMove) return
      event.preventDefault()
      row.scrollLeft += delta
    }
    row.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      row.removeEventListener("scroll", update)
      row.removeEventListener("wheel", onWheel)
      observer?.disconnect()
    }
  }, [props.children])

  const scrollBy = (direction: -1 | 1) => {
    const row = rowRef.current
    if (!row) return
    row.scrollBy({
      left: direction * row.clientWidth * 0.7,
      behavior: "smooth",
    })
  }

  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-1 items-center",
        props.className
      )}
    >
      {edge.canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label={t`左へスクロール`}
          data-testid="model-library-chips-left"
          className="absolute left-0 z-10 hidden size-7 items-center justify-center rounded-full border bg-background/95 text-foreground shadow-sm hover:bg-muted md:flex"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
      )}
      <div
        ref={rowRef}
        data-testid={props.testId ?? "model-library-chips"}
        // マウスでつかんで動かせる（動いた直後のクリックはチップに届けない）
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return
          const row = rowRef.current
          if (!row) return
          dragRef.current = {
            startX: event.clientX,
            startScrollLeft: row.scrollLeft,
            isMoved: false,
          }
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current
          const row = rowRef.current
          if (!drag || !row) return
          const distance = event.clientX - drag.startX
          if (!drag.isMoved && Math.abs(distance) < 5) return
          drag.isMoved = true
          row.scrollLeft = drag.startScrollLeft - distance
        }}
        onPointerUp={() => {
          const drag = dragRef.current
          dragRef.current = null
          if (drag?.isMoved) {
            // クリックイベントの後に外す
            const row = rowRef.current
            if (row) row.dataset.dragged = "1"
            setTimeout(() => {
              if (row) delete row.dataset.dragged
            }, 0)
          }
        }}
        onPointerLeave={() => {
          dragRef.current = null
        }}
        onClickCapture={(event) => {
          if (rowRef.current?.dataset.dragged === "1") {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
        className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 md:pb-1.5"
      >
        {props.children}
      </div>
      {edge.canScrollRight && (
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label={t`右へスクロール`}
          data-testid="model-library-chips-right"
          className="absolute right-0 z-10 hidden size-7 items-center justify-center rounded-full border bg-background/95 text-foreground shadow-sm hover:bg-muted md:flex"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      )}
    </div>
  )
}
