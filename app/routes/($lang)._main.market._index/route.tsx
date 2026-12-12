import { type LoaderFunctionArgs, redirect } from "@remix-run/cloudflare"

/**
 * www の /market（サイドメニュー・ホームのバナーなどの入口）。
 * ログインしていればそのままマーケットでもログインした状態で開く（/market/login が引き継ぐ）
 */
export function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const to = url.searchParams.get("to") ?? "/"
  return redirect(`/market/login?to=${encodeURIComponent(to)}&optional=1`)
}
