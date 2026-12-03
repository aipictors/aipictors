import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  callAipictorsApi,
  requireViewer,
} from "~/lib/server/viewer-api-route.server"

export type DailyPostBonusStatus = {
  /** 付与を受け付けているか（止めている間は何も出さない） */
  enabled: boolean
  /** 今日（JST）の日付 */
  day: string
  /** achieved: 今日の分を受け取った / pending: 今日投稿した（公開のまま 1 時間たつと付く）/ none: まだ投稿していない */
  state: "achieved" | "pending" | "none"
  /** 連続日数。今日の分がまだなら昨日までの日数（今日中に付けば続く） */
  streak: number
  streakDays: number
  /** 次の連続ボーナスまで、あと何日 */
  daysToStreakBonus: number
  coins: number
  streakBonusCoins: number
  coinTtlDays: number
  holdMinutes: number
  totalDays: number
}

/**
 * 毎日の投稿ボーナス（今日の達成・連続日数）。付与は aipictors-api の cron（lib/daily-post-bonus.ts）
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer

  const result = await callAipictorsApi<DailyPostBonusStatus>(
    context,
    "/internal/daily-post-bonus/status",
    { method: "POST", body: { userId: viewer.userId } },
  )
  if (result.error || !result.data) {
    return toJsonResponse(
      {
        error: result.error ?? "Failed to fetch daily post bonus status",
        data: null,
      },
      502,
    )
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}
