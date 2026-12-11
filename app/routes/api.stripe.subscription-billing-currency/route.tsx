import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { resolveViewerAndHeaders } from "~/lib/server/backend-api-auth.server"
import { fetchWithTimeout } from "~/lib/server/fetch-with-timeout.server"

/**
 * 契約中の自動更新が請求される通貨（jpy か Adaptive Pricing の現地通貨）と、直近の支払いからの 1 円あたりの目安のレート
 * POST /api/stripe/subscription-billing-currency → { data: { currency, ratePerJpy } | null }
 */

async function handleRequest(
  request: Request,
  context: LoaderFunctionArgs["context"] | ActionFunctionArgs["context"],
) {
  const resolved = await resolveViewerAndHeaders(request, context)
  if ("error" in resolved) {
    return resolved.error
  }

  try {
    const apiResponse = await fetchWithTimeout(
      `${resolved.apiBaseUrl}/internal/subscriptions/billing-currency/${resolved.viewer.userId}`,
      {
        method: "GET",
        headers: resolved.headers,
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
            currency: string
            ratePerJpy: number | null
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
          : "Failed to fetch billing currency"
      return toJsonResponse(
        { error: apiJson?.error ?? fallbackError, data: null },
        502,
      )
    }

    return toJsonResponse(
      {
        error: null,
        data: apiJson?.data ?? null,
      },
      200,
    )
  } catch (error) {
    return toJsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch billing currency",
        data: null,
      },
      502,
    )
  }
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  if (request.method !== "GET") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  return handleRequest(request, context)
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return toJsonResponse({ error: "Method not allowed", data: null }, 405)
  }
  return handleRequest(request, context)
}
