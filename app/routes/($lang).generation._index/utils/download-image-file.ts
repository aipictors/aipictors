import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { toast } from "sonner"
import {
  getDownloadFetchUrls,
  getDownloadProxyUrl,
} from "~/routes/($lang).generation._index/utils/get-download-proxy-url"
import { addPngParameters } from "~/routes/($lang).generation._index/utils/png-generation-parameters"
import { fetchPublic } from "~/utils/fetch-public"

type Options = {
  skipGenerativeNormalization?: boolean
  /**
   * 画像を PNG に変換してダウンロードする。
   * 変換には fetch + Canvas を使うため、環境やCORSによって失敗する場合は通常ダウンロードへフォールバックする。
   */
  convertToPng?: boolean
  /**
   * 互換用（旧オプション名）。convertToPng と同義。
   */
  convertJpegToPng?: boolean
  /**
   * PNG に生成情報が無いときに書き込む生成情報（convertToPng のときだけ使う）
   */
  pngParameters?: string
  /**
   * 渡すと、iPhone で保存が止められたときの「保存する」ボタンと、失敗したときのお知らせを出す
   */
  i18n?: I18n
}

async function withPngParameters(blob: Blob, parameters?: string) {
  if (!parameters) return blob
  const data = new Uint8Array(await blob.arrayBuffer())
  return new Blob([new Uint8Array(addPngParameters(data, parameters))], {
    type: "image/png",
  })
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_")
}

function createDownloadLink(url: string, filename?: string) {
  const linkNode = document.createElement("a")
  linkNode.href = url
  // filename を渡さない場合は、レスポンス側(Content-Disposition)に任せる
  linkNode.download = filename ?? ""
  linkNode.rel = "noopener"
  return linkNode
}

/**
 * ダウンロードのリンクを押したあと、少し待ってから blob の URL を消す。
 * すぐ消すと Safari（特に iPhone）は保存を始める前に URL を見失い、
 * 白いページに「WebKitBlobResource error」と出て保存できないことがある。
 */
export function revokeObjectUrlLater(url: string, delayMs = 60000) {
  setTimeout(() => URL.revokeObjectURL(url), delayMs)
}

/**
 * iPhone・iPad（iOS の Safari・Chrome などはどれも WebKit）か
 */
export function isAppleTouchDevice(
  userAgent: string = navigator.userAgent,
  maxTouchPoints: number = navigator.maxTouchPoints ?? 0,
): boolean {
  if (/iP(hone|ad|od)/.test(userAgent)) return true
  // iPadOS の Safari は Mac の UA を名乗るので、タッチ対応かで見分ける
  return userAgent.includes("Macintosh") && maxTouchPoints > 1
}

/**
 * iOS の WebKit は、ボタンを押してから約 1 秒を過ぎて始めた保存（a.click）を
 * 押した操作によるものとみなさず、何も表示せずに止めることがある。画像の取得と生成情報の
 * 書き込みがこれより長くかかったら、押し直し用の「保存する」ボタンを出す
 */
export const USER_GESTURE_WINDOW_MS = 800

export function shouldOfferManualSave(
  startedAt: number,
  now: number,
  isAppleTouch: boolean,
): boolean {
  return isAppleTouch && now - startedAt > USER_GESTURE_WINDOW_MS
}

function clickDownloadLink(url: string, filename?: string) {
  const linkNode = createDownloadLink(url, filename)
  document.body.appendChild(linkNode)
  linkNode.click()
  document.body.removeChild(linkNode)
}

/**
 * 保存を始める。iPhone で準備に時間がかかったときは、保存を試したうえで
 * 「保存する」ボタン付きのお知らせを出す（ボタンを押した操作の中で保存し直すので止められない）
 */
function startDownload(
  url: string,
  filename: string | undefined,
  startedAt: number,
  i18n: I18n | undefined,
) {
  clickDownloadLink(url, filename)
  if (!i18n) return
  if (!shouldOfferManualSave(startedAt, Date.now(), isAppleTouchDevice())) {
    return
  }
  toast(i18n._(msg`画像の保存の準備ができました`), {
    description: i18n._(
      msg`保存が始まらないときは「保存する」を押してください`,
    ),
    duration: 30000,
    action: {
      label: i18n._(msg`保存する`),
      onClick: () => clickDownloadLink(url, filename),
    },
  })
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("画像の変換に失敗しました。"))
        return
      }
      resolve(blob)
    }, type)
  })
}

async function convertJpegBlobToPngBlob(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)

  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
    ctx.drawImage(bitmap, 0, 0)
    return canvas.convertToBlob({ type: "image/png" })
  }

  const canvas = document.createElement("canvas")
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
  ctx.drawImage(bitmap, 0, 0)
  return canvasToBlob(canvas, "image/png")
}

