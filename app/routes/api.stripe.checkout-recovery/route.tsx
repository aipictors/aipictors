import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import {
  callAipictorsApi,
  requireViewer,
} from "~/lib/server/viewer-api-route.server"

export type CheckoutRecoveryPassType = "LITE" | "STANDARD" | "PREMIUM"

/**
 * 決済画面を開いたのに払わずに離れた人への「お手続きの続き」（aipictors-api の lib/checkout-recovery.ts）
 * kind: subscription（自動更新）/ trial（ライトの無料お試し）/ prepaid_pass（自動更新なしのパス）
 */
export type CheckoutRecovery = {
  sessionId: string
  kind: "subscription" | "trial" | "prepaid_pass"
  passType: CheckoutRecoveryPassType
  interval: "month" | "year"
  amountYen: number
  firstMonthHalfPrice: boolean
  prepaidPass: {
    passType: CheckoutRecoveryPassType
    interval: "month" | "year"
    amountYen: number
  }
  createdAt: number
  expired: boolean
}

/**
 * 今出す「お手続きの続き」（出さないときは data: null）
 * アプリのストアで加入している人は aipictors-api では分からないので、ここで外す
 */
export async function loader({ request, context }: LoaderFunctionArgs) {
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer
  if (viewer.currentPassType !== null) {
    return toJsonResponse({ error: null, data: null }, 200)
  }
  const result = await callAipictorsApi<CheckoutRecovery | null>(
    context,
    `/stripe/checkout/recovery/${encodeURIComponent(viewer.userId)}`,
  )
  if (result.error) {
    return toJsonResponse({ error: result.error, data: null }, 502)
  }
  return toJsonResponse({ error: null, data: result.data }, 200)
}

/**
 * 出した・閉じた・押したを記録する（body: { sessionId, action: "shown" | "dismissed" | "resumed", choice?: "same" | "prepaid" }）
 */
export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) return viewer
  const input = (await request.json().catch(() => ({}))) as {
    sessionId?: unknown
    action?: unknown
    choice?: unknown
  }
  const markAction =
    input.action === "shown" ||
    input.action === "dismissed" ||
    input.action === "resumed"
      ? input.action
      : null
  if (typeof input.sessionId !== "string" || markAction === null) {
    return toJsonResponse({ error: "Invalid request body", data: null }, 400)
  }
  const result = await callAipictorsApi<boolean>(
    context,
    "/stripe/checkout/recovery",
    {
      method: "POST",
      body: {
        userId: viewer.userId,
        sessionId: input.sessionId,
        action: markAction,
        ...(markAction === "resumed"
          ? { choice: input.choice === "prepaid" ? "prepaid" : "same" }
          : {}),
      },
    },
  )
  if (result.error) {
    return toJsonResponse({ error: result.error, data: null }, 502)
  }
  return toJsonResponse({ error: null, data: true }, 200)
}
