import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { toJsonResponse } from "~/lib/server/json-response.server"
import { resolveViewerAndHeaders } from "~/lib/server/backend-api-auth.server"
import { fetchWithTimeout } from "~/lib/server/fetch-with-timeout.server"

/**
 * 下のプランへの変更の予約（次回の更新日から切り替わる）。予約がなければ null
 * POST /api/stripe/subscription-scheduled-change → { data: { passType, effectiveAt, renewalAmountJpy, interval } | null }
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
      `${resolved.apiBaseUrl}/internal/subscriptions/scheduled-change/${resolved.viewer.userId}`,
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
            passType: "LITE" | "STANDARD" | "PREMIUM"
            effectiveAt: number
            renewalAmountJpy: number
            interval: "month" | "year"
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
          : "Failed to fetch scheduled plan change"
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
            : "Failed to fetch scheduled plan change",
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
