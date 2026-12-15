import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { literal, object, safeParse, string, union } from "valibot"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { fetchWithTimeout } from "~/lib/server/fetch-with-timeout.server"

const bodySchema = object({
  passType: union([literal("LITE"), literal("STANDARD"), literal("PREMIUM")]),
  currentPassType: string(),
})

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }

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

  const requestText = await request.text()
  const parsedRequestBody = (() => {
    if (!requestText) {
      return null
    }
    try {
      return JSON.parse(requestText) as unknown
    } catch {
      return null
    }
  })()

  const parsedBody = safeParse(bodySchema, parsedRequestBody)
  if (!parsedBody.success) {
    return toJsonResponse({ error: "Invalid request body", data: null }, 400)
  }

  const apiBaseUrl =
    getServerEnvValue(context, "AIPICTORS_API_BASE_URL") ??
    "https://backend.aipictors.com"
  const internalToken = getServerEnvValue(
    context,
    "AIPICTORS_API_INTERNAL_TOKEN",
  )
  const cfAccessClientId = getServerEnvValue(
    context,
    "AIPICTORS_API_CF_ACCESS_CLIENT_ID",
  )
  const cfAccessClientSecret = getServerEnvValue(
    context,
    "AIPICTORS_API_CF_ACCESS_CLIENT_SECRET",
  )

  if (!internalToken) {
    return toJsonResponse(
      { error: "AIPICTORS_API_INTERNAL_TOKEN is not configured", data: null },
      500,
    )
  }

  try {
    const apiResponse = await fetchWithTimeout(
      `${apiBaseUrl}/internal/subscriptions/change-plan-preview`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${internalToken}`,
          "Content-Type": "application/json",
          ...(cfAccessClientId && cfAccessClientSecret
            ? {
                "CF-Access-Client-Id": cfAccessClientId,
                "CF-Access-Client-Secret": cfAccessClientSecret,
              }
            : {}),
        },
        body: JSON.stringify({
          userId: viewer.userId,
          passType: parsedBody.output.passType,
        }),
      },
    )

    const responseText = await apiResponse.text()
    const apiJson = (() => {
      if (!responseText) {
        return null
      }
      try {
        return JSON.parse(responseText) as {
          error: string | null
          data: {
            passType: string
            renewalAmountJpy: number
            chargedNowAmountJpy: number
            prorationDate: number
            interval?: "month" | "year"
            upgradeOffer?: {
              offer: string
              firstMonthYen: number
              regularYen: number
            } | null
            billing?: { currency: string; ratePerJpy: number | null } | null
            scheduled?: boolean
            effectiveAt?: number | null
          } | null
        }
      } catch {
        return null
      }
    })()

    if (!apiResponse.ok || apiJson?.error) {
      const fallbackError =
        responseText && !responseText.trim().startsWith("<")
          ? responseText
          : "Failed to preview plan change"
      return toJsonResponse(
        {
          error: apiJson?.error ?? fallbackError,
          data: null,
        },
        502,
      )
    }

    return toJsonResponse(
      {
        error: null,
        data: {
          passType: apiJson?.data?.passType ?? parsedBody.output.passType,
          renewalAmountJpy: apiJson?.data?.renewalAmountJpy ?? null,
          chargedNowAmountJpy: apiJson?.data?.chargedNowAmountJpy ?? 0,
          prorationDate: apiJson?.data?.prorationDate ?? null,
          interval: apiJson?.data?.interval ?? "month",
          // ライト → スタンダードの初月割引を当てるとき（請求日がその日に変わる）
          upgradeOffer: apiJson?.data?.upgradeOffer ?? null,
          // 実際に請求される通貨（円か Adaptive Pricing の現地通貨）。確認の画面でその通貨の金額を出す
          billing: apiJson?.data?.billing ?? null,
          // 下のプランへの変更は次回の更新日（effectiveAt）からの予約
          scheduled: apiJson?.data?.scheduled ?? false,
          effectiveAt: apiJson?.data?.effectiveAt ?? null,
        },
      },
      200,
    )
  } catch (error) {
    return toJsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to preview plan change",
        data: null,
      },
      502,
    )
  }
}
