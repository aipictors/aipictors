import { json, type LoaderFunctionArgs, redirect } from "@remix-run/cloudflare"
import { Outlet } from "@remix-run/react"
import { buildLocalePath, parseLocalePath } from "~/utils/locale-path"

/**
 * 以前の「ピックアップ」（/home）。いまはトップ（/）がホームなので / へ転送する。
 * 下のページ（/home/recommended）はそのまま出す
 */
export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const { locale, isSensitive, remainder } = parseLocalePath(url.pathname)
  if (!isSensitive && /^\/home\/?$/.test(remainder)) {
    return redirect(`${buildLocalePath(locale, "/")}${url.search}`, {
      status: 301,
    })
  }
  return json(null)
}

export default function HomePage() {
  return <Outlet />
}
