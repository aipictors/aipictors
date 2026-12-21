/**
 * 動画生成の登場人物のプリセットの API。ログインを確かめてから aipictors-api の /internal/video-characters を呼ぶ
 * （画像のコピー・判定・説明・本人の登録かどうかの確認は API 側）
 * - GET  list                          → 登録した人物の一覧
 * - GET  nsfw-ids                      → 本人の成人向けの動画の nanoid（履歴のぼかし用）
 * - POST create { name, imageUrl }     → 登録（画像は R2 にコピーされる）
 * - POST update { id, name?, description? } / POST delete { id }
 * - POST generate { mode, quality, durationSec, aspect, prompt, startImageUrl?, engine?, nsfw?, characterIds }
 *     → 人物つきで動画を依頼する（普通の動画生成の依頼と同じ。GraphQL の入力に項目を足さずに済ませるため、ここから直接 API を呼ぶ）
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

const ID_OK = /^[\w-]{6,40}$/

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const viewer = await findViewer(request, context)
  if (!viewer) return unauthorized()
  try {
    // 本人の成人向けの動画の nanoid（動画生成の履歴でサムネイルをぼかす用）
    if (params.op === "nsfw-ids") {
      return forward(
        await fetch(
          `${getApiBaseUrl(context)}/internal/video-generation/nsfw-ids?userId=${encodeURIComponent(viewer.userId)}`,
          { headers: getInternalHeaders(context) },
        ),
      )
    }
    if (params.op !== "list") return notFound()
    return forward(
      await fetch(
        `${getApiBaseUrl(context)}/internal/video-characters?userId=${encodeURIComponent(viewer.userId)}`,
        { headers: getInternalHeaders(context) },
      ),
    )
  } catch {
    return toJsonResponse({ error: "failed", code: "FAILED", data: null }, 502)
  }
}

/** 動画の依頼として API に渡す項目（端末から来た userId・国は使わない） */
const GENERATE_FIELDS = [
  "mode",
  "quality",
  "durationSec",
  "aspect",
  "prompt",
  "startImageUrl",
  "useFreeSlot",
  "engine",
  "nsfw",
  "characterIds",
] as const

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
  const headers = {
    ...getInternalHeaders(context),
    "content-type": "application/json",
  }
  const apiBase = getApiBaseUrl(context)
  const id = typeof body.id === "string" ? body.id : ""
  try {
    if (params.op === "create") {
      return forward(
        await fetch(`${apiBase}/internal/video-characters`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            name: body.name,
            imageUrl: body.imageUrl,
            description: body.description,
            userId: viewer.userId,
          }),
        }),
      )
    }
    if (params.op === "update" || params.op === "delete") {
      if (!ID_OK.test(id)) return notFound()
      return forward(
        await fetch(
          `${apiBase}/internal/video-characters/${id}${params.op === "delete" ? "/delete" : ""}`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              name: body.name,
              description: body.description,
              userId: viewer.userId,
            }),
          },
        ),
      )
    }
    if (params.op === "generate") {
      const input: Record<string, unknown> = {}
      for (const key of GENERATE_FIELDS) {
        if (body[key] !== undefined) input[key] = body[key]
      }
      return forward(
        await fetch(`${apiBase}/internal/video-generation/tasks`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...input,
            userId: viewer.userId,
            country: countryOf(request, context),
          }),
        }),
      )
    }
  } catch {
    return toJsonResponse({ error: "failed", code: "FAILED", data: null }, 502)
  }
  return notFound()
}
