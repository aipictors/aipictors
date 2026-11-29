import { type LoaderFunctionArgs, redirect } from "@remix-run/cloudflare"
import { localePrefix, parseLocalePath } from "~/utils/locale-path"

/**
 * 以前の R18 のホーム（/r/home）。いまは /r がホームなので /r へ転送する
 */
export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const { locale } = parseLocalePath(url.pathname)
  const prefix = localePrefix(locale)
  return redirect(`${prefix}/r${url.search}`, { status: 301 })
}

export default function SensitiveHomePage() {
  return null
}
