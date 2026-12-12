import type { VerifiedViewer } from "~/lib/server/auth.server"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import {
  getApiBaseUrl,
  getInternalHeaders,
} from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"

/** マーケットの API（aipictors-api の /internal/market）の URL */
export const marketApiUrl = (context: unknown, path: string) =>
  `${getApiBaseUrl(context)}/internal/market${path}`

/** ページの loader から公開の情報を読む（失敗したら null） */
export const fetchMarketInternal = async <T>(
  context: unknown,
  path: string,
): Promise<T | null> => {
  try {
    const response = await fetch(marketApiUrl(context, path), {
      headers: getInternalHeaders(context),
    })
    if (!response.ok) return null
    const json = (await response.json()) as { error: string | null; data: T }
    return json.error ? null : json.data
  } catch {
    return null
  }
}

/** Authorization ヘッダーのログインを確かめる */
export const verifyMarketViewer = async (
  request: Request,
  context: unknown,
): Promise<VerifiedViewer | null> => {
  const authorization = request.headers.get("authorization")
  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!authorization?.startsWith("Bearer ") || !graphqlEndpoint) return null
  return verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id"),
  })
}
