import { createContext, useContext, useEffect, useState } from "react"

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

/** 一度 hydration で使ったサーバーの HTML の枠（ページ内の移動のあとは使わない） */
const consumedServerHtml = new Set<string>()

/**
 * サーバーの描画だけにある中身（useSsrOnlyData のデータで描いたもの）を、ブラウザで同じデータが届くまで残す枠。
 *
 * - サーバー: serverContent を描く（data-aip-ssr に name と slotKey を書く）
 * - ブラウザの hydration: ready でなければ中身を dangerouslySetInnerHTML="" にして、サーバーの HTML をそのまま残す
 *   （React は中身を突き合わせない）。データが届いて ready になったら children に差し替える
 * - ページ内で別の作品へ移ったとき（サーバーの HTML がない）は、はじめから children を描く
 *
 * 表示のあとに届くデータ（コメントなど）で下の部分が押し下げられる表示のずれ（CLS）をなくすために使う
 */
export function ServerHtmlSlot(props: {
  name: string
  /** 作品の番号など。サーバーの HTML がこの値のときだけ残す */
  slotKey: string
  /** サーバーの描画のときだけ渡す（useSsrOnlyData の値があるとき）。それ以外は null */
  serverContent: React.ReactNode | null
  /** ブラウザで children を描いてよいか（データが届いたか） */
  ready: boolean
  children: React.ReactNode
  className?: string
}) {
  const marker = `${props.name}:${props.slotKey}`
  const [hasServerHtml] = useState(
    () =>
      props.serverContent === null &&
      typeof document !== "undefined" &&
      !consumedServerHtml.has(props.name) &&
      document
        // name と slotKey は英数字・記号（-）だけ
        .querySelector(`[data-aip-ssr="${marker}"]`) !== null,
  )
  useEffect(() => {
    consumedServerHtml.add(props.name)
  }, [props.name])

  if (props.serverContent !== null) {
    return (
      <div data-aip-ssr={marker} className={props.className}>
        {props.serverContent}
      </div>
    )
  }
  if (hasServerHtml && !props.ready) {
    return (
      <div
        key="static"
        data-aip-ssr={marker}
        className={props.className}
        suppressHydrationWarning
        // biome-ignore lint/security/noDangerouslySetInnerHtml: 空の文字列で、サーバーの HTML を hydration で残すためだけに使う
        dangerouslySetInnerHTML={{ __html: "" }}
      />
    )
  }
  return (
    <div key="live" className={props.className}>
      {props.children}
    </div>
  )
}
