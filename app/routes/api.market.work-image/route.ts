import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { getInternalHeaders } from "~/lib/server/coins-api.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"
import {
  marketApiUrl,
  verifyMarketViewer,
} from "~/lib/server/market-api.server"

/**
 * 商品に紐づけた Aipictors の作品の画像（購入者・出品者・運営だけ。aipictors-api が確かめて中継する）
 * GET /api/market/work-image?productId=&workId=&i=&size=thumb
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
  const viewer = await verifyMarketViewer(request, context)
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  const url = new URL(request.url)
  const search = new URLSearchParams({ userId: viewer.userId })
  for (const key of ["productId", "workId", "i", "size"]) {
    const value = url.searchParams.get(key)
    if (value) search.set(key, value)
  }
  if (viewer.isModerator) search.set("staff", "1")
  const headers = new Headers(getInternalHeaders(context))
  headers.delete("content-type")
  const response = await fetch(
    marketApiUrl(context, `/work-image?${search.toString()}`),
    { headers },
  )
  const out = new Headers()
  const type = response.headers.get("content-type")
  if (type) out.set("content-type", type)
  out.set("cache-control", "private, max-age=600")
  out.set("x-content-type-options", "nosniff")
  return new Response(response.body, { status: response.status, headers: out })
}
