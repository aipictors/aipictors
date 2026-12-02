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
 * POST /api/generation-recipes { recipe, sourceNanoid } → { id }（ログインが必要）
 */
const apiBase = (context: LoaderFunctionArgs["context"]) =>
  getServerEnvValue(context, "AIPICTORS_API_BASE_URL") ??
  "https://backend.aipictors.com"

export async function loader({ request, context }: LoaderFunctionArgs) {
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
  } | null
  const recipe = parseGenerationRecipe(body?.recipe ?? null)
  if (recipe === null) {
    return toJsonResponse({ error: "Invalid recipe", data: null }, 400)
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
      data: JSON.stringify(recipe),
    }),
  })
  const json = await response.json()
  return toJsonResponse(json as Record<string, unknown>, response.status)
}
