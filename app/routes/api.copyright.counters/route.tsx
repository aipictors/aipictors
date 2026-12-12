/**
 * POST /api/copyright/counters
 *
 * 異議申し立て（ログイン必須）。userId はサーバー側で確かめた値で上書きする
 */
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/cloudflare"
import {
  callUserModelsApi,
  readJsonBodyWithUserId,
  resolveUserModelsProxy,
  toUserModelsJsonResponse,
} from "~/lib/server/user-models.server"
import { getClientIp, isRateLimited } from "~/lib/server/simple-rate-limit.server"

export async function loader(_props: LoaderFunctionArgs) {
  return toUserModelsJsonResponse({ error: "Method not allowed", data: null }, 405)
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toUserModelsJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const resolved = await resolveUserModelsProxy({ request, context, requireViewer: true })
  if (!resolved.ok) return resolved.response
  const viewer = resolved.value.viewer
  if (!viewer) {
    return toUserModelsJsonResponse({ error: "ログインが必要です", data: null }, 401)
  }
  const ip = getClientIp(request)
  if (await isRateLimited({ name: "copyright-counter", id: viewer.userId, limit: 5, windowSeconds: 600 })) {
    return toUserModelsJsonResponse({ error: "短い時間に送信が続いています。しばらくたってからもう一度お試しください", data: null }, 429)
  }
  const body = await readJsonBodyWithUserId(request, viewer.userId)
  if (!body) {
    return toUserModelsJsonResponse({ error: "入力が読み取れませんでした", data: null }, 400)
  }
  return callUserModelsApi({
    proxy: resolved.value,
    path: "/internal/copyright/counters",
    method: "POST",
    json: { ...body, ip },
    fallbackError: "送信に失敗しました",
  })
}
