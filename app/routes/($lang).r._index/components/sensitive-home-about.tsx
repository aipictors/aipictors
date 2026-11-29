import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { getLocalePrefix } from "~/routes/($lang)._main._index/utils/content-rating-path"

/**
 * はじめての人向けの案内と、ページの下の内部リンク
 */
export function SensitiveHomeAbout(): React.ReactNode {
  const { t } = useLingui()
  const location = useLocation()
  const localePrefix = getLocalePrefix(location.pathname)

  const links = [
    { to: "/r/rankings", label: t`R18 ランキング` },
    { to: "/r/themes", label: t`R18 お題` },
    { to: "/r/albums", label: t`R18 シリーズ` },
    { to: "/r/posts/2d", label: t`R18 イラスト` },
    { to: "/r/posts/3d", label: t`R18 フォト` },
    { to: "/r/archive", label: t`R18 過去の名作` },
    {
      to: "/r/ai-rankings",
      label: t`R18 AI評価ランキング`,
    },
    { to: "/guideline", label: t`投稿ガイドライン` },
  ]

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="font-bold text-base">{t`このコーナーについて`}</h2>
      <p className="text-muted-foreground text-sm">
        {t`Aipictors（AIピクターズ）の、18歳以上の方向けのAIイラストのコーナーです。プロンプトを公開している作品もあります。投稿された作品は新着、ランキング、タグ、シリーズから探せます。ログインすると、クリエイターやタグをフォローして新着を追えます。投稿にはガイドラインが適用され、児童の性的搾取を示唆する内容や実在の人物の無断使用は禁止されています。`}
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={`${localePrefix}${link.to}`}
              className="underline-offset-2 hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
