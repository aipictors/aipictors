import { useEffect, useRef } from "react"
import { useCalendarFrameOptions } from "~/routes/($lang).my.calendar/hooks/use-calendar-frame-options"
import type { WeekStart } from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import type { CalendarPageState } from "~/routes/($lang).my.calendar/utils/calendar-page-state"
import { renderCalendarPage } from "~/routes/($lang).my.calendar/utils/draw-calendar-page"

type Props = Readonly<{
  year: number
  month: number
  weekStart: WeekStart
  page: CalendarPageState
  caption: string | null
  showQrCode: boolean
  showOfficialLogo: boolean
}>

/**
 * プレビューの倍率（2480×3508 の 1/4。高精細の画面でもぼけない程度）
 */
const PREVIEW_SCALE = 0.25

/**
 * 1 か月分の版下のプレビュー
 */
export function CalendarMonthPreview(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frame = useCalendarFrameOptions(
    props.page,
    props.showQrCode,
    props.showOfficialLogo,
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    renderCalendarPage(
      canvas,
      {
        ...frame,
        year: props.year,
        month: props.month,
        weekStart: props.weekStart,
        caption: props.caption,
      },
      PREVIEW_SCALE,
    )
  }, [frame, props.year, props.month, props.weekStart, props.caption])

  return (
    <canvas
      ref={canvasRef}
      className="aspect-[2480/3508] h-auto w-full rounded-sm border bg-white shadow-sm"
    />
  )
}
