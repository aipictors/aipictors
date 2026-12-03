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
 * 学習が始まる前の依頼を取り消す（コインは全額返る）
 */
export async function action({ request, context, params }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toUserModelsJsonResponse(
      { error: "Method not allowed", data: null },
      405,
    )
  }
  const id = params.id ?? ""
  if (!/^[0-9a-z]{12}$/.test(id)) {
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
  return callUserModelsApi({
    proxy: resolved.value,
    path: `/internal/lora-training/jobs/${id}/cancel`,
    method: "POST",
    json: { userId: viewer.userId },
    fallbackError: "取り消せませんでした",
  })
}
