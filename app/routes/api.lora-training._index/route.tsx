import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import {
  callUserModelsApi,
  readJsonBodyWithUserId,
  resolveUserModelsProxy,
  toUserModelsJsonResponse,
} from "~/lib/server/user-models.server"

/**
 * LoRA の学習: 使えるか・料金・今日の残り・次の学習時刻・自分の依頼（aipictors-api /internal/lora-training）
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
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
    path: `/internal/lora-training/info/${encodeURIComponent(viewer.userId)}`,
    method: "GET",
    fallbackError: "LoRA の学習の情報を取得できませんでした",
  })
}

/**
 * LoRA の学習の申し込み（コインはここで使い、失敗・却下・取り消しのときは返る）
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toUserModelsJsonResponse(
      { error: "Method not allowed", data: null },
      405,
    )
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
  const body = await readJsonBodyWithUserId(request, viewer.userId)
  if (!body) {
    return toUserModelsJsonResponse({ error: "Invalid body", data: null }, 400)
  }
  return callUserModelsApi({
    proxy: resolved.value,
    path: "/internal/lora-training/jobs",
    method: "POST",
    json: body,
    fallbackError: "LoRA の学習を申し込めませんでした",
  })
}
