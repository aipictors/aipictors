import { config } from "~/config"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"

type Options = {
  /**
   * 正規化URLがエラーになり元URLへフォールバックした場合など、
   * 生成物URLの正規化（generative-files への変換）を行わずにダウンロードする。
   */
  skipGenerativeNormalization?: boolean
}

function isSameOriginUrl(url: string): boolean {
  try {
    const resolved = new URL(url, window.location.href)
    return resolved.origin === window.location.origin
  } catch {
    return false
  }
}

function toCorsDownloadWorkerUrl(targetUrl: string): string {
  const workerBase = config.downloader.corsDownload
  const downloadUrl = new URL("/download", workerBase)
  downloadUrl.searchParams.set("url", targetUrl)
  return downloadUrl.toString()
}

export function getDownloadProxyUrl(
  originalUrl: string,
  options?: Options,
): string {
  if (!originalUrl) return originalUrl

  const normalizedUrl = options?.skipGenerativeNormalization
    ? originalUrl
    : normalizeGenerativeFileUrl(originalUrl)

  if (normalizedUrl.startsWith("blob:") || normalizedUrl.startsWith("data:")) {
    return normalizedUrl
  }

  // already proxied
  if (normalizedUrl.startsWith(config.downloader.corsDownload)) {
    return normalizedUrl
  }

  if (normalizedUrl.startsWith("/api/download-image")) {
    return normalizedUrl
  }

  if (isSameOriginUrl(normalizedUrl)) {
    return normalizedUrl
  }

  // Prefer the dedicated Worker proxy for cross-origin URLs.
  try {
    const absolute = new URL(normalizedUrl, window.location.href).toString()
    return toCorsDownloadWorkerUrl(absolute)
  } catch {
    // Fallback to the legacy same-origin proxy.
    return `/api/download-image?url=${encodeURIComponent(normalizedUrl)}`
  }
}

/**
 * 画像を直接 fetch できる（access-control-allow-origin: * を返す）このサイトの画像の置き場所
 */
const CORS_IMAGE_HOSTS = new Set([
  "generative-files.aipictors.com",
  "files.aipictors.com",
])

function toCorsImageUrl(url: string): string | null {
  try {
    const parsed = new URL(url, window.location.href)
    return parsed.protocol === "https:" && CORS_IMAGE_HOSTS.has(parsed.hostname)
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

/**
 * 画像の中身を fetch で取るときに試す URL（前から順に、失敗したら次）。
 * このサイトの画像は置き場所から直接取り、だめなときだけ中継の Worker（workers.dev）・
 * このサイトの中継（/api/download-image）を使う。
 * 中継の Worker だけだと、workers.dev に届かない回線・端末では保存が毎回失敗していた
 */
export function getDownloadFetchUrls(
  originalUrl: string,
  options?: Options,
): string[] {
  const proxied = getDownloadProxyUrl(originalUrl, options)
  if (
    !originalUrl ||
    proxied.startsWith("blob:") ||
    proxied.startsWith("data:")
  ) {
    return [proxied]
  }
  const normalizedUrl = options?.skipGenerativeNormalization
    ? originalUrl
    : normalizeGenerativeFileUrl(originalUrl)
  const direct = toCorsImageUrl(normalizedUrl)
  const urls = [direct, proxied]
  if (direct !== null) {
    urls.push(`/api/download-image?url=${encodeURIComponent(direct)}`)
  }
  return urls.filter(
    (url, index): url is string => url !== null && urls.indexOf(url) === index,
  )
}
