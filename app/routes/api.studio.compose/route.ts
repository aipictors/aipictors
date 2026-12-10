/**
 * 3Dスタジオの「AIで構図」
 * - POST { text, locale, aspect } → { data: { blueprint, usage } }（文章から構図の設計図を作る）
 * - GET → { data: { limit, used, remaining, costCoins } }（今日の回数と 1 回のコイン）
 *
 * ログインした人だけ。aipictors-api の /internal/studio/compose を呼ぶ（Gemini Flash-Lite）。
 * 1 回のコイン・プランごとの 1 日の上限・残高の確認・失敗したときの返却は API 側（studioComposeSettings）。
 * 402 code "coins"（コイン不足）・429 code "limit"（今日の上限）はそのまま返す。
 * 素材・ポーズの一覧はここで studio-catalog から作って送る（API 側に同じ一覧を持たないのでずれない）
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
import {
  createStudioComposeCatalog,
  studioComposeMaxText,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"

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

export async function loader({ request, context }: LoaderFunctionArgs) {
  const viewer = await findViewer(request, context)
  if (!viewer) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  try {
    const response = await fetch(
      `${getApiBaseUrl(context)}/internal/studio/compose/usage/${encodeURIComponent(viewer.userId)}`,
      { headers: getInternalHeaders(context) },
    )
    return forward(response)
  } catch {
    return toJsonResponse({ error: "usage failed", data: null }, 502)
  }
}

export async function action({
  request,
  context,
}: ActionFunctionArgs): Promise<Response> {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await findViewer(request, context)
  if (!viewer) {
    return toJsonResponse(
      { error: "Unauthorized", code: "login", data: null },
      401,
    )
  }
  const body = (await request.json().catch(() => null)) as {
    text?: unknown
    locale?: unknown
    aspect?: unknown
  } | null
  const text = typeof body?.text === "string" ? body.text.trim() : ""
  if (text === "") {
    return toJsonResponse({ error: "empty", code: "empty", data: null }, 400)
  }
  if (text.length > studioComposeMaxText) {
    return toJsonResponse(
      { error: "too long", code: "too_long", data: null },
      400,
    )
  }
  const aspect = Number(body?.aspect)
  try {
    const response = await fetch(
      `${getApiBaseUrl(context)}/internal/studio/compose`,
      {
        method: "POST",
        headers: getInternalHeaders(context),
        body: JSON.stringify({
          userId: viewer.userId,
          text,
          locale: typeof body?.locale === "string" ? body.locale : "ja",
          aspect: Number.isFinite(aspect) ? aspect : 1,
          catalog: createStudioComposeCatalog(),
        }),
      },
    )
    return forward(response)
  } catch {
    return toJsonResponse(
      { error: "compose failed", code: "failed", data: null },
      502,
    )
  }
}