async function convertImageBlobToPngBlob(blob: Blob): Promise<Blob> {
  // Prefer createImageBitmap for performance; fallback to <img> if needed.
  try {
    const bitmap = await createImageBitmap(blob)

    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
      ctx.drawImage(bitmap, 0, 0)
      return canvas.convertToBlob({ type: "image/png" })
    }

    const canvas = document.createElement("canvas")
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
    ctx.drawImage(bitmap, 0, 0)
    return canvasToBlob(canvas, "image/png")
  } catch {
    // Fallback path (Safari edge cases etc.)
    const objectUrl = URL.createObjectURL(blob)
    try {
      const img = document.createElement("img")
      img.decoding = "async"
      img.src = objectUrl
      await img.decode()

      if (typeof OffscreenCanvas !== "undefined") {
        const canvas = new OffscreenCanvas(img.naturalWidth, img.naturalHeight)
        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
        ctx.drawImage(img, 0, 0)
        return canvas.convertToBlob({ type: "image/png" })
      }

      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("Canvas の初期化に失敗しました。")
      ctx.drawImage(img, 0, 0)
      return canvasToBlob(canvas, "image/png")
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }
}

/**
 * 前の URL から順に画像を取る（通信エラー・エラーの応答なら次の URL）。どれもだめなら最後のエラーを投げる
 */
export async function fetchImageBlob(
  urls: string[],
  fetcher: (url: string) => Promise<Response> = fetchPublic,
): Promise<Blob> {
  let lastError: unknown = new Error("画像の URL がありません")
  for (const url of urls) {
    try {
      const response = await fetcher(url)
      if (!response.ok) {
        lastError = new Error(
          `画像を取得できませんでした（${response.status}）`,
        )
        continue
      }
      return await response.blob()
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

export const downloadImageFile = async (
  _fileName: string,
  imageUrl: string,
  options?: Options,
): Promise<void> => {
  if (!imageUrl) {
    console.error("画像が存在しません")
    return
  }

  const startedAt = Date.now()
  const i18n = options?.i18n

  try {
    const downloadUrl = getDownloadProxyUrl(imageUrl, options)

    const shouldConvertToPng =
      options?.convertToPng === true || options?.convertJpegToPng === true

    if (shouldConvertToPng) {
      const safeBaseName = sanitizeFileName(_fileName || "file")

      // Prefer HEAD to avoid buffering already-PNG files.
      // 生成情報を書き込むときは中身が要るので GET する
      if (!options?.pngParameters) {
        try {
          const headResponse = await fetchPublic(downloadUrl, {
            method: "HEAD",
          })
          const contentType = (headResponse.headers.get("content-type") ?? "")
            .toLowerCase()
            .trim()

          if (contentType.startsWith("image/png")) {
            startDownload(downloadUrl, `${safeBaseName}.png`, startedAt, i18n)
            return
          }
        } catch {
          // If HEAD fails, continue with GET-based detection.
        }
      }

      const blob = await fetchImageBlob(getDownloadFetchUrls(imageUrl, options))

      const mime = (blob.type || "").toLowerCase().trim()

      // Already PNG: just download with .png filename
      if (mime.startsWith("image/png")) {
        const objectUrl = URL.createObjectURL(
          await withPngParameters(blob, options?.pngParameters),
        )
        startDownload(objectUrl, `${safeBaseName}.png`, startedAt, i18n)
        revokeObjectUrlLater(objectUrl)
        return
      }

      // Convert common raster images (jpeg/webp/others) into PNG
      if (mime.startsWith("image/")) {
        const pngBlob = mime.startsWith("image/jpeg")
          ? await convertJpegBlobToPngBlob(blob)
          : await convertImageBlobToPngBlob(blob)

        const objectUrl = URL.createObjectURL(
          await withPngParameters(pngBlob, options?.pngParameters),
        )
        startDownload(objectUrl, `${safeBaseName}.png`, startedAt, i18n)
        revokeObjectUrlLater(objectUrl)
        return
      }

      // Unexpected content: fallback to default download (Content-Disposition)
      startDownload(downloadUrl, undefined, startedAt, i18n)
      return
    }

    // Let the proxy set Content-Disposition (timestamp naming). Using an <a> click keeps it
    // closer to a user gesture and avoids buffering large blobs in memory.
    const linkNode = createDownloadLink(downloadUrl)

    document.body.appendChild(linkNode)
    linkNode.click()
    document.body.removeChild(linkNode)
  } catch (error) {
    console.error(error)
    // 今までは何も出さずに終わり、押しても反応がないように見えていた
    if (i18n) {
      toast(i18n._(msg`画像を保存できませんでした`), {
        description: i18n._(
          msg`もう一度お試しいただくか、画像を大きく表示して長押しで保存してください`,
        ),
      })
    }
  }
}
