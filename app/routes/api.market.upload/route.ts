import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { getInternalHeaders } from "~/lib/server/coins-api.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"
import {
  marketApiUrl,
  verifyMarketViewer,
} from "~/lib/server/market-api.server"

/**
 * マーケットの商品のファイルを送る（PUT、body がファイルそのもの）。
 * 本人を確かめてから aipictors-api へそのまま流す（ここでは読み込まない）
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "PUT") {
    return toJson({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await verifyMarketViewer(request, context)
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  const url = new URL(request.url)
  const productId = url.searchParams.get("productId") ?? ""
  const name = url.searchParams.get("name") ?? "file"
  const length = request.headers.get("content-length")
  if (!length) return toJson({ error: "FILE_TOO_LARGE", data: null }, 411)
  const headers = new Headers(getInternalHeaders(context))
  headers.set("content-type", request.headers.get("content-type") ?? "")
  headers.set("content-length", length)
  const response = await fetch(
    marketApiUrl(
      context,
      `/products/${encodeURIComponent(productId)}/files?userId=${encodeURIComponent(viewer.userId)}&name=${encodeURIComponent(name)}&size=${encodeURIComponent(length)}`,
    ),
    { method: "PUT", headers, body: request.body },
  )
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })
}
