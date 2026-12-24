import { AppCommonLayout } from "~/components/app/app-common-layout"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { SensitiveAgeGate } from "~/components/sensitive/sensitive-age-gate"
import { SensitiveBlurToggle } from "~/components/sensitive/sensitive-blur"
import type { LoaderFunctionArgs } from "@remix-run/cloudflare"
import { Outlet, useLoaderData, useLocation } from "@remix-run/react"
import { isMarketHostname } from "~/lib/market/market-host"
import { isStickyLayoutPath } from "~/utils/is-sticky-layout-path"
import {
  LOCALE_PREFIX_PATTERN,
  PREFIXED_LOCALE_PATTERN,
  toLocaleFromPathPrefix,
} from "~/lib/i18n/locales"

const ADMIN_ROUTE_PATTERN = new RegExp(
  String.raw`^\/${LOCALE_PREFIX_PATTERN}\/admin(?:\/(?:analytics|coin-histories|coins|comments|reports|releases(?:\/new)?|user-models|users|works))?(?:\/)?$|^\/admin(?:\/(?:analytics|coin-histories|coins|comments|reports|releases(?:\/new)?|user-models|users|works))?(?:\/)?$`,
)

/**
 * この中で R18 の内容を出す /r のページ（検索・タグ一覧）
 * 作品ページと週間ランキングは、それぞれのルートで年齢確認を出している
 */
const R18_PAGE_IN_MAIN_PATTERN = new RegExp(
  String.raw`^(?:\/${PREFIXED_LOCALE_PATTERN})?\/r\/(?:search(?:\/|$)|tags\/?$)`,
)

/**
 * /foo や /foo/rankings の foo が言語として受け付けられ、
 * 打ち間違えた URL でも 200 でトップなどが出てしまうので、404 にする
 */
export function loader(props: LoaderFunctionArgs) {
  const lang = props.params.lang
  if (
    lang !== undefined &&
    lang !== "r" &&
    toLocaleFromPathPrefix(lang) === null
  ) {
    throw new Response("Not Found", { status: 404 })
  }
  // market.aipictors.com のトップ（マーケット）は、Aipictors のヘッダー・サイドバーを出さない
  if (isMarketHostname(new URL(props.request.url).hostname)) {
    return { isMarketHost: true }
  }
  return null
}

export function HydrateFallback() {
  return <AppLoadingPage />
}

export default function MainLayout() {
  const location = useLocation()
  const data = useLoaderData<typeof loader>()
  const isAdminRoute = ADMIN_ROUTE_PATTERN.test(location.pathname)
  const isR18Page = R18_PAGE_IN_MAIN_PATTERN.test(location.pathname)

  if (isAdminRoute || data?.isMarketHost) {
    return <Outlet />
  }

  return (
    <>
      {isR18Page && <SensitiveAgeGate />}
      <AppCommonLayout
        isStickyEnabled={isStickyLayoutPath(location.pathname)}
        outlet={<Outlet />}
      />
      {isR18Page && <SensitiveBlurToggle />}
    </>
  )
}
