/**
 * POST /api/copyright/notices
 *
 * 権利侵害の申し立て（ログイン不要）。IP ごとの回数制限をかけたうえで aipictors-api に渡す
 */
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { getApiBaseUrl, getInternalHeaders } from "~/lib/server/coins-api.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"
import { getClientIp, isRateLimited } from "~/lib/server/simple-rate-limit.server"

export async function loader(_props: LoaderFunctionArgs): Promise<Response> {
  return toJson({ error: "Method not allowed", data: null }, 405)
}

export async function action({ request, context }: ActionFunctionArgs): Promise<Response> {
  if (request.method !== "POST") {
    return toJson({ error: "Method not allowed", data: null }, 405)
  }
  const ip = getClientIp(request)
  if (await isRateLimited({ name: "copyright-notice", id: ip, limit: 5, windowSeconds: 600 })) {
    return toJson({ error: "短い時間に送信が続いています。しばらくたってからもう一度お試しください", data: null }, 429)
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return toJson({ error: "入力が読み取れませんでした", data: null }, 400)
  }
  const response = await fetch(`${getApiBaseUrl(context)}/internal/copyright/notices`, {
    method: "POST",
    headers: getInternalHeaders(context),
    body: JSON.stringify({ ...body, ip }),
  })
  const text = await response.text()
  return new Response(text, {
    status: response.status >= 500 ? 502 : response.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  })
}
