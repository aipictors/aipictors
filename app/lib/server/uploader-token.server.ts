import { fetchWithTimeout } from "~/lib/server/fetch-with-timeout.server"

const UPLOADER_URL = "https://uploader.aipictors.com/"

const VERIFIED_TTL_MS = 5 * 60_000
const VERIFIED_MAX_ENTRIES = 2000
const verifiedTokens = new Map<string, number>()

/**
 * アップロード用のトークン（GraphQL の viewer.token。iOS・Android アプリが画像・動画の投稿で送る）を確かめる。
 * このトークンは uploader.aipictors.com と同じ鍵で署名されていて、ここには鍵が無いので、uploader に
 * GET / を送って確かめる（uploader は PUT / しか持たないので、トークンが正しければ 404、正しくなければ 401）。
 * 1.8.0 までのアプリは動画の投稿にもこのトークンを送るので、Firebase のトークンで確かめられないときに使う
 */
export const verifyUploaderToken = async (
  authorization: string,
  fetcher: typeof fetchWithTimeout = fetchWithTimeout,
): Promise<boolean> => {
  if (!isUploaderTokenShape(authorization)) {
    return false
  }
  const expiresAt = verifiedTokens.get(authorization)
  if (expiresAt !== undefined && expiresAt > Date.now()) {
    return true
  }
  const response = await fetcher(
    UPLOADER_URL,
    { method: "GET", headers: { authorization } },
    10_000,
  ).catch(() => null)
  if (response?.status !== 404) {
    return false
  }
  if (verifiedTokens.size >= VERIFIED_MAX_ENTRIES) {
    verifiedTokens.clear()
  }
  verifiedTokens.set(authorization, Date.now() + VERIFIED_TTL_MS)
  return true
}

/** HS256 の JWT（Firebase のトークンは RS256）だけを uploader に聞く */
export const isUploaderTokenShape = (authorization: string): boolean => {
  const match = /^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(authorization)
  if (!match) {
    return false
  }
  try {
    const base64 = match[1].replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")
    const header = JSON.parse(atob(padded)) as { alg?: unknown }
    return header.alg === "HS256"
  } catch {
    return false
  }
}
