import qrcode from "qrcode-generator"
import type { Rect } from "~/routes/($lang).my.calendar/utils/calendar-layouts"
import { isOfficialCalendarWork } from "~/routes/($lang).my.calendar/utils/official-calendar-works"

/** 読み取りに必要な周りの白い余白（マスの数） */
const QUIET_ZONE = 4

/** 作品のページ（公式のぴくたーちゃんの絵は、ぴくたーちゃんのページ） */
export const toWorkPageUrl = (workId: string) =>
  isOfficialCalendarWork(workId)
    ? "https://www.aipictors.com/pictor-chan"
    : `https://www.aipictors.com/posts/${workId}`

/**
 * コマの右下に QR コードを描き、その左端の位置を返す。1 マスを整数の px にして、印刷したときに境目がにじまないようにする
 */
export function drawQrCode(
  ctx: CanvasRenderingContext2D,
  text: string,
  cell: Rect,
): number {
  const qr = qrcode(0, "M")
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  const total = count + QUIET_ZONE * 2
  // 大きいコマで約 2.2cm、小さいコマでも約 1.6cm（300dpi）
  const moduleSize = Math.min(cell.width, cell.height) > 900 ? 7 : 5
  const size = total * moduleSize
  const left = Math.round(cell.x + cell.width - size - 24)
  const top = Math.round(cell.y + cell.height - size - 24)

  ctx.fillStyle = "#ffffff"
  ctx.fillRect(left, top, size, size)
  ctx.fillStyle = "#000000"
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (!qr.isDark(row, column)) continue
      ctx.fillRect(
        left + (column + QUIET_ZONE) * moduleSize,
        top + (row + QUIET_ZONE) * moduleSize,
        moduleSize,
        moduleSize,
      )
    }
  }
  return left
}
