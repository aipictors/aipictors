import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  callAipictorsApi,
  requireViewer,
} from "~/lib/server/viewer-api-route.server"

export type FirstStepsStatus = {
  /** 登録から 14 日以内の人だけ true（それ以外は案内を出さない） */
  eligible: boolean
  registeredAt?: number
  /** 案内を出す残りの日数 */
  daysLeft?: number
  steps?: {
    like: boolean
    follow: boolean
    generate: boolean
    post: boolean
  }
}

/**
 * 登録したばかりの人の「はじめの一歩」（いいね・フォロー・生成・投稿をしたか）。aipictors-api の lib/first-steps.ts
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer

  const result = await callAipictorsApi<FirstStepsStatus>(
    context,
    "/internal/users/first-steps",
    { method: "POST", body: { userId: viewer.userId } },
  )
  if (result.error || !result.data) {
    return toJsonResponse(
      { error: result.error ?? "Failed to fetch first steps", data: null },
      502,
    )
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}
