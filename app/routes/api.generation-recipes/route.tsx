import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  isGenerationRecipeId,
  parseGenerationRecipe,
} from "~/routes/($lang).generation._index/utils/generation-recipe"

/**
 * 生成の構成の URL
 * GET  /api/generation-recipes?id=xxx → 中身（ログイン不要）
 * GET  /api/generation-recipes?workId=123 → 作品に付いている構成の { id, kind }（ログイン不要）
 * POST /api/generation-recipes { recipe, sourceNanoid, workId? } → { id }（ログインが必要。workId は自分の作品だけ）
 */
const apiBase = (context: LoaderFunctionArgs["context"]) =>
  getServerEnvValue(context, "AIPICTORS_API_BASE_URL") ??
  "https://backend.aipictors.com"

export async function loader({ request, context }: LoaderFunctionArgs) {
  const workId = new URL(request.url).searchParams.get("workId")
  if (workId !== null) {
    if (!isWorkId(workId)) {
      return toJsonResponse({ error: null, data: null }, 200)
    }
    return loadWorkRecipe(context, workId)
  }
  const id = new URL(request.url).searchParams.get("id")
  if (!isGenerationRecipeId(id)) {
    return toJsonResponse({ error: "Not found", data: null }, 404)
  }
  const response = await fetch(`${apiBase(context)}/api/generation-recipes/${id}`)
  const json = await response.json()
  return toJsonResponse(json as Record<string, unknown>, response.status)
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) {
    return toJsonResponse({ error: "Not configured", data: null }, 500)
  }
  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id") ?? undefined,
  })
  if (!viewer) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  const body = (await request.json().catch(() => null)) as {
    recipe?: unknown
    sourceNanoid?: unknown
    workId?: unknown
  } | null
  const recipe = parseGenerationRecipe(body?.recipe ?? null)
  if (recipe === null) {
    return toJsonResponse({ error: "Invalid recipe", data: null }, 400)
  }
  // 作品に付けるのは、その作品の持ち主だけ
  const workId = typeof body?.workId === "string" ? body.workId : null
  if (workId !== null) {
    const ownerId = isWorkId(workId)
      ? await fetchWorkOwnerId({
          graphqlEndpoint,
          authorization,
          wpUserId: request.headers.get("wp-user-id"),
          workId,
        })
      : null
    if (ownerId === null || ownerId !== viewer.userId) {
      return toJsonResponse({ error: "Forbidden", data: null }, 403)
    }
  }
  const internalToken =
    getServerEnvValue(context, "AIPICTORS_API_INTERNAL_TOKEN") ??
    getServerEnvValue(context, "INTERNAL_API_TOKEN")
  if (!internalToken) {
    return toJsonResponse({ error: "Not configured", data: null }, 500)
  }
  const response = await fetch(`${apiBase(context)}/internal/generation-recipes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${internalToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userId: viewer.userId,
      kind: recipe.kind,
      sourceNanoid:
        typeof body?.sourceNanoid === "string" ? body.sourceNanoid : null,
      workId,
      data: JSON.stringify(recipe),
    }),
  })
  const json = await response.json()
  if (workId !== null && response.ok) {
    await getEdgeCache()
      ?.delete(toWorkRecipeCacheKey(workId))
      .catch(() => undefined)
  }
  return toJsonResponse(json as Record<string, unknown>, response.status)
}

/**
 * 作品に付いている構成は作品ページを開くたびに読まれる（1 日 約 10 万回）が、付くのは投稿のときだけなので
 * 拠点のキャッシュに置いて API・D1 に聞きに行かない。付いていない作品は、投稿直後に付く場合があるので短くする。
 * 付けたとき（下の action）はその拠点のキャッシュを消す
 */
const WORK_RECIPE_TTL_SECONDS = 60 * 30
const WORK_RECIPE_EMPTY_TTL_SECONDS = 60 * 3

const getEdgeCache = () =>
  (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default

const toWorkRecipeCacheKey = (workId: string) =>
  `https://edge-cache.aipictors.internal/generation-recipes/by-work/v1/${workId}`

const loadWorkRecipe = async (
  context: LoaderFunctionArgs["context"],
  workId: string,
) => {
  const cache = getEdgeCache()
  const key = toWorkRecipeCacheKey(workId)
  const cached = await cache?.match(key).catch(() => undefined)
  if (cached) {
    return toJsonResponse(await cached.json(), 200)
  }
  const response = await fetch(
    `${apiBase(context)}/api/generation-recipes/by-work/${workId}`,
  )
  const json = (await response.json()) as Record<string, unknown>
  if (response.ok && cache) {
    const ttl =
      json.data === null || json.data === undefined
        ? WORK_RECIPE_EMPTY_TTL_SECONDS
        : WORK_RECIPE_TTL_SECONDS
    await cache
      .put(
        key,
        new Response(JSON.stringify(json), {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${ttl}`,
          },
        }),
      )
      .catch(() => undefined)
  }
  return toJsonResponse(json, response.status)
}

const isWorkId = (value: string) => /^[0-9]{1,12}$/.test(value)

const fetchWorkOwnerId = async (props: {
  graphqlEndpoint: string
  authorization: string
  wpUserId: string | null
  workId: string
}) => {
  try {
    const response = await fetch(props.graphqlEndpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: props.authorization,
        platform: "web",
        ...(props.wpUserId ? { "wp-user-id": props.wpUserId } : {}),
      },
      body: JSON.stringify({
        query: "query GenerationRecipeWorkOwner($id: ID!) { work(id: $id) { id user { id } } }",
        variables: { id: props.workId },
      }),
    })
    if (!response.ok) return null
    const json = (await response.json()) as {
      data?: { work?: { user?: { id?: string | null } | null } | null }
    }
    return json.data?.work?.user?.id ?? null
  } catch {
    return null
  }
}
