import {
  getCalendarMonthGrid,
  type WeekStart,
  weekdayOfColumn,
} from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import { getJapaneseHolidaysOfMonth } from "~/routes/($lang).my.calendar/utils/japanese-holidays"

/**
 * 版下の大きさ（A4 縦・300dpi）とイラストの枠（横長 4:3）
 */
export const CALENDAR_PAGE = {
  width: 2480,
  height: 3508,
  frame: { x: 100, y: 100, width: 2280, height: 1710 },
} as const

/**
 * イラストの入れ方。AUTO は枠とだいたい同じ形なら切り抜き、縦長などは全体を入れて余白をぼかした絵で埋める
 */
export type CalendarImageFit = "AUTO" | "COVER" | "CONTAIN"

export type CalendarPageOptions = {
  year: number
  /** 1〜12 */
  month: number
  weekStart: WeekStart
  image: CanvasImageSource | null
  imageWidth: number
  imageHeight: number
  fit: CalendarImageFit
  /** 右下に入れる作品のタイトル（入れないときは null） */
  caption: string | null
  /** 絵がないときに枠に出す文 */
  placeholder: string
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
 * 枠に対して絵を切り抜くか（AUTO は縦横比が 0.75〜1.4 倍なら切り抜く。16:9 も切り抜く）
 */
export function shouldCoverImage(
  fit: CalendarImageFit,
  imageWidth: number,
  imageHeight: number,
): boolean {
  if (fit === "COVER") return true
  if (fit === "CONTAIN") return false
  if (imageWidth <= 0 || imageHeight <= 0) return true
  const frameRatio = CALENDAR_PAGE.frame.width / CALENDAR_PAGE.frame.height
  const ratio = imageWidth / imageHeight / frameRatio
  return ratio > 0.75 && ratio < 1.4
}

/**
 * 切り抜くときに使う元の絵の範囲。縦長の絵は顔が上にあることが多いので、上から 1/4 の位置を中心にする
 */
export function getCoverSourceRect(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const scale = Math.max(frameWidth / imageWidth, frameHeight / imageHeight)
  const sw = frameWidth / scale
  const sh = frameHeight / scale
  return {
    sx: (imageWidth - sw) / 2,
    sy: (imageHeight - sh) * 0.25,
    sw,
    sh,
  }
}

function drawImageInFrame(
  ctx: CanvasRenderingContext2D,
  options: CalendarPageOptions,
) {
  const { frame } = CALENDAR_PAGE
  const { image, imageWidth, imageHeight } = options

  if (image === null || imageWidth <= 0 || imageHeight <= 0) {
    ctx.fillStyle = COLORS.frameEmpty
    ctx.fillRect(frame.x, frame.y, frame.width, frame.height)
    ctx.fillStyle = COLORS.sub
    ctx.font = font(72)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(
      options.placeholder,
      frame.x + frame.width / 2,
      frame.y + frame.height / 2,
    )
    return
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(frame.x, frame.y, frame.width, frame.height)
  ctx.clip()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"

  if (shouldCoverImage(options.fit, imageWidth, imageHeight)) {
    const { sx, sy, sw, sh } = getCoverSourceRect(
      imageWidth,
      imageHeight,
      frame.width,
      frame.height,
    )
    ctx.drawImage(
      image,
      sx,
      sy,
      sw,
      sh,
      frame.x,
      frame.y,
      frame.width,
      frame.height,
    )
  } else {
    drawBlurredBackground(ctx, options)
    const scale = Math.min(frame.width / imageWidth, frame.height / imageHeight)
    const width = imageWidth * scale
    const height = imageHeight * scale
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)"
    ctx.shadowBlur = 40
    ctx.drawImage(
      image,
      frame.x + (frame.width - width) / 2,
      frame.y + (frame.height - height) / 2,
      width,
      height,
    )
  }
  ctx.restore()
}

/**
 * 余白を同じ絵のぼかしで埋める。ctx.filter は Safari で効かないので、小さく縮めてから引き伸ばしてぼかす
 */
function drawBlurredBackground(
  ctx: CanvasRenderingContext2D,
  options: CalendarPageOptions,
) {
  const { frame } = CALENDAR_PAGE
  const { image, imageWidth, imageHeight } = options
  if (image === null) return
  const small = document.createElement("canvas")
  small.width = 32
  small.height = 24
  const smallCtx = small.getContext("2d")
  if (smallCtx !== null) {
    const { sx, sy, sw, sh } = getCoverSourceRect(
      imageWidth,
      imageHeight,
      small.width,
      small.height,
    )
    smallCtx.imageSmoothingQuality = "high"
    smallCtx.drawImage(image, sx, sy, sw, sh, 0, 0, small.width, small.height)
    ctx.drawImage(small, frame.x, frame.y, frame.width, frame.height)
  }
  small.width = 0
  small.height = 0
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)"
  ctx.fillRect(frame.x, frame.y, frame.width, frame.height)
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

  drawImageInFrame(ctx, options)

  // 作品のタイトル（枠の下の右寄せ）
  if (options.caption) {
    ctx.fillStyle = COLORS.sub
    ctx.font = font(34)
    ctx.textAlign = "right"
    ctx.textBaseline = "top"
    const caption =
      options.caption.length > 40
        ? `${options.caption.slice(0, 40)}…`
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
