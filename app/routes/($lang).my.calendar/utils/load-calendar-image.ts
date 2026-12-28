import { getDownloadFetchUrls } from "~/routes/($lang).generation._index/utils/get-download-proxy-url"
import { fetchImageBlob } from "~/routes/($lang).generation._index/utils/download-image-file"

/**
 * canvas に描ける画像を読む。<img> を直接描くと別ドメインの画像で canvas が汚れて書き出せないので、
 * 画像の置き場所（CORS あり）→ 中継の順に fetch して ImageBitmap にする。使い終わったら close() する
 */
export async function loadCalendarImage(url: string): Promise<ImageBitmap> {
  const blob = await fetchImageBlob(getDownloadFetchUrls(url))
  return await createImageBitmap(blob)
}

const previewCache = new Map<string, Promise<ImageBitmap>>()

/**
 * プレビュー用（サムネイルの大きさ）。同じ絵を何度も読まないように覚えておく
 */
export function loadCalendarPreviewImage(url: string): Promise<ImageBitmap> {
  const cached = previewCache.get(url)
  if (cached) return cached
  const promise = loadCalendarImage(url)
  // 失敗したものは覚えずに、次に開いたときにもう一度読む
  promise.catch(() => previewCache.delete(url))
  previewCache.set(url, promise)
  return promise
}
