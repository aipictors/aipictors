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

const actions = ["join", "leave", "primary"] as const

/**
 * バージョンのまとめ操作（作者のみ）。body: { action: "join" | "leave" | "primary", targetId?, versionName?, targetVersionName? }
 * join = このモデルを targetId のモデルのバージョンにまとめる / leave = まとまりから外す / primary = このバージョンを代表にする
 * 他人のモデルとのまとめ・種類違いは aipictors-api が拒否する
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

  let body: Record<string, unknown>
  try {
    const parsed = (await request.json()) as unknown
    body =
      parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {}
  } catch {
    return toUserModelsJsonResponse({ error: "Invalid JSON", data: null }, 400)
  }

  const action = actions.find((name) => name === body.action)
  if (!action) {
    return toUserModelsJsonResponse(
      { error: "action が不正です", data: null },
      400,
    )
  }

  const json: Record<string, unknown> = { userId: viewer.userId }
  if (action === "join") {
    json.targetId = typeof body.targetId === "string" ? body.targetId : ""
    if (typeof body.versionName === "string") {
      json.versionName = body.versionName
    }
    if (typeof body.targetVersionName === "string") {
      json.targetVersionName = body.targetVersionName
    }
  }

  return callUserModelsApi({
    proxy: resolved.value,
    path: `/internal/user-models/${encodeURIComponent(id)}/versions/${action}`,
    method: "POST",
    json,
    fallbackError: "バージョンのまとめ操作に失敗しました",
  })
}
