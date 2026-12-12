import type { Area } from "react-easy-crop"

/**
 * urlをもとにimage要素を作成
 */
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener("load", () => resolve(image))
    image.addEventListener("error", (error) => reject(error))
    // CodeSandboxでCORSエラーを回避するために必要
    image.setAttribute("crossOrigin", "anonymous")
    image.src = url
  })

/**
 * 切り抜き結果の canvas の最大画素数
 */
const MAX_CANVAS_PIXELS = 16_000_000

/**
 * 画像トリミングを行い新たな画像urlを作成
 */
export async function getCroppedImage(
  imageSrc: string,
  pixelCrop: Area,
  fileExtension = "webp",
): Promise<string> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")

  if (!ctx) {
    return ""
  }

  // 画像全体を canvas に描いて getImageData で全画素を読むと、大きい画像では
  // メモリが足りずに画面が固まって落ちる。切り抜く範囲だけを canvas に描く
  const sourceX = Math.max(0, Math.round(pixelCrop.x))
  const sourceY = Math.max(0, Math.round(pixelCrop.y))
  const sourceWidth = Math.max(1, Math.round(pixelCrop.width))
  const sourceHeight = Math.max(1, Math.round(pixelCrop.height))

  // ブラウザの canvas の上限（スマートフォンは約 1677 万画素）を超えるときは縮める
  const scale = Math.min(
    1,
    Math.sqrt(MAX_CANVAS_PIXELS / (sourceWidth * sourceHeight)),
  )
  canvas.width = Math.max(1, Math.floor(sourceWidth * scale))
  canvas.height = Math.max(1, Math.floor(sourceHeight * scale))

  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  )

  // canvasを画像に変換してBase64形式で返す
  return new Promise((resolve, reject) => {
    try {
      const base64 = canvas.toDataURL(`image/${fileExtension ?? "png"}`)
      resolve(base64)
    } catch (_error) {
      reject(new Error("Failed to convert canvas to Base64"))
    }
  })
}
