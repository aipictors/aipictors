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
    const response = await fetch(
      `${apiBase(context)}/api/generation-recipes/by-work/${workId}`,
    )
    const json = await response.json()
    return toJsonResponse(json as Record<string, unknown>, response.status)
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
  return toJsonResponse(json as Record<string, unknown>, response.status)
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
