import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import {
  callUserModelsApi,
  resolveUserModelsProxy,
  toUserModelsJsonResponse,
} from "~/lib/server/user-models.server"

export async function loader(_props: LoaderFunctionArgs) {
  return toUserModelsJsonResponse(
    { error: "Method not allowed", data: null },
    405,
  )
}

/**
 * みんなのモデルをお気に入りに入れる / 外す（ログイン必須）
 * POST /api/user-models/:id/favorite  { favorite: boolean }
 */
export async function action({ request, context, params }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toUserModelsJsonResponse(
      { error: "Method not allowed", data: null },
      405,
    )
  }

  const id = params.id ?? ""
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    return toUserModelsJsonResponse({ error: "Not found", data: null }, 404)
  }

  const resolved = await resolveUserModelsProxy({
    request,
    context,
    requireViewer: true,
  })
  if (!resolved.ok) {
    return resolved.response
  }

  const viewer = resolved.value.viewer
  if (!viewer) {
    return toUserModelsJsonResponse(
      { error: "ログインが必要です", data: null },
      401,
    )
  }

  const body = await (async () => {
    try {
      return (await request.json()) as Record<string, unknown> | null
    } catch {
      return null
    }
  })()

  if (typeof body?.favorite !== "boolean") {
    return toUserModelsJsonResponse(
      { error: "favorite は true か false で指定してください", data: null },
      400,
    )
  }

  return callUserModelsApi({
    proxy: resolved.value,
    path: `/internal/user-models/${id}/favorite`,
    method: "POST",
    json: { userId: viewer.userId, favorite: body.favorite },
    fallbackError: "お気に入りの更新に失敗しました",
  })
}
