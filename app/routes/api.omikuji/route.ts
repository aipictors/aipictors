import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import type { OmikujiDraw } from "~/components/omikuji/omikuji-fortunes"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  callAipictorsApi,
  requireViewer,
} from "~/lib/server/viewer-api-route.server"

export type OmikujiStatus = {
  enabled: boolean
  /** 今日（JST）の日付 */
  day: string
  /** 今日の結果。まだ引いていなければ null */
  today: OmikujiDraw | null
  totalDraws: number
  /** 新しい順（今日の分も入る） */
  recent: OmikujiDraw[]
  rewards: { fortune: string; coins: number }[]
  /** この回数のうちに 1 回は大吉が出る */
  guarantee: number
  coinTtlDays: number
}

export type OmikujiDrawResult = { draw: OmikujiDraw; isNew: boolean }

/**
 * 毎日のおみくじ。抽選とコインの付与は aipictors-api（lib/omikuji.ts）
 * body の intent が draw なら引く、なければ状態を返す
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer

  const body = (await request.json().catch(() => null)) as {
    intent?: string
  } | null
  const path = body?.intent === "draw" ? "draw" : "status"
  const result = await callAipictorsApi<OmikujiStatus | OmikujiDrawResult>(
    context,
    `/internal/omikuji/${path}`,
    { method: "POST", body: { userId: viewer.userId } },
  )
  if (result.error || !result.data) {
    return toJsonResponse(
      { error: result.error ?? "Failed to call omikuji", data: null },
      502,
    )
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}
