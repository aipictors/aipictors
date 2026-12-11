/**
 * 画像を中継するルート（api.download-image / api.download-images-zip / api.proxy-image）の共通部品。
 * https だけ・転送先を追わない・大きさと待ち時間を限る
 */

/** 実際に使っている R2 の公開バケット（`*.r2.dev` 全体は他人のバケットも通るので許さない） */
const ALLOWED_R2_HOSTS = new Set([
  "pub-c8b482e79e9f4e7ab4fc35d3eb5ecda8.r2.dev",
])

export const isAllowedImageHost = (hostname: string): boolean => {
  const lower = hostname.toLowerCase()
  if (lower === "aipictors.com" || lower.endsWith(".aipictors.com")) {
    return true
  }
  return ALLOWED_R2_HOSTS.has(lower)
}

export const IMAGE_FETCH_TIMEOUT_MS = 15_000

/** 1 枚の上限 */
export const MAX_IMAGE_BYTES = 30 * 1024 * 1024

export class ImageFetchError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/**
 * 画像を取りに行く。上限を超える・転送される・時間切れのときは ImageFetchError
 * @param maxBytes この回で読んでよい残りのバイト数
 */
export const fetchImageBytes = async (
  url: URL,
  maxBytes: number = MAX_IMAGE_BYTES,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; contentType: string }> => {
  if (url.protocol !== "https:") {
    throw new ImageFetchError("Invalid protocol", 400)
  }
  if (!isAllowedImageHost(url.hostname)) {
    throw new ImageFetchError("Host not allowed", 403)
  }
  const upstream = await fetch(url.toString(), {
    headers: { Accept: "image/*,*/*;q=0.8", "Accept-Encoding": "identity" },
    redirect: "manual",
    signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
  }).catch(() => null)
  if (!upstream || !upstream.ok) {
    throw new ImageFetchError("Failed to fetch upstream", 502)
  }
  const declared = Number(upstream.headers.get("content-length") ?? "")
  if (Number.isFinite(declared) && declared > maxBytes) {
    await upstream.body?.cancel().catch(() => {})
    throw new ImageFetchError("Image too large", 413)
  }
  const reader = upstream.body?.getReader()
  if (!reader) {
    throw new ImageFetchError("Failed to fetch upstream", 502)
  }
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => {})
        throw new ImageFetchError("Image too large", 413)
      }
      chunks.push(value)
    }
  } catch (error) {
    if (error instanceof ImageFetchError) throw error
    throw new ImageFetchError("Failed to fetch upstream", 502)
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return {
    bytes,
    contentType: upstream.headers.get("content-type") ?? "",
  }
}
