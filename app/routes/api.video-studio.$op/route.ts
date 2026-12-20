/**
 * 長い動画（動画生成の「ストーリー」）の API。ログインを確かめてから aipictors-api の /internal/video-studio を呼ぶ
 * （脚本 AI・コイン・本人の作品かどうかの確認は API 側）
 * - GET  usage                → { enabled, sceneSecs, totalSecs, coinsPerSec, llmPerDay, llmUsedToday }
 * - GET  projects?before=     → 作品の一覧
 * - GET  project?id=          → 作品（シーン・動画の状態）
 * - POST create { theme, characters, totalSec, sceneSec, aspect, quality, genre, transition }
 * - POST update { id, title?, settings?, characters?, scenes? }
 * - POST rewrite { id, sceneId, instruction } / POST image { id, sceneId, imageUrl, imageNanoid }
 * - POST render { id, sceneIds? } / POST concat { id, transition? } / POST delete { id }
 */
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import {
  getApiBaseUrl,
  getInternalHeaders,
} from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"

const ID_PATTERN = /^[\w-]{6,40}$/

const findViewer = async (
  request: Request,
  context: ActionFunctionArgs["context"],
) => {
  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) return null
  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) return null
  return verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id"),
  })
}

const forward = async (response: Response) =>
  new Response(await response.text(), {
    status: response.status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })

const unauthorized = () =>
  toJsonResponse({ error: "Unauthorized", code: "login", data: null }, 401)
/** Cloudflare の国（ヘッダーが無いときは request.cf）。Studio（MiniMax H3）はライセンスで使えない国がある */
// Remix の request には cf が付かず、cf-ipcountry も来ないことがある（本番で空だった）ので、まず context.cloudflare.cf を見る
const countryOf = (request: Request, context: unknown) =>
  (context as { cloudflare?: { cf?: { country?: string } } }).cloudflare?.cf
    ?.country ??
  request.headers.get("cf-ipcountry") ??
  (request as Request & { cf?: { country?: string } }).cf?.country ??
  ""

const notFound = () =>
  toJsonResponse({ error: "Not found", code: "NOT_FOUND", data: null }, 404)

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const base = `${getApiBaseUrl(context)}/internal/video-studio`
  const headers = getInternalHeaders(context)
  const viewer = await findViewer(request, context)
  // Studio（MiniMax H3）はライセンスで使えない国があるので、Cloudflare が付ける国を渡す
  const country = countryOf(request, context)
  try {
    if (params.op === "usage") {
      // 未ログインでも入口を出すかだけは答える
      const query = viewer
        ? `?userId=${encodeURIComponent(viewer.userId)}&country=${encodeURIComponent(country)}`
        : ""
      return forward(await fetch(`${base}/usage${query}`, { headers }))
    }
    if (!viewer) return unauthorized()
    const url = new URL(request.url)
    const userId = encodeURIComponent(viewer.userId)
    if (params.op === "projects") {
      const before = Number(url.searchParams.get("before") ?? "0") || 0
      return forward(
        await fetch(
          `${base}/projects?userId=${userId}&limit=30${before > 0 ? `&beforeId=${before}` : ""}`,
          { headers },
        ),
      )
    }
    if (params.op === "project") {
      const id = url.searchParams.get("id") ?? ""
      if (!ID_PATTERN.test(id)) return notFound()
      return forward(
        await fetch(`${base}/projects/${id}?userId=${userId}`, { headers }),
      )
    }
  } catch {
    return toJsonResponse({ error: "failed", code: "FAILED", data: null }, 502)
  }
  return notFound()
}

export async function action({
  request,
  context,
  params,
}: ActionFunctionArgs): Promise<Response> {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await findViewer(request, context)
  if (!viewer) return unauthorized()
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null
  if (body === null) {
    return toJsonResponse({ error: "invalid body", data: null }, 400)
  }
  const base = `${getApiBaseUrl(context)}/internal/video-studio`
  const headers = {
    ...getInternalHeaders(context),
    "content-type": "application/json",
  }
  const post = (path: string, payload: Record<string, unknown>) =>
    fetch(`${base}${path}`, {
      method: "POST",
      headers,
      // userId・国は端末から来た値を使わず、確かめた本人・Cloudflare の判定のもの
      body: JSON.stringify({
        ...payload,
        userId: viewer.userId,
        country: countryOf(request, context),
      }),
    })
  const id = typeof body.id === "string" ? body.id : ""
  const sceneId = typeof body.sceneId === "string" ? body.sceneId : ""
  try {
    if (params.op === "create") {
      const { id: _id, userId: _userId, ...rest } = body
      return forward(await post("/projects", rest))
    }
    if (params.op === "music") {
      const { id: _id, userId: _userId, ...rest } = body
      return forward(await post("/music", rest))
    }
    if (!ID_PATTERN.test(id)) return notFound()
    const { id: _id, userId: _userId, sceneId: _sceneId, ...rest } = body
    switch (params.op) {
      case "update":
        return forward(await post(`/projects/${id}`, rest))
      case "render":
        return forward(await post(`/projects/${id}/render`, rest))
      case "concat":
        return forward(await post(`/projects/${id}/concat`, rest))
      case "delete":
        return forward(await post(`/projects/${id}/delete`, {}))
      case "rewrite":
      case "image":
        if (!ID_PATTERN.test(sceneId)) return notFound()
        return forward(
          await post(`/projects/${id}/scenes/${sceneId}/${params.op}`, rest),
        )
    }
  } catch {
    return toJsonResponse({ error: "failed", code: "FAILED", data: null }, 502)
  }
  return notFound()
}
