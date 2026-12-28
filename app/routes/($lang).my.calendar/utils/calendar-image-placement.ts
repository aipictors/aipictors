import type { Rect } from "~/routes/($lang).my.calendar/utils/calendar-layouts"

/**
 * イラストの入れ方。AUTO は、1 枚だけのときは枠とだいたい同じ形なら切り抜き、縦長などは全体を入れて余白を作る。
 * 分けたときは、コマごとに余白があると見づらいので切り抜く（resolveImageAdjust）
 */
export type CalendarImageFit = "AUTO" | "COVER" | "CONTAIN"

export type CalendarImageAdjust = {
  fit: CalendarImageFit
  /** 入れ方で決まる大きさに対する倍率 */
  zoom: number
  /** 0（左・上に寄せる）〜 1（右・下に寄せる）。null は自動 */
  positionX: number | null
  positionY: number | null
}

export const DEFAULT_IMAGE_ADJUST: CalendarImageAdjust = {
  fit: "AUTO",
  zoom: 1,
  positionX: null,
  positionY: null,
}

export const MIN_IMAGE_ZOOM = 0.5
export const MAX_IMAGE_ZOOM = 4

/**
 * 分けたときの AUTO を切り抜きに直す
 */
export function resolveImageAdjust(
  adjust: CalendarImageAdjust,
  cellCount: number,
): CalendarImageAdjust {
  return adjust.fit === "AUTO" && cellCount > 1
    ? { ...adjust, fit: "COVER" }
    : adjust
}

/**
 * コマに対して絵を切り抜くか（AUTO は縦横比が 0.75〜1.4 倍なら切り抜く。4:3 の枠に 16:9 も切り抜く）
 */
export function shouldCoverImage(
  fit: CalendarImageFit,
  imageWidth: number,
  imageHeight: number,
  cellWidth: number,
  cellHeight: number,
): boolean {
  if (fit === "COVER") return true
  if (fit === "CONTAIN") return false
  const ratio = imageWidth / imageHeight / (cellWidth / cellHeight)
  return ratio > 0.75 && ratio < 1.4
}

/**
 * 絵を置く位置と大きさ。はみ出した分はコマで切り抜く。
 * 縦長の絵は顔が上にあることが多いので、縦にはみ出すときの自動の位置は上から 1/4
 */
export function getImagePlacement(
  cell: Rect,
  imageWidth: number,
  imageHeight: number,
  adjust: CalendarImageAdjust,
): Rect & { positionX: number; positionY: number } {
  const scaleX = cell.width / imageWidth
  const scaleY = cell.height / imageHeight
  const isCover = shouldCoverImage(
    adjust.fit,
    imageWidth,
    imageHeight,
    cell.width,
    cell.height,
  )
  const scale =
    (isCover ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY)) *
    adjust.zoom
  const width = imageWidth * scale
  const height = imageHeight * scale
  const positionX = adjust.positionX ?? 0.5
  const positionY = adjust.positionY ?? (height > cell.height + 1 ? 0.25 : 0.5)
  return {
    x: cell.x + (cell.width - width) * positionX,
    y: cell.y + (cell.height - height) * positionY,
    width,
    height,
    positionX,
    positionY,
  }
}

/**
 * 絵を動かした量（px）を位置（0〜1）に直す。動かす余地がない向きは変えない
 */
export function movePosition(
  position: number,
  delta: number,
  cellSize: number,
  imageSize: number,
): number {
  const room = cellSize - imageSize
  if (Math.abs(room) < 1) return position
  return Math.min(1, Math.max(0, position + delta / room))
}
