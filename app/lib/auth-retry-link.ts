import { ApolloLink, type FetchResult, Observable } from "@apollo/client/index"
import { getMainDefinition } from "@apollo/client/utilities"

type Operation = Parameters<ApolloLink["request"]>[0]

type ErrorKind = "UNAUTHENTICATED" | "AUTH_UNAVAILABLE"

/** 送り直す回数の上限（1 回目は除く） */
const MAX_RETRIES = 2

const toErrorKind = (result: FetchResult): ErrorKind | null => {
  for (const error of result.errors ?? []) {
    if (error.extensions?.reason === "AUTH_UNAVAILABLE") {
      return "AUTH_UNAVAILABLE"
    }
    if (error.extensions?.code === "UNAUTHENTICATED") return "UNAUTHENTICATED"
  }
  return null
}

const isMutation = (operation: Operation) => {
  const definition = getMainDefinition(operation.query)
  return (
    definition.kind === "OperationDefinition" &&
    definition.operation === "mutation"
  )
}

type Props = {
  /** ログインを確かめ直す。送り直してよければ true（ログインしていない人は false） */
  recoverSession(operation: Operation): Promise<boolean>
  wait?(ms: number): Promise<unknown>
}

/**
 * ログイン中なのに、ログインの確認が一時的に抜けて断られたら、確かめ直してもう一度送る。
 * どちらのエラーもサーバーが処理を始める前に返すので、書き込みを送り直しても二重にならない。
 * - UNAUTHENTICATED: トークンが付いていない・古い。取り直してから 1 回だけ送る
 * - AUTH_UNAVAILABLE: サーバーが混んでいて確かめられなかった。少し待って送る（読み取りは retry-query-link が取り直す）
 */
export const createAuthRetryLink = (props: Props) => {
  const wait =
    props.wait ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))

  return new ApolloLink((operation, forward) => {
    if (typeof window === "undefined") return forward(operation)

    return new Observable<FetchResult>((observer) => {
      let subscription: { unsubscribe(): void } | null = null
      let isClosed = false
      let attempt = 0
      let hasRecovered = false

      const canRetry = async (kind: ErrorKind) => {
        if (attempt >= MAX_RETRIES) return false
        if (kind === "AUTH_UNAVAILABLE") {
          if (!isMutation(operation)) return false
          await wait(800 * 2 ** attempt + Math.random() * 400)
          return true
        }
        if (hasRecovered) return false
        hasRecovered = true
        return props.recoverSession(operation).catch(() => false)
      }

      const run = () => {
        subscription = forward(operation).subscribe({
          next(result) {
            const kind = toErrorKind(result)
            if (kind === null) {
              observer.next(result)
              observer.complete()
              return
            }
            void canRetry(kind).then((isRetryable) => {
              if (isClosed) return
              if (isRetryable) {
                attempt += 1
                run()
                return
              }
              observer.next(result)
              observer.complete()
            })
          },
          error(error) {
            observer.error(error)
          },
        })
      }

      run()

      return () => {
        isClosed = true
        subscription?.unsubscribe()
      }
    })
  })
}
