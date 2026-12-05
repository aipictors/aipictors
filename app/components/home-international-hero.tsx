import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { ImagesIcon, SparklesIcon, WandSparklesIcon } from "lucide-react"
import { useContext } from "react"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { getPathLocale } from "~/utils/locale-path"
import { toApproxUsdText } from "~/utils/to-approx-usd-text"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * 日本語以外の言語で初めて来た人への入口（ログインしていない人だけ）。
 * 日本語のページには HomeGuestHero を出すので、ここの日本語の文は画面に出ない（訳の元）
 *
 * スマホでは見出し・ボタン・数字をそれぞれ 1〜2 行に収め、最初の画面に作品が入るようにする
 * （以前は説明文と大きな数字の箱で、スマホの最初の画面が英語の文字だけになっていた）。
 * 説明文と料金の一文は PC だけ。
 * 出す・隠すは html の data-aip-auth（描画前に head のスクリプトが入れる）で切り替える。
 * ログインの確認を待ってから消すと、ログイン中の人の画面が毎回ずれるため
 */
export function HomeInternationalHero() {
  const { pathname } = useLocation()
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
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
  const price = toApproxUsdText(480, locale)

  return (
    <section className="hidden overflow-hidden rounded-2xl border bg-linear-to-br from-violet-500/10 via-fuchsia-500/10 to-sky-500/10 px-4 py-4 md:p-8 [html[data-aip-auth=out]_&]:block">
      <p className="flex items-center gap-1.5 font-semibold text-violet-600 text-xs md:text-sm dark:text-violet-300">
        <SparklesIcon className="size-3.5 md:size-4" />
        {t`日本発の AI アートのコミュニティ`}
      </p>
      <h2 className="mt-1 font-extrabold text-xl leading-snug tracking-tight md:mt-2 md:text-4xl md:leading-tight">
        <span className="md:hidden">
          {t`AIイラストを、`}
          {t`見る・つくる・投稿する`}
        </span>
        <span className="hidden md:inline">
          {t`アニメ風の AI アートを無料で生成して、好きな人たちと共有しよう`}
        </span>
      </h2>
      <p className="mt-3 hidden max-w-2xl text-muted-foreground text-base leading-relaxed md:block">
        {t`モデルを選び、英語でプロンプトを書けば、数秒で画像ができます。プロンプト付きの作品を見て、気に入った設定を使い回し、自分の作品も投稿できます。コメントは自動で翻訳されます。`}
      </p>
      <div className="mt-3 flex gap-2 md:mt-5">
        <Button
          asChild
          className="flex-1 gap-1.5 rounded-full px-2 font-bold md:h-11 md:flex-none md:px-8"
        >
          <Link to="/generation">
            <WandSparklesIcon className="size-4" />
            {t`無料で生成する`}
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="flex-1 gap-1.5 rounded-full bg-background/70 px-2 font-bold md:h-11 md:flex-none md:px-8"
        >
          <Link to="/posts">
            <ImagesIcon className="size-4" />
            {t`AI アートを見る`}
          </Link>
        </Button>
      </div>
      {/* スマホでは 1 行に並べる。PC は箱で */}
      <ul className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1 md:mt-5 md:grid md:max-w-xl md:grid-cols-3 md:gap-2">
        {points.map((point) => (
          <li
            key={point.label}
            className="flex items-baseline gap-1 md:block md:rounded-xl md:border md:bg-background/70 md:px-2 md:py-2.5 md:text-center"
          >
            <p className="font-extrabold text-xs md:text-xl">{point.value}</p>
            <p className="text-[11px] text-muted-foreground leading-tight md:text-xs">
              {point.label}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3 hidden text-muted-foreground text-xs md:block">
        {t`クレジットカードは不要です。プランは月 480 円（${price}）から、最初の月は半額です。`}{" "}
        <Link to="/plus" className="underline underline-offset-2">
          {t`プランを見る`}
        </Link>
      </p>
    </section>
  )
}
