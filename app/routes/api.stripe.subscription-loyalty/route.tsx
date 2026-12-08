import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { callAipictorsApi, requireViewer } from "~/lib/server/viewer-api-route.server"
import type { LoyaltyStatus } from "~/lib/loyalty-perks"

/**
 * 継続特典の状態（aipictors-api の lib/loyalty-tenure.ts）
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer
  const result = await callAipictorsApi<LoyaltyStatus>(
    context,
    `/internal/subscriptions/loyalty/${encodeURIComponent(viewer.userId)}`,
  )
  if (result.error) {
    return toJsonResponse({ error: result.error, data: null }, 502)
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}
