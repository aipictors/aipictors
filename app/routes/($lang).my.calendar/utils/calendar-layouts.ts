export type Rect = { x: number; y: number; width: number; height: number }

const rect = (x: number, y: number, width: number, height: number): Rect => ({
  x,
  y,
  width,
  height,
})

const THIRD = 1 / 3

/**
 * 絵の枠の分け方。値は枠全体を 1 としたときの位置と大きさ
 */
export const CALENDAR_LAYOUTS = {
  SINGLE: [rect(0, 0, 1, 1)],
  COLUMNS_2: [rect(0, 0, 0.5, 1), rect(0.5, 0, 0.5, 1)],
  COLUMNS_3: [
    rect(0, 0, THIRD, 1),
    rect(THIRD, 0, THIRD, 1),
    rect(THIRD * 2, 0, THIRD, 1),
  ],
  ROWS_2: [rect(0, 0, 1, 0.5), rect(0, 0.5, 1, 0.5)],
  LEFT_1_RIGHT_2: [
    rect(0, 0, 0.5, 1),
    rect(0.5, 0, 0.5, 0.5),
    rect(0.5, 0.5, 0.5, 0.5),
  ],
  LEFT_2_RIGHT_1: [
    rect(0, 0, 0.5, 0.5),
    rect(0, 0.5, 0.5, 0.5),
    rect(0.5, 0, 0.5, 1),
  ],
  LEFT_1_RIGHT_3: [
    rect(0, 0, 0.6, 1),
    rect(0.6, 0, 0.4, THIRD),
    rect(0.6, THIRD, 0.4, THIRD),
    rect(0.6, THIRD * 2, 0.4, THIRD),
  ],
  TOP_1_BOTTOM_2: [
    rect(0, 0, 1, 0.55),
    rect(0, 0.55, 0.5, 0.45),
    rect(0.5, 0.55, 0.5, 0.45),
  ],
  TOP_2_BOTTOM_1: [
    rect(0, 0, 0.5, 0.45),
    rect(0.5, 0, 0.5, 0.45),
    rect(0, 0.45, 1, 0.55),
  ],
  TOP_1_BOTTOM_3: [
    rect(0, 0, 1, 0.6),
    rect(0, 0.6, THIRD, 0.4),
    rect(THIRD, 0.6, THIRD, 0.4),
    rect(THIRD * 2, 0.6, THIRD, 0.4),
  ],
  GRID_4: [
    rect(0, 0, 0.5, 0.5),
    rect(0.5, 0, 0.5, 0.5),
    rect(0, 0.5, 0.5, 0.5),
    rect(0.5, 0.5, 0.5, 0.5),
  ],
  GRID_6: [
    rect(0, 0, THIRD, 0.5),
    rect(THIRD, 0, THIRD, 0.5),
    rect(THIRD * 2, 0, THIRD, 0.5),
    rect(0, 0.5, THIRD, 0.5),
    rect(THIRD, 0.5, THIRD, 0.5),
    rect(THIRD * 2, 0.5, THIRD, 0.5),
  ],
} satisfies Record<string, Rect[]>

export type CalendarLayoutId = keyof typeof CALENDAR_LAYOUTS

export const isCalendarLayoutId = (value: string): value is CalendarLayoutId =>
  Object.hasOwn(CALENDAR_LAYOUTS, value)

export const CALENDAR_LAYOUT_IDS =
  Object.keys(CALENDAR_LAYOUTS).filter(isCalendarLayoutId)

/** いちばん多い分け方のコマの数 */
export const MAX_CALENDAR_CELLS = 6

/**
 * コマの位置と大きさ（px）。すきまはコマの間だけに空け、枠の外側には空けない
 */
export function getLayoutRects(
  layout: CalendarLayoutId,
  frame: Rect,
  gap: number,
): Rect[] {
  const isEdge = (value: number) => value < 0.001 || value > 0.999
  return CALENDAR_LAYOUTS[layout].map((cell) => {
    const inset = (value: number) => (isEdge(value) ? 0 : gap / 2)
    const left = frame.x + cell.x * frame.width + inset(cell.x)
    const top = frame.y + cell.y * frame.height + inset(cell.y)
    const right =
      frame.x + (cell.x + cell.width) * frame.width - inset(cell.x + cell.width)
    const bottom =
      frame.y +
      (cell.y + cell.height) * frame.height -
      inset(cell.y + cell.height)
    return { x: left, y: top, width: right - left, height: bottom - top }
  })
}
