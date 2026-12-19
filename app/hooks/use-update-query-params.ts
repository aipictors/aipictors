/**
 * いま表示中の URL のクエリ（replaceState で書き換えた分を含む）
 * useSearchParams の値は replaceState を知らないので、続けて書き換えると前の変更が消える
 */
export const getCurrentSearchParams = (fallback?: URLSearchParams) => {
  if (typeof window === "undefined") {
    return new URLSearchParams(fallback)
  }
  return new URLSearchParams(window.location.search)
}

export const useUpdateQueryParams = () => {
  const updateQueryParams = (newParams: URLSearchParams) => {
    const query = newParams.toString()
    const newUrl = query
      ? `${window.location.pathname}?${query}`
      : window.location.pathname
    // ルーターの履歴の情報（key など）を残す。null にするとブラウザバックで戻ったときに状態がずれる
    window.history.replaceState(window.history.state, "", newUrl)
  }
  return updateQueryParams
}
