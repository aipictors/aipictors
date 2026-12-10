import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { getJpyRates } from "~/lib/server/jpy-rates.server"
import {
  isLocalPricingCountry,
  toApproxCurrency,
  toApproxCurrencyCode,
} from "~/utils/approx-local-price"

/**
 * 料金の目安に使う通貨（見ている人の国の通貨）と 1 円あたりのレート
 * GET /api/approx-currency → { country, currency, rate, isLive, isLocal }
 * isLocal: 料金を円を出さずに現地通貨だけで見せる国（Adaptive Pricing の対象で、その通貨のレートがある）
 *
 * ページの HTML は国に関係なく全世界の拠点で共有してキャッシュしている（edge-page-cache）ので、
 * 国ごとの通貨は HTML に入れず、画面からこれを呼んで出す（use-approx-price-text）。
 * 応答は人ごとに違うので、配信のキャッシュには置かない（ブラウザにだけ 1 時間）。
 * 開発中（bun run dev）だけ ?country=DE で国を差し替えられる（本番では無視する）
 */
export async function loader(props: LoaderFunctionArgs) {
  const cloudflare = (
    props.context as {
      cloudflare?: {
        cf?: { country?: string }
        ctx?: { waitUntil?: (promise: Promise<unknown>) => void }
      }
    }
  ).cloudflare
  const override = import.meta.env.DEV
    ? new URL(props.request.url).searchParams.get("country")
    : null
  const country =
    override ??
    cloudflare?.cf?.country ??
    (props.request as { cf?: { country?: string } }).cf?.country ??
    props.request.headers.get("CF-IPCountry") ??
    null

  const currency = toApproxCurrencyCode(country)
  const waitUntil = cloudflare?.ctx?.waitUntil?.bind(cloudflare.ctx)
  const rates = await getJpyRates(waitUntil)
  const approx = toApproxCurrency(currency, rates)

  return new Response(
    JSON.stringify({
      country: country?.toUpperCase() ?? null,
      currency: approx.currency,
      rate: approx.rate,
      isLive: rates?.[approx.currency] !== undefined,
      isLocal: isLocalPricingCountry(country) && approx.currency === currency,
    }),
    {
      headers: {
        "content-type": "application/json",
        "cache-control": "private, max-age=3600",
      },
    },
  )
}
