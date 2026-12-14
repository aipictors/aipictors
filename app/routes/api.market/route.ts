import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { getInternalHeaders } from "~/lib/server/coins-api.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"
import {
  marketApiUrl,
  verifyMarketViewer as verify,
} from "~/lib/server/market-api.server"

/**
 * マーケット（aipictors-api の /internal/market へ、ログインを確かめてから転送する）
 *
 * GET  /api/market?op=config | home&rating= | products&sort=&rating=&category=&tag=&q=&userId=&limit=&offset= | product&id= | tags | seller&userId=
 *      （ここまでログインしなくてよい）| me | mine | purchases | favorites | following&sort=&rating=&limit=&offset= | manual-payouts | files&id= | seller-works&offset= | product-works&id= | admin-products&status= | admin-manual-payouts&status=
 * POST /api/market { op: "seller" | "ai-bio" | "save" | "status" | "remove-file" | "purchase" | "favorite" | "report" | "manual-payout-request" | "admin-product-status" | "admin-manual-payout", ... }
 */

const call = async (
  context: unknown,
  path: string,
  init?: { method?: string; body?: unknown },
) => {
  const response = await fetch(marketApiUrl(context, path), {
    method: init?.method ?? "GET",
    headers: getInternalHeaders(context),
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  })
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })
}

const PRODUCT_QUERY_KEYS = [
  "sort",
  "rating",
  "category",
  "tag",
  "q",
  "minPrice",
  "maxPrice",
  "userId",
  "limit",
  "offset",
]

const enc = encodeURIComponent

export async function loader({ request, context }: LoaderFunctionArgs) {
  const url = new URL(request.url)
  const op = url.searchParams.get("op") ?? ""
  const q = (key: string) => url.searchParams.get(key) ?? ""

  if (op === "config") return call(context, "/config")
  if (op === "home") return call(context, `/home?rating=${enc(q("rating"))}`)
  if (op === "tags") return call(context, `/tags?rating=${enc(q("rating"))}`)
  if (op === "seller") {
    return call(
      context,
      `/sellers/${enc(q("userId"))}?rating=${enc(q("rating"))}`,
    )
  }
  if (op === "products") {
    const params = new URLSearchParams()
    for (const key of PRODUCT_QUERY_KEYS) {
      if (q(key)) params.set(key, q(key))
    }
    return call(context, `/products?${params.toString()}`)
  }
  if (op === "product") {
    const viewer = request.headers.get("authorization")
      ? await verify(request, context)
      : null
    const params = new URLSearchParams({ viewerUserId: viewer?.userId ?? "" })
    if (viewer?.isModerator) params.set("staff", "1")
    return call(context, `/products/${enc(q("id"))}?${params.toString()}`)
  }

  const viewer = await verify(request, context)
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  const me = enc(viewer.userId)

  if (op === "me") return call(context, `/me/${me}`)
  if (op === "mine") {
    return call(
      context,
      `/products?userId=${me}&viewerUserId=${me}&includeOwn=1&limit=60`,
    )
  }
  if (op === "purchases") return call(context, `/purchases/${me}`)
  if (op === "favorites") return call(context, `/favorites/${me}`)
  if (op === "following") {
    const params = new URLSearchParams()
    for (const key of ["sort", "rating", "limit", "offset"]) {
      if (q(key)) params.set(key, q(key))
    }
    return call(context, `/following/${me}?${params.toString()}`)
  }
  if (op === "manual-payouts") return call(context, `/manual-payouts/${me}`)
  if (op === "files") {
    const staff = viewer.isModerator ? "&staff=1" : ""
    return call(context, `/products/${enc(q("id"))}/files?userId=${me}${staff}`)
  }
  if (op === "seller-works") {
    return call(
      context,
      `/seller-works/${me}?limit=48&offset=${enc(q("offset") || "0")}`,
    )
  }
  if (op === "product-works") {
    const staff = viewer.isModerator ? "&staff=1" : ""
    return call(context, `/products/${enc(q("id"))}/works?userId=${me}${staff}`)
  }
  if (op === "admin-products" || op === "admin-manual-payouts") {
    if (!viewer.isModerator) {
      return toJson({ error: "Forbidden", data: null }, 403)
    }
    if (op === "admin-products") {
      return call(context, `/admin/products?status=${enc(q("status"))}`)
    }
    return call(context, `/admin/manual-payouts?status=${enc(q("status"))}`)
  }
  return toJson({ error: "Unknown op", data: null }, 400)
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJson({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await verify(request, context)
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  const body = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  > & { op?: string; id?: string }
  const { op, id, ...rest } = body
  const me = viewer.userId
  const productPath = `/products/${enc(String(id ?? ""))}`

  switch (op) {
    case "seller":
      return call(context, "/sellers", {
        method: "POST",
        body: { ...rest, userId: me },
      })
    case "ai-bio":
      return call(context, "/sellers/ai-bio", {
        method: "POST",
        body: { userId: me, lang: rest.lang },
      })
    case "save":
      return call(context, "/products", {
        method: "POST",
        body: { ...rest, productId: id ?? null, userId: me },
      })
    case "status":
      return call(context, `${productPath}/status`, {
        method: "POST",
        body: { action: rest.action, userId: me },
      })
    case "remove-file":
      return call(
        context,
        `${productPath}/files/${enc(String(rest.fileId ?? ""))}/remove`,
        { method: "POST", body: { userId: me } },
      )
    case "purchase":
      return call(context, `${productPath}/purchase`, {
        method: "POST",
        body: {
          userId: me,
          clientKey: rest.clientKey,
          priceCoins: rest.priceCoins,
        },
      })
    case "favorite":
      return call(context, `${productPath}/favorite`, {
        method: "POST",
        body: { userId: me, on: rest.on !== false },
      })
    case "report":
      return call(context, `${productPath}/report`, {
        method: "POST",
        body: { userId: me, reason: rest.reason },
      })
    case "manual-payout-request":
      return call(context, "/manual-payouts/request", {
        method: "POST",
        body: { ...rest, userId: me },
      })
    case "admin-product-status":
    case "admin-manual-payout":
      if (!viewer.isModerator) {
        return toJson({ error: "Forbidden", data: null }, 403)
      }
      if (op === "admin-product-status") {
        return call(
          context,
          `/admin/products/${enc(String(id ?? ""))}/status`,
          {
            method: "POST",
            // 誰が止めたかを API の操作の記録（audit_log）に残す
            body: { status: rest.status, reason: rest.reason, actorUserId: me },
          },
        )
      }
      return call(context, `/admin/manual-payouts/${enc(String(id ?? ""))}`, {
        method: "POST",
        body: { action: rest.action, note: rest.note, actorUserId: me },
      })
    default:
      return toJson({ error: "Unknown op", data: null }, 400)
  }
}
