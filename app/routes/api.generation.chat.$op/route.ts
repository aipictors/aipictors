/**
 * 対話で作る（/generation/chat）の API。ログインを確かめてから aipictors-api の /internal/generation-chat を呼ぶ
 * （AI は Gemini Flash-Lite。回数の上限・送り直しの確認・本人の会話かどうかは API 側）
 * - GET  usage            → { enabled, limit, used, remaining, planType, maxText }
 * - GET  sessions?before= → { sessions, nextBefore }
 * - GET  session?id=      → { session, messages, tasks }
 * - POST message { sessionId?, text, clientId, current, source, maxLoras, canImageToImage } → { session, userMessage, reply, usage }
 * - POST tasks { sessionId, nanoids, messageId, kind, settings } → { added }
 * - POST rename { sessionId, title } / POST delete { sessionId }
 * AI に渡すモデル・LoRA の一覧はここで作る（端末から来た一覧は使わない）。会話の送信では生成しない
 */
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { graphql } from "gql.tada"
import { loaderClient } from "~/lib/loader-client"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import {
  getApiBaseUrl,
  getInternalHeaders,
} from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  toChatCatalogLoras,
  toChatCatalogModels,
} from "~/routes/($lang).generation_.chat/utils/generation-chat-catalog"

const GenerationChatCatalogQuery = graphql(
  `query GenerationChatCatalog {
    imageModels {
      id
      name
      displayName
      type
      category
      style
    }
    imageLoraModels {
      id
      name
      description
      genre
    }
  }`,
)

type Catalog = {
  models: {
    id: string
    name: string
    displayName: string
    type: string
    category: string
    style: string
  }[]
  loras: { name: string; description: string | null; genre: string | null }[]
}

/** モデル・LoRA の一覧。isolate の中で 10 分使い回す */
let catalogCache: { at: number; value: Catalog } | null = null

const loadCatalog = async (): Promise<Catalog> => {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60 * 1000) {
    return catalogCache.value
  }
  const result = await loaderClient.query({
    query: GenerationChatCatalogQuery,
    fetchPolicy: "no-cache",
  })
  const value: Catalog = {
    models: result.data.imageModels.map((model) => ({
      id: model.id,
      name: model.name,
      displayName: model.displayName ?? model.name,
      type: String(model.type),
      category: String(model.category),
      style: String(model.style),
    })),
    loras: result.data.imageLoraModels.map((lora) => ({
      name: lora.name,
      description: lora.description ?? null,
      genre: lora.genre ?? null,
    })),
  }
  catalogCache = { at: Date.now(), value }
  return value
}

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

const str = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : ""

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  const viewer = await findViewer(request, context)
  const base = `${getApiBaseUrl(context)}/internal/generation-chat`
  const headers = getInternalHeaders(context)
  if (!viewer) {
    // 未ログインでも入口を出すかだけは答える（全体を止めた・一部の人だけのときは出さない）
    if (params.op !== "usage") return unauthorized()
    try {
      const response = await fetch(`${base}/usage/0`, { headers })
      const json = (await response.json().catch(() => null)) as {
        data?: { enabled?: boolean } | null
      } | null
      return toJsonResponse(
        { error: null, data: { enabled: json?.data?.enabled === true } },
        200,
      )
    } catch {
      return toJsonResponse({ error: null, data: { enabled: false } }, 200)
    }
  }
  const url = new URL(request.url)
  const userId = encodeURIComponent(viewer.userId)
  try {
    if (params.op === "usage") {
      return forward(await fetch(`${base}/usage/${userId}`, { headers }))
    }
    if (params.op === "sessions") {
      const before = Number(url.searchParams.get("before") ?? "0") || 0
      return forward(
        await fetch(`${base}/sessions?userId=${userId}&before=${before}&limit=20`, {
          headers,
        }),
      )
    }
    if (params.op === "session") {
      const id = url.searchParams.get("id") ?? ""
      if (!/^[\w-]{8,40}$/.test(id)) {
        return toJsonResponse({ error: "not found", code: "not_found", data: null }, 404)
      }
      return forward(
        await fetch(`${base}/sessions/${id}?userId=${userId}&limit=120`, {
          headers,
        }),
      )
    }
  } catch {
    return toJsonResponse({ error: "failed", code: "failed", data: null }, 502)
  }
  return toJsonResponse({ error: "Not found", data: null }, 404)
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
  const base = `${getApiBaseUrl(context)}/internal/generation-chat`
  const headers = getInternalHeaders(context)
  const sessionId = str(body.sessionId, 40)
  if (sessionId !== "" && !/^[\w-]{8,40}$/.test(sessionId)) {
    return toJsonResponse({ error: "not found", code: "not_found", data: null }, 404)
  }
  const post = (path: string, payload: unknown) =>
    fetch(`${base}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ userId: viewer.userId, ...(payload as object) }),
    })

  try {
    if (params.op === "message") {
      const text = str(body.text, 2000).trim()
      if (text === "") {
        return toJsonResponse({ error: "empty", code: "empty", data: null }, 400)
      }
      const current = (body.current ?? {}) as Record<string, unknown>
      const source = (body.source ?? {}) as Record<string, unknown>
      const catalog = await loadCatalog()
      const currentModelId = str(current.modelId, 40) || null
      return forward(
        await post("/messages", {
          sessionId: sessionId || undefined,
          text,
          clientId: str(body.clientId, 64),
          context: {
            models: toChatCatalogModels(catalog.models),
            loras: toChatCatalogLoras({
              loras: catalog.loras,
              models: catalog.models,
              currentModelId,
            }),
            maxLoras: Math.min(3, Math.max(0, Number(body.maxLoras) || 0)),
            canImageToImage: body.canImageToImage === true,
            canControlNet: body.canControlNet !== false,
            autoGenerate: body.autoGenerate !== false,
            current: {
              modelId: currentModelId,
              modelName: str(current.modelName, 60),
              prompt: str(current.prompt, 1200),
              loras: Array.isArray(current.loras)
                ? current.loras.map((name) => str(name, 80)).slice(0, 5)
                : [],
              aspect: str(current.aspect, 12),
            },
            source: {
              kind: str(source.kind, 12),
              prompt: str(source.prompt, 1200),
              nanoid: str(source.nanoid, 64),
            },
          },
        }),
      )
    }
    if (sessionId === "") {
      return toJsonResponse({ error: "sessionId is required", data: null }, 400)
    }
    if (params.op === "tasks") {
      return forward(
        await post(`/sessions/${sessionId}/tasks`, {
          nanoids: Array.isArray(body.nanoids)
            ? body.nanoids.map((n) => str(n, 64)).slice(0, 20)
            : [],
          messageId: Number(body.messageId) || null,
          kind: str(body.kind, 24),
          settings:
            body.settings && typeof body.settings === "object"
              ? body.settings
              : null,
        }),
      )
    }
    if (params.op === "rename") {
      return forward(
        await post(`/sessions/${sessionId}/rename`, {
          title: str(body.title, 60),
        }),
      )
    }
    if (params.op === "delete") {
      return forward(await post(`/sessions/${sessionId}/delete`, {}))
    }
  } catch {
    return toJsonResponse({ error: "failed", code: "failed", data: null }, 502)
  }
  return toJsonResponse({ error: "Not found", data: null }, 404)
}
