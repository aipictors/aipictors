import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { ImagesIcon, SparklesIcon, WandSparklesIcon } from "lucide-react"
import { useContext } from "react"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { getPathLocale } from "~/utils/locale-path"

/**
 * 日本語以外の言語で初めて来た人への入口（ログインしていない人だけ）。
 * 日本語のページには HomeGuestHero を出すので、ここの日本語の文は画面に出ない（訳の元）
 *
 * スマホは見出しと「無料で生成する」の 1 段だけにして、最初の画面に作品が入るようにする
 * （以前は説明文と大きな数字の箱で、スマホの最初の画面が英語の文字だけになっていた）。
 * 説明文・2 つ目のボタン・数字・料金の一文は PC だけ。
 * 出す・隠すは html の data-aip-auth（描画前に head のスクリプトが入れる）で切り替える。
 * ログインの確認を待ってから消すと、ログイン中の人の画面が毎回ずれるため
 */
export function HomeInternationalHero() {
  const { pathname } = useLocation()
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const fromPrice = lp.price(480)
  const locale = getPathLocale(pathname)

  if (locale === DEFAULT_LOCALE || authContext.isLoggedIn) {
    return null
  }

  // 日本語のページの入口（HomeGuestHero）と同じ文（訳を使い回す）
  const points = [
    { value: t`毎日10枚`, label: t`無料で生成` },
    { value: t`70万+`, label: t`投稿作品` },
    { value: t`20万+`, label: t`登録ユーザー` },
  ]
  const price = toApproxText(480, locale)

  return (
    <section className="hidden overflow-hidden rounded-2xl border bg-linear-to-br from-violet-500/10 via-fuchsia-500/10 to-sky-500/10 px-3 py-2.5 md:p-8 [html[data-aip-auth=out]_&]:block">
      <p className="hidden items-center gap-1.5 font-semibold text-sm text-violet-600 md:flex dark:text-violet-300">
        <SparklesIcon className="size-4" />
        {t`日本発の AI アートのコミュニティ`}
      </p>
      {/* スマホは見出しと「無料で生成する」だけを 1 段に並べる（作品を最初の画面に多く入れるため） */}
      <div className="flex items-center gap-3 md:block">
        <h2 className="min-w-0 flex-1 font-extrabold text-base leading-snug tracking-tight md:mt-2 md:text-4xl md:leading-tight">
          <span className="md:hidden">
            {t`AIイラストを、`}
            {t`見る・つくる・投稿する`}
          </span>
          <span className="hidden md:inline">
            {t`アニメ風の AI アートを無料で生成して、好きな人たちと共有しよう`}
          </span>
        </h2>
        <Button
          asChild
          size="sm"
          className="shrink-0 gap-1.5 rounded-full px-3 font-bold md:hidden"
        >
          <Link to="/generation">
            <WandSparklesIcon className="size-4" />
            {t`無料で生成する`}
          </Link>
        </Button>
      </div>
      <p className="mt-3 hidden max-w-2xl text-base text-muted-foreground leading-relaxed md:block">
        {t`モデルを選び、英語でプロンプトを書けば、数秒で画像ができます。プロンプト付きの作品を見て、気に入った設定を使い回し、自分の作品も投稿できます。コメントは自動で翻訳されます。`}
      </p>
      <div className="mt-5 hidden gap-2 md:flex">
        <Button asChild className="h-11 gap-1.5 rounded-full px-8 font-bold">
          <Link to="/generation">
            <WandSparklesIcon className="size-4" />
            {t`無料で生成する`}
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-11 gap-1.5 rounded-full bg-background/70 px-8 font-bold"
        >
          <Link to="/posts">
            <ImagesIcon className="size-4" />
            {t`AI アートを見る`}
          </Link>
        </Button>
      </div>
      <ul className="mt-5 hidden max-w-xl grid-cols-3 gap-2 md:grid">
        {points.map((point) => (
          <li
            key={point.label}
            className="rounded-xl border bg-background/70 px-2 py-2.5 text-center"
          >
            <p className="font-extrabold text-xl">{point.value}</p>
            <p className="text-muted-foreground text-xs leading-tight">
              {point.label}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3 hidden text-muted-foreground text-xs md:block">
        {lp.isLocalOnly
          ? t`クレジットカードは不要です。プランは月 ${fromPrice} から、最初の月は半額です。`
          : t`クレジットカードは不要です。プランは月 480 円（${price}）から、最初の月は半額です。`}{" "}
        <Link to="/plus" className="underline underline-offset-2">
          {t`プランを見る`}
        </Link>
      </p>
    </section>
  )
}
