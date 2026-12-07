import { createContext, useContext } from "react"

/**
 * サーバーの描画（最初の HTML）でだけ使うデータ。ローダーのデータ（window.__remixContext）としてページに埋め込まない。
 *
 * 作品ページの下の一覧（約 120 作品）は、検索エンジンが作品同士のリンクをたどれるよう最初の HTML に入れるが、
 * そのデータをローダーで返すと HTML に同じ内容がもう一度入り、ページに埋め込むデータの 9 割近く（gzip 約 50KB）になっていた。
 * ローダーは setSsrOnlyData でここに置き、サーバーの描画は useSsrOnlyData で読む。ブラウザでは値がない（undefined）ので、
 * 使う側は hydration で HTML をそのまま残し、あとで別に取り直す（app/routes/($lang)._main.posts.$post._index/components/work-discovery-slot.tsx）。
 *
 * ローダーと entry.server.tsx は同じ AppLoadContext を受け取るので、それをキーにする（リクエストごとに別）
 */
const store = new WeakMap<object, Map<string, unknown>>()

export function setSsrOnlyData(
  loadContext: object | null | undefined,
  key: string,
  value: unknown,
) {
  if (!loadContext) return
  let values = store.get(loadContext)
  if (!values) {
    values = new Map()
    store.set(loadContext, values)
  }
  values.set(key, value)
}

export function getSsrOnlyData(
  loadContext: object | null | undefined,
): ReadonlyMap<string, unknown> | null {
  return loadContext ? (store.get(loadContext) ?? null) : null
}

export const SsrOnlyDataContext = createContext<ReadonlyMap<
  string,
  unknown
> | null>(null)

/** サーバーの描画でだけ値を返す（ブラウザではいつも undefined） */
export function useSsrOnlyData<T>(key: string): T | undefined {
  const values = useContext(SsrOnlyDataContext)
  return values?.get(key) as T | undefined
}
