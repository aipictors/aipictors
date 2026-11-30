import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { SparklesIcon } from "lucide-react"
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
 */
export function HomeInternationalHero() {
  const { pathname } = useLocation()
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
  const locale = getPathLocale(pathname)

  if (locale === DEFAULT_LOCALE || authContext.isLoggedIn) {
    return null
  }

  const points = [
    { value: "10", label: t`毎日の無料の生成枚数` },
    { value: "700K+", label: t`プロンプト付きの AI 作品` },
    { value: "200K+", label: t`登録メンバー` },
  ]
  const price = toApproxUsdText(480, locale)

  return (
    <section className="overflow-hidden rounded-2xl border bg-linear-to-br from-violet-500/10 via-fuchsia-500/10 to-sky-500/10 p-5 md:p-8">
      <p className="flex items-center gap-1.5 font-semibold text-sm text-violet-600 dark:text-violet-300">
        <SparklesIcon className="size-4" />
        {t`日本発の AI アートのコミュニティ`}
      </p>
      <h2 className="mt-2 font-extrabold text-2xl leading-tight tracking-tight md:text-4xl">
        {t`アニメ風の AI アートを無料で生成して、好きな人たちと共有しよう`}
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground text-sm leading-relaxed md:text-base">
        {t`モデルを選び、英語でプロンプトを書けば、数秒で画像ができます。プロンプト付きの作品を見て、気に入った設定を使い回し、自分の作品も投稿できます。コメントは自動で翻訳されます。`}
      </p>
      <div className="mt-4 grid max-w-xl grid-cols-3 gap-2">
        {points.map((point) => (
          <div
            key={point.value}
            className="rounded-xl border bg-background/70 px-2 py-2.5 text-center"
          >
            <p className="font-extrabold text-lg md:text-xl">{point.value}</p>
            <p className="text-[11px] text-muted-foreground leading-tight">
              {point.label}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button asChild size="lg" className="rounded-xl">
          <Link to="/generation">{t`無料で生成を始める`}</Link>
        </Button>
        <Button
          asChild
          size="lg"
          variant="outline"
          className="rounded-xl bg-background/70"
        >
          <Link to="/posts">{t`AI アートを見る`}</Link>
        </Button>
      </div>
      <p className="mt-3 text-muted-foreground text-xs">
        {t`クレジットカードは不要です。プランは月 480 円（${price}）から、最初の月は半額です。`}{" "}
        <Link to="/plus" className="underline underline-offset-2">
          {t`プランを見る`}
        </Link>
      </p>
    </section>
  )
}
