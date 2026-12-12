import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { getInternalHeaders } from "~/lib/server/coins-api.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"
import {
  marketApiUrl,
  verifyMarketViewer,
} from "~/lib/server/market-api.server"

/** 買った商品のファイル（購入者・出品者・運営だけ。aipictors-api が確かめる） */
export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const viewer = await verifyMarketViewer(request, context)
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  const url = new URL(request.url)
  const search = new URLSearchParams({ userId: viewer.userId })
  if (viewer.isModerator) search.set("staff", "1")
  if (url.searchParams.get("inline") === "1") search.set("inline", "1")
  const headers = new Headers(getInternalHeaders(context))
  headers.delete("content-type")
  const range = request.headers.get("range")
  if (range) headers.set("range", range)
  const response = await fetch(
    marketApiUrl(
      context,
      `/files/${encodeURIComponent(params.fileId ?? "")}?${search.toString()}`,
    ),
    { headers },
  )
  const out = new Headers()
  for (const name of [
    "content-type",
    "content-length",
    "content-range",
    "content-disposition",
    "accept-ranges",
  ]) {
    const value = response.headers.get(name)
    if (value) out.set(name, value)
  }
  out.set("cache-control", "private, no-store")
  return new Response(response.body, { status: response.status, headers: out })
}
