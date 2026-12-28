import { blurPixels } from "~/routes/($lang).my.calendar/utils/blur-pixels"
import {
  getCalendarMonthGrid,
  type WeekStart,
  weekdayOfColumn,
} from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import {
  type CalendarImageAdjust,
  getImagePlacement,
  resolveImageAdjust,
} from "~/routes/($lang).my.calendar/utils/calendar-image-placement"
import {
  type CalendarLayoutId,
  getLayoutRects,
  type Rect,
} from "~/routes/($lang).my.calendar/utils/calendar-layouts"
import type { CalendarMargin } from "~/routes/($lang).my.calendar/utils/calendar-page-state"
import { drawOfficialLogo } from "~/routes/($lang).my.calendar/utils/draw-official-logo"
import { drawQrCode } from "~/routes/($lang).my.calendar/utils/draw-qr-code"
import { getJapaneseHolidaysOfMonth } from "~/routes/($lang).my.calendar/utils/japanese-holidays"

/**
 * 版下の大きさ（A4 縦・300dpi）とイラストの枠（横長 4:3）
 */
export const CALENDAR_PAGE = {
  width: 2480,
  height: 3508,
  frame: { x: 100, y: 100, width: 2280, height: 1710 },
} as const

/** 絵の枠の 1 コマに描くもの */
export type CalendarFrameCell = {
  /** null はまだ選んでいない・読み込み中 */
  image: ImageBitmap | null
  adjust: CalendarImageAdjust
  /** 絵がないときにコマに出す文 */
  placeholder: string
  /** 右下に入れる QR コードの中身（入れないときは null） */
  qrText: string | null
  /** 右下に入れる Aipictors のロゴ（公式の絵だけ。入れないときは null） */
  logo: ImageBitmap | null
}

export type CalendarFrameOptions = {
  layout: CalendarLayoutId
  cells: CalendarFrameCell[]
  margin: CalendarMargin
  marginColor: string
  gap: number
  gapColor: string
}

export type CalendarPageOptions = CalendarFrameOptions & {
  year: number
  /** 1〜12 */
  month: number
  weekStart: WeekStart
  /** 枠の右下に入れる作品のタイトル（入れないときは null） */
  caption: string | null
}

const FONT_FAMILY =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif'

const COLORS = {
  text: "#222222",
  sub: "#888888",
  line: "#e2e2e2",
  sunday: "#d9363e",
  saturday: "#2f6fd6",
  frameEmpty: "#f1f1f1",
}

const MONTH_NAMES = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
]

const WEEKDAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

const font = (size: number, weight = 400) =>
  `${weight} ${size}px ${FONT_FAMILY}`

/**
 * 絵の枠（分け方のコマすべて）を描く。編集の画面ではこの枠だけを大きく出す
 */
export function drawCalendarFrame(
  ctx: CanvasRenderingContext2D,
  options: CalendarFrameOptions,
) {
  const { frame } = CALENDAR_PAGE
  const rects = getLayoutRects(options.layout, frame, options.gap)
  ctx.save()
  ctx.fillStyle = options.gapColor
  ctx.fillRect(frame.x, frame.y, frame.width, frame.height)
  rects.forEach((rect, index) => {
    const cell = options.cells[index]
    if (cell !== undefined) drawCell(ctx, rect, cell, options)
  })
  ctx.restore()
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  cell: CalendarFrameCell,
  options: CalendarFrameOptions,
) {
  const { image } = cell
  if (image === null || image.width <= 0 || image.height <= 0) {
    ctx.fillStyle = COLORS.frameEmpty
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
    ctx.fillStyle = COLORS.sub
    ctx.font = font(Math.min(72, rect.width / 14))
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(
      cell.placeholder,
      rect.x + rect.width / 2,
      rect.y + rect.height / 2,
    )
    return
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x, rect.y, rect.width, rect.height)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"

  const placement = getImagePlacement(
    rect,
    image.width,
    image.height,
    resolveImageAdjust(cell.adjust, options.cells.length),
  )
  const hasMargin =
    placement.width < rect.width - 1 || placement.height < rect.height - 1
  if (hasMargin && options.margin === "BLUR") {
    drawBlurredBackground(ctx, rect, image)
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)"
    ctx.shadowBlur = 40
  } else {
    // 透明な部分がある絵の下地にもなる
    ctx.fillStyle = options.marginColor
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
  }
  ctx.drawImage(
    image,
    placement.x,
    placement.y,
    placement.width,
    placement.height,
  )
  ctx.shadowColor = "transparent"
  const qrLeft =
    cell.qrText === null ? null : drawQrCode(ctx, cell.qrText, rect)
  if (cell.logo !== null) {
    const right = qrLeft === null ? rect.x + rect.width - 24 : qrLeft - 16
    drawOfficialLogo(ctx, cell.logo, rect, right)
  }
  ctx.restore()
}

