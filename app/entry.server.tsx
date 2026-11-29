import type { AppLoadContext, EntryContext } from "@remix-run/cloudflare"
import { RemixServer } from "@remix-run/react"
import { isbot } from "isbot"
import { renderToReadableStream } from "react-dom/server"
import { type AssetFetcher, loadCatalog } from "~/i18n/catalog-loader"
import { getPathLocale } from "~/utils/locale-path"

declare global {
  interface CacheStorage {
    default: Cache
  }
}

const isHtmlDocumentRequest = (request: Request, url: URL): boolean => {
  if (request.method !== "GET") return false
  // Remix のデータリクエストはHTMLではないのでキャッシュ対象外
  if (url.searchParams.has("_data")) return false
  const accept = request.headers.get("accept") ?? ""
  return accept.includes("text/html")
}

const hasUserSpecificHeaders = (request: Request): boolean => {
  // Cookie / Authorization がある場合はユーザー依存になり得る
  const cookie = request.headers.get("cookie")
  if (cookie && cookie.trim().length > 0) return true
  if (request.headers.get("authorization")) return true
  return false
}

const normalizeTopPageCacheUrl = (url: URL): URL => {
  const normalized = new URL(url.toString())
  const currentPathLeaf =
    normalized.pathname.split("/").filter(Boolean).at(-1) ?? ""
  const isHomeRoute = currentPathLeaf === "home"
  const isFollowUserRoute = currentPathLeaf === "follow-user-works"
  const isFollowTagRoute = currentPathLeaf === "follow-tag-works"
  const isDefaultTopRoute =
    !isHomeRoute && !isFollowUserRoute && !isFollowTagRoute

  if (!isDefaultTopRoute) {
    return normalized
  }

  if (normalized.searchParams.get("page") === "0") {
    normalized.searchParams.delete("page")
  }

  if (normalized.searchParams.get("timeRange") === "ALL") {
    normalized.searchParams.delete("timeRange")
  }

  if (normalized.searchParams.get("isPagination") === "true") {
    normalized.searchParams.delete("isPagination")
  }

  if (normalized.searchParams.get("view") === "new") {
    normalized.searchParams.delete("view")
  }

  return normalized
}

const parseCacheControlMaxAgeSeconds = (
  cacheControl: string,
): number | null => {
  const lower = cacheControl.toLowerCase()
  if (
    lower.includes("no-store") ||
    lower.includes("no-cache") ||
    lower.includes("private")
  ) {
    return null
  }

  // s-maxage を優先
  const sMaxAgeMatch = lower.match(/s-maxage\s*=\s*(\d+)/)
  if (sMaxAgeMatch?.[1]) {
    const seconds = Number(sMaxAgeMatch[1])
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null
  }

  const maxAgeMatch = lower.match(/max-age\s*=\s*(\d+)/)
  if (maxAgeMatch?.[1]) {
    const seconds = Number(maxAgeMatch[1])
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null
  }

  return null
}

export default async function handleRequest(
  request: Request,
  loaderStatusCode: number,
  headers: Headers,
  remixContext: EntryContext,
  loadContext: AppLoadContext,
) {
  const url = new URL(request.url)
  const normalizedCacheUrl = normalizeTopPageCacheUrl(url)

  const cacheKey = new Request(
    normalizedCacheUrl.toString(),
    new Request(request.url, request),
  )

  const cacheControl = headers.get("Cache-Control")
  const cacheTtlSeconds = cacheControl
    ? parseCacheControlMaxAgeSeconds(cacheControl)
    : null
  // ページのキャッシュは入口（functions/[[path]].ts → app/lib/edge-page-cache.ts）で loader より前に行う。
  // ここでのキャッシュは loader の後なので API・DB の負荷を減らせず、二重になるため使わない
  const canUseEdgeHtmlCache =
    false &&
    import.meta.env.PROD &&
    loaderStatusCode === 200 &&
    cacheTtlSeconds !== null &&
    isHtmlDocumentRequest(request, url) &&
    !hasUserSpecificHeaders(request) &&
    !headers.has("Set-Cookie")

  if (canUseEdgeHtmlCache) {
    const cachedResponse = await caches.default.match(cacheKey)
    if (cachedResponse) {
      const storedAtRaw = cachedResponse.headers.get("X-Edge-Cache-Stored-At")
      const storedAt = storedAtRaw ? Number(storedAtRaw) : Number.NaN
      if (Number.isFinite(storedAt)) {
        const ageMs = Date.now() - storedAt
        if (ageMs >= 0 && ageMs < cacheTtlSeconds * 1000) {
          return cachedResponse
        }
      }
    }
  }

  let remixStatusCode = loaderStatusCode

  // 日本語・英語以外の画面は、描画の前に翻訳ファイルを読む（同じ isolate では 1 回だけ）
  await loadCatalog(getPathLocale(url.pathname), {
    origin: url.origin,
    // 静的ファイル（wrangler.toml の assets.binding）。開発中は build/client を指すので使わない
    assets: import.meta.env.DEV
      ? null
      : (loadContext.cloudflare?.env as { ASSETS?: AssetFetcher } | undefined)
          ?.ASSETS,
  })

  const body = await renderToReadableStream(
    <RemixServer context={remixContext} url={request.url} />,
    {
      onError(error: unknown) {
        console.error(error)
        remixStatusCode = 500
      },
    },
  )

  if (isbot(request.headers.get("user-agent"))) {
    await body.allReady
  }

  headers.set("Content-Type", "text/html")

  // エラー系レスポンスはキャッシュさせない（負のキャッシュ抑止）
  if (remixStatusCode >= 400) {
    headers.set("Cache-Control", "no-store")
  }

  const response = new Response(body, {
    headers: headers,
    status: remixStatusCode,
  })

  if (canUseEdgeHtmlCache) {
    const responseForCache = response.clone()
    responseForCache.headers.set("X-Edge-Cache-Stored-At", String(Date.now()))
    loadContext.cloudflare.ctx.waitUntil(
      caches.default.put(cacheKey, responseForCache),
    )
  }

  return response
}
