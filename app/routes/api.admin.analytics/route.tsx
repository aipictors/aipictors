import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import {
  getApiBaseUrl,
  getInternalHeaders,
} from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"

/**
 * 分析ページ（/admin/analytics）の日別の数字。モデレーターだけ
 * 中身は aipictors-api の /internal/analytics/daily（毎日 00:30 JST に前日分を保存している）と /internal/analytics/pnl（収支）、
 * /internal/analytics/users/monthly（利用者の月別）、/internal/analytics/leave-reasons（解約・退会の理由）、
 * /internal/analytics/events（操作の記録のファネル・ページごとの離脱・流入元ごとのサブスクまでの到達）、
 * /internal/analytics/generation-heatmap（生成のリクエスト数の曜日×時間の分布、日本・海外）
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
  const authorization = request.headers.get("authorization")
  if (!authorization?.startsWith("Bearer ")) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) {
    return toJsonResponse(
      { error: "VITE_GRAPHQL_ENDPOINT_REMIX is not configured", data: null },
      500,
    )
  }
  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
  })
  if (!viewer) {
    return toJsonResponse({ error: "Unauthorized", data: null }, 401)
  }
  if (!viewer.isModerator) {
    return toJsonResponse({ error: "Forbidden", data: null }, 403)
  }

  const days = new URL(request.url).searchParams.get("days") ?? "90"
  try {
    const headers = getInternalHeaders(context)
    const baseUrl = getApiBaseUrl(context)
    // 収支（今日のここまで・今月）は外部の請求 API を呼ぶので、失敗しても日別の数字は返す
    // 解約・退会の理由は表示する期間の分（days は前の期間との比較で 2 倍になっている）
    const leaveDays = Math.max(1, Math.ceil(Number(days) / 2) || 90)
    const eventFrom = new Date(
      Date.now() + 9 * 3600_000 - leaveDays * 86400_000,
    )
      .toISOString()
      .slice(0, 10)
    // 流入元ごとのサブスクまでの到達は、手で作り直した今日の分（速報）も含める
    const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
    const loadEvents = (kind: string, to?: string) =>
      fetch(
        `${baseUrl}/internal/analytics/events?kind=${kind}&from=${eventFrom}${to ? `&to=${to}` : ""}`,
        { headers },
      )
        .then((res) =>
          res.ok ? (res.json() as Promise<{ rows?: unknown[] }>) : null,
        )
        .then((body) => body?.rows ?? null)
        .catch(() => null)
    const [
      response,
      pnl,
      monthly,
      leaveReasons,
      funnels,
      pages,
      sources,
      generationHeatmap,
    ] = await Promise.all([
      fetch(
        `${baseUrl}/internal/analytics/daily?days=${encodeURIComponent(days)}`,
        { headers },
      ),
      fetch(`${baseUrl}/internal/analytics/pnl`, { headers })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch(`${baseUrl}/internal/analytics/users/monthly`, { headers })
        .then((res) =>
          res.ok ? (res.json() as Promise<{ months?: unknown[] }>) : null,
        )
        .catch(() => null),
      fetch(`${baseUrl}/internal/analytics/leave-reasons?days=${leaveDays}`, {
        headers,
      })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      loadEvents("funnels"),
      loadEvents("pages"),
      loadEvents("sources", today),
      // 生成のリクエスト数の曜日×時間の分布（表示する期間に関係なく直近 28 日）
      fetch(`${baseUrl}/internal/analytics/generation-heatmap?days=28`, {
        headers,
      })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
    const body = await response.json()
    if (!response.ok) {
      return toJsonResponse(
        { error: "Failed to load analytics", data: null },
        502,
      )
    }
    return toJsonResponse(
      {
        error: null,
        data: {
          ...body,
          pnl,
          months: monthly?.months ?? null,
          leaveReasons,
          events: { funnels, pages, sources },
          generationHeatmap,
        },
      },
      200,
    )
  } catch (error) {
    return toJsonResponse(
      {
        error:
          error instanceof Error ? error.message : "Failed to load analytics",
        data: null,
      },
      500,
    )
  }
}
