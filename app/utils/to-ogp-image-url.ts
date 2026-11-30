/** SNS のカード用の画像の大きさ（files.aipictors.com/_ogp が返す JPEG） */
export const OGP_IMAGE_WIDTH = 1200
export const OGP_IMAGE_HEIGHT = 630

const FILES_ORIGIN = "https://files.aipictors.com/"

/**
 * og:image に使う URL。files.aipictors.com の画像は 1200x630 の JPEG（/_ogp/<キー>.jpg）にする。
 * 作品の画像は拡張子のない WebP で縦長も多く、LINE などのカードに画像が出なかった。
 * JPEG は aipictors-cron の image-resize-worker が作って R2 に保存する。
 * それ以外の URL（既定の OGP 画像・イベントの画像など）はそのまま返し、変換したかは isConverted で分かる
 */
export function toOgpImageUrl(url: string): {
  url: string
  isConverted: boolean
} {
  if (!url.startsWith(FILES_ORIGIN)) return { url, isConverted: false }
  const key = url.slice(FILES_ORIGIN.length).split(/[?#]/)[0]
  if (key.length === 0 || key.startsWith("_")) {
    return { url, isConverted: false }
  }
  return { url: `${FILES_ORIGIN}_ogp/${key}.jpg`, isConverted: true }
}
