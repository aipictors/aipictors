import type { Rect } from "~/routes/($lang).my.calendar/utils/calendar-layouts"

export const OFFICIAL_LOGO_URL = "/images/pictor-chan/calendar/logo.png"

/** 大きいコマでの大きさ（版下の px。印刷で幅 約 4.2cm） */
const PLATE = { width: 496, paddingX: 28, paddingY: 22, radius: 24 }

/**
 * コマの右下にロゴを描く。文字が灰色で暗い絵では読めないので、半透明の白い下地に載せる。
 * right はロゴの右端（QR コードがあるときはその左）
 */
export function drawOfficialLogo(
  ctx: CanvasRenderingContext2D,
  logo: ImageBitmap,
  cell: Rect,
  right: number,
) {
  const width = Math.min(PLATE.width, cell.width * 0.4)
  const scale = width / PLATE.width
  const paddingX = PLATE.paddingX * scale
  const paddingY = PLATE.paddingY * scale
  const logoWidth = width - paddingX * 2
  const logoHeight = (logoWidth * logo.height) / logo.width
  const height = logoHeight + paddingY * 2
  const left = right - width
  const top = cell.y + cell.height - height - 24

  ctx.fillStyle = "rgba(255, 255, 255, 0.86)"
  ctx.beginPath()
  ctx.roundRect(left, top, width, height, PLATE.radius * scale)
  ctx.fill()
  ctx.drawImage(logo, left + paddingX, top + paddingY, logoWidth, logoHeight)
}
