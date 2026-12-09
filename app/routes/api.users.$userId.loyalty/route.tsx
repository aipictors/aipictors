import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import type { LoyaltyPlan, LoyaltyStatus } from "~/lib/loyalty-perks"
import { callAipictorsApi } from "~/lib/server/viewer-api-route.server"

export type PublicLoyaltyMonths = Record<LoyaltyPlan, number>

/**
 * プロフィールのサブスクのアイコンに添える「+◯」（プランごとの継続の月数）。
 * 誰でも見られるので、月数だけを返す（日数・開始日・特典の中身は返さない）
 */
export async function loader({ params, context }: LoaderFunctionArgs) {
  const userId = params.userId ?? ""
  if (!/^\d{1,12}$/.test(userId)) {
    return toResponse({ error: "Invalid user", data: null }, 400, false)
  }
  const result = await callAipictorsApi<LoyaltyStatus>(
    context,
    `/internal/subscriptions/loyalty/${userId}`,
  ).catch(() => ({ status: 502, error: "Unavailable", data: null }))
  if (result.error || result.data === null) {
    return toResponse({ error: result.error ?? "Not found", data: null }, 502, false)
  }
  const ladders = result.data.ladders
  const data: PublicLoyaltyMonths = {
    LITE: ladders?.LITE.months ?? result.data.months ?? 0,
    STANDARD: ladders?.STANDARD.months ?? 0,
    PREMIUM: ladders?.PREMIUM.months ?? 0,
  }
  return toResponse({ error: null, data }, 200, true)
}

const toResponse = (body: unknown, status: number, cache: boolean) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      // 月数は 1 日 1 回しか変わらないので、ブラウザと CDN で 1 時間覚えておく
      "cache-control": cache ? "public, max-age=3600" : "no-store",
    },
  })
