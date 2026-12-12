/**
 * 切り抜きの画面に渡す画像の長辺の上限（これより大きい画像は縮める）
 */
export const CROP_SOURCE_MAX_EDGE = 4096

/**
 * canvas の最大画素数（スマートフォンの Safari は約 1677 万画素を超えると真っ白・クラッシュする）
 */
export const CROP_SOURCE_MAX_PIXELS = 16_000_000

/**
 * 切り抜きに使う画像の大きさを決める。上限以下ならそのまま、超えるときは縦横比を保って縮める
 */
export function getCropSourceSize(
  width: number,
  height: number,
  maxEdge = CROP_SOURCE_MAX_EDGE,
  maxPixels = CROP_SOURCE_MAX_PIXELS,
): { width: number; height: number; isScaled: boolean } {
  if (width <= 0 || height <= 0) {
    return { width, height, isScaled: false }
  }
  const scale = Math.min(
    1,
    maxEdge / Math.max(width, height),
    Math.sqrt(maxPixels / (width * height)),
  )
  if (scale >= 1) {
    return { width, height, isScaled: false }
  }
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
    isScaled: true,
  }
}

export type CropSourceImage = {
  /** 切り抜きの画面に渡す URL */
  src: string
  /** 使い終わったら呼ぶ（縮めた画像の領域を解放する） */
  release: () => void
}

/**
 * 切り抜きの画面に渡す画像を用意する。大きい画像は長辺 4096px（16M 画素未満）に縮めた Blob URL にする。
 * 元の画像をそのまま渡すと、スマートフォンでは展開だけでメモリが足りず固まって落ちる
 */
export async function getCropSourceImage(
  src: string,
): Promise<CropSourceImage> {
  const unchanged: CropSourceImage = { src, release: () => {} }
  if (typeof createImageBitmap !== "function") return unchanged

  let bitmap: ImageBitmap | null = null
  try {
    const blob = await (await fetch(src)).blob()
    bitmap = await createImageBitmap(blob)
    const size = getCropSourceSize(bitmap.width, bitmap.height)
    if (!size.isScaled) return unchanged

    const canvas = document.createElement("canvas")
    canvas.width = size.width
    canvas.height = size.height
    const ctx = canvas.getContext("2d")
    if (ctx === null) return unchanged
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, size.width, size.height)
    const scaled = await new Promise<Blob | null>((resolve) =>
      // 透明な部分を残すため、写真は JPEG、それ以外は PNG にする
      canvas.toBlob(
        resolve,
        blob.type === "image/jpeg" ? "image/jpeg" : "image/png",
        0.95,
      ),
    )
    // 画素の領域をすぐ解放する
    canvas.width = 0
    canvas.height = 0
    if (scaled === null) return unchanged
    const url = URL.createObjectURL(scaled)
    return { src: url, release: () => URL.revokeObjectURL(url) }
  } catch (error) {
    // 縮められないときは元の画像で続ける（これまでと同じ動き）
    console.error(error)
    return unchanged
  } finally {
    bitmap?.close()
  }
}
