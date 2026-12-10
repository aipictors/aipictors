/** 参考画像の板: 画像の長辺（px）。IndexedDB に入れる前にこの大きさへ縮める */
export const studioBoardMaxSize = 1280

/** 縮小後の大きさ（縦横比はそのまま。拡大はしない） */
export const toBoardSize = (width: number, height: number) => {
  const scale = Math.min(1, studioBoardMaxSize / Math.max(width, height, 1))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** 板の縦横比（幅 / 高さ）。細すぎ・太すぎは 0.1〜10 に収める */
export const toBoardAspect = (width: number, height: number) =>
  Math.min(10, Math.max(0.1, width / Math.max(1, height)))

/** 画像ファイルを縮めて WebP の data URL にする（ブラウザ専用） */
export const readBoardImage = async (
  file: File,
): Promise<{ src: string; aspect: number } | null> => {
  try {
    const bitmap = await createImageBitmap(file)
    const size = toBoardSize(bitmap.width, bitmap.height)
    const canvas = document.createElement("canvas")
    canvas.width = size.width
    canvas.height = size.height
    const context = canvas.getContext("2d")
    if (context === null) return null
    context.drawImage(bitmap, 0, 0, size.width, size.height)
    return {
      src: canvas.toDataURL("image/webp", 0.88),
      aspect: toBoardAspect(bitmap.width, bitmap.height),
    }
  } catch {
    return null
  }
}
