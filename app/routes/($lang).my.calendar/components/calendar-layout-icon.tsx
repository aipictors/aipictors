import {
  type CalendarLayoutId,
  getLayoutRects,
} from "~/routes/($lang).my.calendar/utils/calendar-layouts"

type Props = Readonly<{ layout: CalendarLayoutId }>

const FRAME = { x: 1, y: 1, width: 38, height: 28.5 }

/**
 * 絵の分け方の見本
 */
export function CalendarLayoutIcon(props: Props) {
  return (
    <svg viewBox="0 0 40 30.5" className="h-7 w-auto" aria-hidden="true">
      {getLayoutRects(props.layout, FRAME, 2).map((rect) => (
        <rect
          key={`${rect.x}-${rect.y}`}
          {...rect}
          rx={1.5}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}
