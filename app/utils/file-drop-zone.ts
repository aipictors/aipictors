/**
 * その場で画像のドロップを受け取る領域につける属性
 * root のドロップ処理（画像をドロップすると投稿画面へ移る）は、この中へのドロップには手を出さない
 */
export const FILE_DROP_ZONE_ATTRIBUTE = "data-file-drop-zone"

type ClosestTarget = { closest: (selector: string) => unknown }

/**
 * ドロップ先がその場で受け取る領域の中か
 */
export const isInsideFileDropZone = (target: unknown): boolean => {
  if (target === null || typeof target !== "object") return false
  const closest = (target as Partial<ClosestTarget>).closest
  if (typeof closest !== "function") return false
  return closest.call(target, `[${FILE_DROP_ZONE_ATTRIBUTE}]`) != null
}

/**
 * ファイルをドラッグ中に「投稿画面へ移る」案内（水色の画面と＋）を出すか
 * dragenter でも dragover でも同じ判定にする（dragenter だけ領域を見ないと、領域の中で子の要素をまたぐたびに一瞬点滅する）
 */
export const shouldShowFileDropOverlay = (
  enterCount: number,
  target: unknown,
): boolean => enterCount > 0 && !isInsideFileDropZone(target)

/**
 * ドロップされたファイルのうち最初の画像
 */
export const pickFirstImageFile = (
  files: ArrayLike<File> | null | undefined,
): File | null => {
  if (!files) return null
  return (
    Array.from(files).find((file) => file.type.startsWith("image/")) ?? null
  )
}
