/**
 * マーケット（market.aipictors.com）のドメインとパス。
 * 同じ Worker で動かし、マーケットのページはこのドメインだけで出す（www で開かれたらこちらへ転送する。worker-entry.ts）
 */
export const MARKET_HOSTNAME = "market.aipictors.com"
export const MARKET_ORIGIN = `https://${MARKET_HOSTNAME}`
export const WWW_ORIGIN = "https://www.aipictors.com"

/** マーケットのドメインか（開発中は ?market=1 か localhost の market. でも見られるように） */
export const isMarketHostname = (hostname: string) =>
  hostname === MARKET_HOSTNAME || hostname.startsWith("market.")

/** マーケットのページのパス（トップの / は www と同じルートを使い、ドメインで出し分ける） */
export const MARKET_PATH_PATTERN =
  /^\/(?:products\/[^/]+|sellers\/[^/]+|items|sell(?:\/[^/]+)?|dashboard|purchases|auth\/handoff)\/?$/

export const isMarketPath = (pathname: string) =>
  MARKET_PATH_PATTERN.test(pathname)

/** マーケットのドメインで出すもの（ページ以外: API・静的ファイル・Remix のデータなど） */
const MARKET_PASSTHROUGH_PATTERN =
  /^\/(?:api\/|__\/auth\/|__ctx|__manifest|assets\/|build\/|_w\/|v2\/|images\/|fonts\/|favicon|icon|apple-touch-icon|manifest\.webmanifest|robots\.txt)|\.data$/

export type MarketHostRoute =
  | { kind: "pass" }
  | { kind: "redirect"; location: string }

/**
 * ドメインとパスから、どちらのドメインで出すかを決める
 * - マーケットのドメインで www のページ（/posts など）→ www へ
 * - www でマーケットのページ（/products/1 など）→ マーケットへ
 */
export const resolveMarketHostRoute = (url: URL): MarketHostRoute => {
  const onMarket = isMarketHostname(url.hostname)
  const path = url.pathname
  if (onMarket) {
    if (
      path === "/" ||
      isMarketPath(path) ||
      MARKET_PASSTHROUGH_PATTERN.test(path)
    ) {
      return { kind: "pass" }
    }
    return { kind: "redirect", location: `${WWW_ORIGIN}${path}${url.search}` }
  }
  if (isMarketPath(path) && url.hostname.endsWith("aipictors.com")) {
    return {
      kind: "redirect",
      location: `${MARKET_ORIGIN}${path}${url.search}`,
    }
  }
  return { kind: "pass" }
}

/** マーケットのページへの絶対 URL（www の画面から張るリンク） */
export const toMarketUrl = (path = "/") => `${MARKET_ORIGIN}${path}`

/** www のページへの絶対 URL（マーケットの画面から張るリンク） */
export const toWwwUrl = (path = "/") => `${WWW_ORIGIN}${path}`
