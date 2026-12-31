import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  callAipictorsApi,
  requireViewer,
} from "~/lib/server/viewer-api-route.server"

export type NewYearGiftResult = {
  /** granted: いま受け取った / received: 前に受け取った / shared_ip: 対象外 / closed: 期間の外 */
  state: "granted" | "received" | "shared_ip" | "closed"
  coins: number
  /** コインの期限（UNIX 秒） */
  expiresAt: number
}

/**
 * お年玉（2027/1/1〜1/5 にログインした人に 1 人 1 回）。付与は aipictors-api（lib/new-year-gift.ts）
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer

  const result = await callAipictorsApi<NewYearGiftResult>(
    context,
    "/internal/new-year-gift/claim",
    { method: "POST", body: { userId: viewer.userId } },
  )
  if (result.error || !result.data) {
    return toJsonResponse(
      { error: result.error ?? "Failed to claim new year gift", data: null },
      502,
    )
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}
