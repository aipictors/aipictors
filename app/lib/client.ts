// ---------------------------------------------
// 開発時に Apollo の詳細エラーを出す
// ---------------------------------------------
if (import.meta.env.DEV) {
  import("@apollo/client/dev").then(
    ({ loadDevMessages, loadErrorMessages }) => {
      loadDevMessages()
      loadErrorMessages()
    },
  )
}

import {
  ApolloClient,
  ApolloLink,
  createHttpLink,
  InMemoryCache,
  type NormalizedCacheObject,
  split,
} from "@apollo/client/index"
import { BatchHttpLink } from "@apollo/client/link/batch-http"
import { type ContextSetter, setContext } from "@apollo/client/link/context"
import { onError } from "@apollo/client/link/error"
import { getMainDefinition } from "@apollo/client/utilities"
import { getApps } from "firebase/app"
import { getAuth, getIdToken } from "firebase/auth"
import { config } from "~/config"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  ORIGINAL_MESSAGE_KEY,
  serverErrorFallbackMessage,
  translateServerErrorMessage,
} from "~/lib/server-error-messages"
import { getPathLocale } from "~/utils/locale-path"
import { contentLocalesTransform } from "~/lib/content-locales"
import {
  DEVICE_SIGNAL_HEADER,
  getDeviceSignal,
  shouldAttachDeviceSignal,
} from "~/lib/device-signal"
import { retryQueryLink } from "~/lib/retry-query-link"
import { typePolicies } from "~/lib/type-policies"
import {
  evictViewerFilteredLists,
  isViewerFilterMutation,
} from "~/lib/viewer-filter-cache"
import { waitForAuthRestore } from "~/utils/auth-session-backup"

const singleHttpLink = createHttpLink({
  // 計測用: 問い合わせ名を URL に付ける（API の Workers Logs で問い合わせごとの CPU を集計する。
  // ヘッダーにすると CORS の許可が要るので URL にする）
  uri: (operation) =>
    operation.operationName
      ? `${config.graphql.endpoint}?op=${encodeURIComponent(operation.operationName)}`
      : config.graphql.endpoint,
})

/**
 * ログイン中の読み取りは、同時に出たものを 1 回の通信にまとめる
 * （ページを開くと 20 件ほど並ぶ。まとめるとサーバー側で同じ行の問い合わせも 1 回で済む）
 */
const batchHttpLink = new BatchHttpLink({
  uri: config.graphql.endpoint,
  batchInterval: 20,
  batchMax: 10,
})

const isBatchable = (operation: Parameters<typeof getMainDefinition>[0]) => {
  const definition = getMainDefinition(operation)
  return (
    definition.kind === "OperationDefinition" &&
    definition.operation === "query"
  )
}

/**
 * 未ログインでもまとめる問い合わせ。一覧のカードごとに 1 件ずつ出るもの
 * （/models は作者を 1 ページで 19 回＋その事前確認を別々に送っていた）
 */
const ALWAYS_BATCHED_OPERATIONS = new Set(["UserModelAuthor"])

// 未ログインの問い合わせは 1 件ずつの結果をサーバーでキャッシュしているのでまとめない
const httpLink = split(
  (operation) =>
    (Boolean(operation.getContext().headers?.authorization) ||
      ALWAYS_BATCHED_OPERATIONS.has(operation.operationName)) &&
    isBatchable(operation.query),
  batchHttpLink,
  singleHttpLink,
)

const contextSetter: ContextSetter = async (operation, context) => {
  if (getApps().length === 0) {
    return {
      headers: { ...context.headers, platform: "web" },
    }
  }

  // ログインの控えを書き戻している途中なら、戻るのを待ってからトークンを付ける
  if (getAuth().currentUser === null) await waitForAuthRestore()

  const currentUser = getAuth().currentUser
  if (!currentUser) {
    return {
      headers: { ...context.headers, platform: "web" },
    }
  }

  const [token, deviceSignal] = await Promise.all([
    getIdToken(currentUser),
    shouldAttachDeviceSignal(operation.operationName)
      ? getDeviceSignal()
      : null,
  ])

  return {
    headers: {
      ...context.headers,
      authorization: `Bearer ${token}`,
      platform: "web",
      ...(deviceSignal !== null
        ? { [DEVICE_SIGNAL_HEADER]: deviceSignal }
        : {}),
    },
  }
}

const authLink = setContext(contextSetter)

const errorLink = onError(({ graphQLErrors, networkError, operation }) => {
  if (!import.meta.env.DEV) return

  if (graphQLErrors && graphQLErrors.length > 0) {
    console.error("[Apollo][GraphQL error]", {
      operation: operation.operationName,
      variables: operation.variables,
      errors: graphQLErrors,
    })
  }

  if (networkError) {
    const anyError = networkError as unknown as {
      name?: string
      message?: string
      statusCode?: number
      response?: unknown
      bodyText?: string
    }

    console.error("[Apollo][Network error]", {
      operation: operation.operationName,
      variables: operation.variables,
      name: anyError.name,
      message: anyError.message,
      statusCode: anyError.statusCode,
      bodyText: anyError.bodyText,
    })
  }
})

/**
 * サーバーが日本語で返すエラー文を、画面の言語にする（toast などに error.message がそのまま出る）。
 * 元の文は extensions.originalMessage に残す（コインの不足などを文で見分けるコードが使う）
 */
const serverErrorTranslationLink = new ApolloLink((operation, forward) =>
  forward(operation).map((result) => {
    if (!result.errors || result.errors.length === 0) return result
    if (typeof window === "undefined") return result
    const locale = getPathLocale(window.location.pathname)
    if (locale === DEFAULT_LOCALE) return result
    const i18n = getLinguiI18n(locale)
    return {
      ...result,
      errors: result.errors.map((error) => {
        const message = translateServerErrorMessage(
          i18n,
          error.message,
          serverErrorFallbackMessage,
        )
        if (message === error.message) return error
        return {
          ...error,
          message,
          extensions: {
            ...error.extensions,
            [ORIGINAL_MESSAGE_KEY]: error.message,
          },
        }
      }),
    }
  }),
)

const cache = new InMemoryCache({ typePolicies })

/**
 * ミュート・ブロック・表示設定の変更後に作品一覧のキャッシュを破棄する
 */
const viewerFilterLink = new ApolloLink((operation, forward) => {
  if (!isViewerFilterMutation(operation.query)) {
    return forward(operation)
  }

  return forward(operation).map((result) => {
    if (!result.errors || result.errors.length === 0) {
      evictViewerFilteredLists(cache)
    }
    return result
  })
})

export const apolloClient: ApolloClient<NormalizedCacheObject> =
  new ApolloClient({
    ssrMode: false,
    link: errorLink
      .concat(serverErrorTranslationLink)
      .concat(viewerFilterLink)
      .concat(retryQueryLink)
      .concat(authLink)
      .concat(httpLink),
    cache,
    documentTransform: contentLocalesTransform,
  })
