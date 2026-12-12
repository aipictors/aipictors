/**
 * POST /api/admin/copyright/:op
 *
 * 著作権の申請の運営用 API（モデレーターのみ）
 * op: list（一覧）・claim（1 件）・action（停止・復元・却下・メモなど）・run（自動確認を今すぐ回す）
 */
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import { getApiBaseUrl, getInternalHeaders } from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"

const OPS = new Set(["list", "claim", "action", "run"])

export async function loader(_props: LoaderFunctionArgs): Promise<Response> {
  return toJson({ error: "Method not allowed", data: null }, 405)
}

export async function action({ request, context, params }: ActionFunctionArgs): Promise<Response> {
  const op = params.op ?? ""
  if (!OPS.has(op)) return toJson({ error: "Not found", data: null }, 404)

  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) return toJson({ error: "Unauthorized", data: null }, 401)
  const graphqlEndpoint = getServerEnvValue(context, "VITE_GRAPHQL_ENDPOINT_REMIX")
  if (!graphqlEndpoint) return toJson({ error: "GraphQL endpoint is not configured", data: null }, 500)
  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id"),
  })
  if (!viewer) return toJson({ error: "Unauthorized", data: null }, 401)
  if (!viewer.isModerator) return toJson({ error: "Forbidden: moderator only", data: null }, 403)

  const input = (await request.json().catch(() => ({}))) as Record<string, unknown>
  const caseNo = typeof input.caseNo === "string" && /^C[RN]-\d{8}-[A-Z0-9]{6}$/.test(input.caseNo) ? input.caseNo : null
  const base = `${getApiBaseUrl(context)}/internal/copyright/admin`

  let url: string
  let init: RequestInit = { headers: getInternalHeaders(context) }
  if (op === "list") {
    const query = new URLSearchParams()
    for (const key of ["status", "kind", "limit", "offset"]) {
      const value = input[key]
      if (typeof value === "string" && value) query.set(key, value)
    }
    url = `${base}/claims?${query.toString()}`
  } else if (op === "claim") {
    if (!caseNo) return toJson({ error: "caseNo が必要です", data: null }, 400)
    url = `${base}/claims/${caseNo}`
  } else if (op === "action") {
    if (!caseNo) return toJson({ error: "caseNo が必要です", data: null }, 400)
    url = `${base}/claims/${caseNo}/action`
    init = { method: "POST", headers: getInternalHeaders(context), body: JSON.stringify({ ...input, actor: `staff:${viewer.userId}` }) }
  } else {
    url = `${base}/run`
    init = { method: "POST", headers: getInternalHeaders(context), body: "{}" }
  }
  const response = await fetch(url, init)
  const text = await response.text()
  return new Response(text, {
    status: response.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  })
}