/**
 * 余白を同じ絵のぼかしで埋める。ctx.filter は Safari で効かないので、小さい絵の画素を自前でぼかしてから引き伸ばす。
 * 縮めて引き伸ばすだけだと、iPhone では引き伸ばしたところが階段状に見えていた
 */
function drawBlurredBackground(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  image: ImageBitmap,
) {
  const small = document.createElement("canvas")
  const scale = 240 / Math.max(rect.width, rect.height)
  small.width = Math.max(1, Math.round(rect.width * scale))
  small.height = Math.max(1, Math.round(rect.height * scale))
  const smallCtx = small.getContext("2d", { willReadFrequently: true })
  if (smallCtx !== null) {
    const placement = getImagePlacement(
      { x: 0, y: 0, width: small.width, height: small.height },
      image.width,
      image.height,
      { fit: "COVER", zoom: 1, positionX: null, positionY: null },
    )
    smallCtx.imageSmoothingQuality = "high"
    smallCtx.drawImage(
      image,
      placement.x,
      placement.y,
      placement.width,
      placement.height,
    )
    const pixels = smallCtx.getImageData(0, 0, small.width, small.height)
    blurPixels(pixels.data, small.width, small.height, 8)
    smallCtx.putImageData(pixels, 0, 0)
    ctx.drawImage(small, rect.x, rect.y, rect.width, rect.height)
  }
  small.width = 0
  small.height = 0
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)"
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
}

/**
 * 右上に置く前後の月の小さいカレンダー
 */
function drawMiniMonth(
  ctx: CanvasRenderingContext2D,
  year: number,
  month: number,
  weekStart: WeekStart,
  left: number,
  top: number,
  width: number,
) {
  const holidays = getJapaneseHolidaysOfMonth(year, month)
  const rows = getCalendarMonthGrid(year, month, weekStart)
  const cellWidth = width / 7
  const rowHeight = 44

  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = COLORS.text
  ctx.font = font(40, 700)
  const titleLeft = left + cellWidth * 0.2
  ctx.fillText(String(month), titleLeft, top + 40)
  const titleWidth = ctx.measureText(String(month)).width
  ctx.fillStyle = COLORS.sub
  ctx.font = font(26, 500)
  ctx.fillText(`${year}`, titleLeft + titleWidth + 14, top + 40)

  ctx.textAlign = "center"
  rows.forEach((row, rowIndex) => {
    row.forEach((day, column) => {
      if (day === null) return
      const weekday = weekdayOfColumn(column, weekStart)
      ctx.fillStyle =
        weekday === 0 || holidays.has(day)
          ? COLORS.sunday
          : weekday === 6
            ? COLORS.saturday
            : COLORS.text
      ctx.font = font(28, 500)
      ctx.fillText(
        String(day),
        left + cellWidth * (column + 0.5),
        top + 100 + rowIndex * rowHeight,
      )
    })
  })
}

/**
 * 1 か月分の版下を描く。ctx は版下の大きさ（2480×3508）の座標で描く（プレビューは ctx.scale で縮める）
 */
