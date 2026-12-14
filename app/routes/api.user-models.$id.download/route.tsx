import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import {
  createDownloadToken,
  verifyDownloadToken,
} from "~/lib/server/user-model-download.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import {
  callUserModelsApi,
  resolveUserModelsProxy,
  toUserModelsJsonResponse,
} from "~/lib/server/user-models.server"

const isValidId = (id: string | undefined): id is string =>
  typeof id === "string" && /^[0-9a-z]{12}$/.test(id)

const errorPage = (message: string, status: number) =>
  new Response(message, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  })

/**
 * POST（ログイン必須）: ダウンロードできるかを API で確かめ、60 秒だけ有効なダウンロードのリンクを返す
 * body: { r18?: boolean }（画面が R-18 表示のとき true）
 */
export async function action({ request, context, params }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toUserModelsJsonResponse(
      { error: "Method not allowed", data: null },
      405,
    )
  }
  if (!isValidId(params.id)) {
    return toUserModelsJsonResponse({ error: "Not found", data: null }, 404)
  }
  const resolved = await resolveUserModelsProxy({
    request,
    context,
    requireViewer: true,
  })
  if (!resolved.ok) return resolved.response
  const viewer = resolved.value.viewer
  if (!viewer) {
    return toUserModelsJsonResponse(
      { error: "ログインが必要です", data: null },
      401,
    )
  }
  const secret = getServerEnvValue(context, "AIPICTORS_API_INTERNAL_TOKEN")
  if (!secret) {
    return toUserModelsJsonResponse(
      { error: "ダウンロードを準備できませんでした", data: null },
      500,
    )
  }
  const body = (await request.json().catch(() => ({}))) as { r18?: unknown }
  const r18 = body.r18 === true

  const checked = await callUserModelsApi({
    proxy: resolved.value,
    path: `/internal/user-models/${params.id}/download?check=1&userId=${encodeURIComponent(viewer.userId)}${r18 ? "&r18=1" : ""}`,
    method: "GET",
    fallbackError: "ダウンロードを開始できませんでした",
  })
  if (!checked.ok) return checked

  const token = await createDownloadToken(secret, {
    id: params.id,
    userId: viewer.userId,
    r18,
  })
  return toUserModelsJsonResponse(
    {
      error: null,
      data: { url: `/api/user-models/${params.id}/download?token=${token}` },
    },
    200,
  )
}

/**
 * GET ?token=: リンクが有効なら API からファイルを受け取り、そのままストリームで返す（メモリに載せない）
 * 許可・閲覧条件・回数の上限はここでも API が確かめる
 */
export async function loader({ request, context, params }: LoaderFunctionArgs) {
  if (!isValidId(params.id)) return errorPage("Not found", 404)
  const token = new URL(request.url).searchParams.get("token")
  const secret = getServerEnvValue(context, "AIPICTORS_API_INTERNAL_TOKEN")
  if (!token || !secret) return errorPage("ダウンロードのリンクが正しくありません", 400)
  const claims = await verifyDownloadToken(secret, token)
  if (!claims || claims.id !== params.id) {
    return errorPage(
      "ダウンロードのリンクの期限が切れました。モデルのページからもう一度お試しください",
      410,
    )
  }
  const resolved = await resolveUserModelsProxy({
    request: new Request(request.url),
    context,
    requireViewer: false,
  })
  if (!resolved.ok) return resolved.response
  try {
    const apiResponse = await fetch(
      `${resolved.value.apiBaseUrl}/internal/user-models/${params.id}/download?userId=${encodeURIComponent(claims.userId)}${claims.r18 ? "&r18=1" : ""}`,
      { headers: resolved.value.headers },
    )
    if (!apiResponse.ok || !apiResponse.body) {
      const json = (await apiResponse.json().catch(() => null)) as {
        error?: string
      } | null
      return errorPage(
        json?.error ?? "ダウンロードできませんでした",
        apiResponse.status >= 500 ? 502 : apiResponse.status,
      )
    }
    const headers = new Headers()
    for (const name of [
      "content-type",
      "content-disposition",
      "content-length",
    ]) {
      const value = apiResponse.headers.get(name)
      if (value) headers.set(name, value)
    }
    headers.set("cache-control", "no-store")
    headers.set("x-content-type-options", "nosniff")
    return new Response(apiResponse.body, { status: 200, headers })
  } catch {
    return errorPage("ダウンロードできませんでした", 502)
  }
}