export function drawCalendarPage(
  ctx: CanvasRenderingContext2D,
  options: CalendarPageOptions,
) {
  const { width, height, frame } = CALENDAR_PAGE
  const { year, month, weekStart } = options
  const right = frame.x + frame.width

  ctx.save()
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, width, height)

  drawCalendarFrame(ctx, options)

  // 作品のタイトル（枠の下の右寄せ）
  if (options.caption) {
    ctx.fillStyle = COLORS.sub
    ctx.font = font(34)
    ctx.textAlign = "right"
    ctx.textBaseline = "top"
    const caption =
      options.caption.length > 60
        ? `${options.caption.slice(0, 60)}…`
        : options.caption
    ctx.fillText(caption, right, frame.y + frame.height + 20)
  }

  // 月の数字・英語の月名・年
  const headerBaseline = 2160
  ctx.fillStyle = COLORS.text
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  ctx.font = font(300, 700)
  const monthText = String(month)
  ctx.fillText(monthText, frame.x, headerBaseline)
  const monthWidth = ctx.measureText(monthText).width
  ctx.font = font(84, 600)
  ctx.fillText(
    MONTH_NAMES[month - 1],
    frame.x + monthWidth + 50,
    headerBaseline - 110,
  )
  ctx.fillStyle = COLORS.sub
  ctx.font = font(64, 500)
  ctx.fillText(String(year), frame.x + monthWidth + 54, headerBaseline - 10)

  // 前後の月
  const miniWidth = 330
  const previous =
    month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }
  const next =
    month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 }
  drawMiniMonth(
    ctx,
    previous.year,
    previous.month,
    weekStart,
    right - miniWidth * 2 - 60,
    1900,
    miniWidth,
  )
  drawMiniMonth(
    ctx,
    next.year,
    next.month,
    weekStart,
    right - miniWidth,
    1900,
    miniWidth,
  )

  // 曜日の行
  const gridTop = 2260
  const gridBottom = 3400
  const cellWidth = frame.width / 7
  const headerHeight = 90
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let column = 0; column < 7; column++) {
    const weekday = weekdayOfColumn(column, weekStart)
    ctx.fillStyle =
      weekday === 0
        ? COLORS.sunday
        : weekday === 6
          ? COLORS.saturday
          : COLORS.sub
    ctx.font = font(44, 700)
    ctx.fillText(
      WEEKDAY_NAMES[weekday],
      frame.x + cellWidth * (column + 0.5),
      gridTop + headerHeight / 2,
    )
  }
  ctx.strokeStyle = COLORS.text
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(frame.x, gridTop + headerHeight)
  ctx.lineTo(right, gridTop + headerHeight)
  ctx.stroke()

  // 日付
  const holidays = getJapaneseHolidaysOfMonth(year, month)
  const rows = getCalendarMonthGrid(year, month, weekStart)
  const bodyTop = gridTop + headerHeight
  const rowHeight = Math.min(220, (gridBottom - bodyTop) / rows.length)
  rows.forEach((row, rowIndex) => {
    const top = bodyTop + rowIndex * rowHeight
    row.forEach((day, column) => {
      if (day === null) return
      const weekday = weekdayOfColumn(column, weekStart)
      const holiday = holidays.get(day)
      const centerX = frame.x + cellWidth * (column + 0.5)
      ctx.fillStyle =
        weekday === 0 || holiday !== undefined
          ? COLORS.sunday
          : weekday === 6
            ? COLORS.saturday
            : COLORS.text
      ctx.textBaseline = "alphabetic"
      ctx.font = font(100, 600)
      ctx.fillText(String(day), centerX, top + rowHeight * 0.55)
      if (holiday !== undefined) {
        ctx.font = font(holiday.length > 5 ? 32 : 36, 500)
        ctx.fillText(holiday, centerX, top + rowHeight * 0.84)
      }
    })
    ctx.strokeStyle = COLORS.line
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(frame.x, top + rowHeight)
    ctx.lineTo(right, top + rowHeight)
    ctx.stroke()
  })

  ctx.restore()
}

/**
 * 版下を指定の倍率で canvas に描く（1 で原寸の 2480×3508）
 */
export function renderCalendarPage(
  canvas: HTMLCanvasElement,
  options: CalendarPageOptions,
  scale = 1,
) {
  canvas.width = Math.round(CALENDAR_PAGE.width * scale)
  canvas.height = Math.round(CALENDAR_PAGE.height * scale)
  const ctx = canvas.getContext("2d")
  if (ctx === null) return
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  drawCalendarPage(ctx, options)
}

/**
 * 絵の枠だけを canvas に描く（編集の画面用）
 */
export function renderCalendarFrame(
  canvas: HTMLCanvasElement,
  options: CalendarFrameOptions,
  scale: number,
) {
  const { frame } = CALENDAR_PAGE
  canvas.width = Math.round(frame.width * scale)
  canvas.height = Math.round(frame.height * scale)
  const ctx = canvas.getContext("2d")
  if (ctx === null) return
  ctx.setTransform(scale, 0, 0, scale, -frame.x * scale, -frame.y * scale)
  drawCalendarFrame(ctx, options)
}
