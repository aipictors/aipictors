import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  EyeIcon,
  UsersIcon,
} from "lucide-react"
import { AppBreadcrumbScript } from "~/components/app/app-breadcrumb-script"
import {
  type IllustrationRating,
  MiniWorkCard,
  RATING_BADGE_COLORS,
} from "~/components/rating-illustrations"
import { META } from "~/config"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { createHelpBreadcrumb } from "~/routes/($lang)._main.help._index/components/help-parts"
import { createMeta } from "~/utils/create-meta"

/**
 * 年齢区分（全年齢・R-15・R-18・R-18G）のガイド
 * 区分ごとの中身の目安・出る場所・見られる人と、迷ったときの決め方、投稿するときに気をつけること
 * 中身は利用規約・R18 コンテンツ利用規約（app/assets/r18-terms.md）に合わせる。規約を変えたらここも直す
 */
export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": "public, max-age=3600", // 1時間キャッシュ
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.HELP_RATINGS, undefined, props.params.lang)
}

type RatingCard = {
  rating: IllustrationRating
  name: string
  summary: string
  examples: string[]
  where: string
  who: string
}

export default function HelpRatingsPage() {
  const { t } = useLingui()
  const locale = useLocale()

  const allAges = t({ message: "全年齢", context: "All Ages" })

  const cards: RatingCard[] = [
    {
      rating: "G",
      name: allAges,
      summary: t`性的・暴力的な表現を含まない作品`,
      examples: [
        t`ふつうの服装の人物・キャラクター`,
        t`風景・動物・食べ物・背景`,
        t`アイコンやデフォルメのイラスト`,
      ],
      where: t`ふだんの表示（全年齢）のすべての一覧`,
      who: t`だれでも（ログインしていない人も）`,
    },
    {
      rating: "R15",
      name: "R-15",
      summary: t`軽い性的表現を含む作品`,
      examples: [
        t`水着・下着姿`,
        t`肌の露出が多い衣装`,
        t`きわどい・セクシーなポーズ`,
      ],
      where: t`ふだんの表示（全年齢）の一覧。ただし設定でR-15をオフにしている人や、一覧の「R-15」スイッチで隠している人には出ません`,
      who: t`だれでも（ログインしていない人も）`,
    },
    {
      rating: "R18",
      name: "R-18",
      summary: t`性的な行為や、胸・陰部などの露出を含む作品`,
      examples: [
        t`性的な行為の描写`,
        t`胸・陰部の露出（性器などは修正が必須）`,
        t`性的な行為を強く連想させる描写`,
      ],
      where: t`ヘッダーで「R18」に切り替えたときの一覧だけ。全年齢のページには出ません`,
      who: t`18歳以上で、設定でR-18を見られるようにした人`,
    },
    {
      rating: "R18G",
      name: "R-18G",
      summary: t`流血・損壊・残虐など、強いグロテスク表現を含む作品`,
      examples: [
        t`大量の流血・身体の損壊`,
        t`残虐な暴力の描写`,
        t`排泄などの過激な描写`,
      ],
      where: t`「R18」に切り替えたときの一覧で、設定でR-18Gもオンにしている人にだけ`,
      who: t`18歳以上で、設定でR-18Gを表示するようにした人`,
    },
  ]

  const steps: Array<{ question: string; answer: IllustrationRating }> = [
    {
      question: t`流血・損壊・残虐など、強いグロテスク表現がある？`,
      answer: "R18G",
    },
    {
      question: t`性的な行為や、胸・陰部などの露出がある？`,
      answer: "R18",
    },
    {
      question: t`水着・下着・露出の多い衣装・きわどいポーズがある？`,
      answer: "R15",
    },
  ]

  const ratingName = (rating: IllustrationRating) =>
    cards.find((card) => card.rating === rating)?.name ?? rating

  const cautions: string[] = [
    t`年齢区分は投稿画面の「年齢制限（必須）」で選びます（R-15 は「全年齢（性的描写あり）」と表示されています）。投稿したあとも、作品の編集から変えられます。`,
    t`迷ったら、より厳しい区分を選んでください（全年齢かR-15かで迷ったらR-15、R-18かR-18Gかで迷ったらR-18G）。`,
    t`性器に見える形のものが描かれた作品は、全年齢・R-15では投稿できません。`,
    t`R-18・R-18Gの作品は、18歳以上の方だけが投稿できます。`,
    t`R-18では、性器・性器を連想させる部位・結合部位を、拡大しても形が分からないように修正（モザイク・黒塗りなど）してください。薄いぼかし・半透明・小さすぎる修正や、AIが自動で入れた不十分な修正は、修正と認められないことがあります。`,
    t`タイトル・説明・タグに露骨すぎる言葉を使わず、内容を誤解させないタグを付けてください。`,
    t`プロフィール画像・ヘッダー画像には、性的な表現を入れられません（全年齢のページにも出るため）。`,
    t`区分が内容に合っていない作品は、運営が区分を変えたり、非公開にしたりすることがあります（変えたときは通知でお知らせします）。`,
  ]

  const prohibited: string[] = [
    t`児童ポルノと誤認されるおそれのあるもの。特に、リアルな作風で18歳未満に見える人物の性的な表現`,
    t`リアルな作風の性的な表現で、制服・ランドセルなど学生の服装や持ち物、学校の背景などを含むもの`,
    t`幼児体型の人物で肌の露出が多いもの（水着などで性器が見えていないものを含む）`,
    t`実在の人物の性的な画像や、本人の同意がない性的なディープフェイク`,
    t`R-18で修正（モザイクなど）をしていないもの`,
  ]

  return (
    <article className="container mx-auto max-w-4xl space-y-8 px-3 py-6 text-sm leading-7 sm:px-6 sm:py-8">
      <AppBreadcrumbScript
        breadcrumb={createHelpBreadcrumb(locale, [
          { name: t`使い方ガイド`, path: "/help" },
          { name: t`年齢区分ガイド`, path: "/help/ratings" },
        ])}
      />

      <nav
        data-breadcrumb aria-label={t`パンくずリスト`}
        className="text-muted-foreground text-xs"
      >
        <Link to="/help" className="hover:underline">
          {t`使い方ガイド`}
        </Link>
        <ChevronRightIcon aria-hidden className="mx-1 inline size-3" />
        <span>{t`年齢区分ガイド`}</span>
      </nav>

      <header className="space-y-3 rounded-3xl bg-linear-to-br from-sky-100 via-amber-100 to-rose-100 p-5 sm:p-8 dark:from-sky-950 dark:via-amber-950 dark:to-rose-950">
        <h1 className="font-bold text-2xl leading-tight sm:text-3xl">
          {t`年齢区分（全年齢・R-15・R-18・R-18G）ガイド`}
        </h1>
        <p className="text-base leading-7">
          {t`Aipictors の作品は、すべて 4 つの年齢区分のどれかに分かれています。区分は投稿するときに必ず選ぶもので、どれを選ぶかで「作品を見られる人」と「作品が出る場所」が変わります。`}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {cards.map((card) => (
            <a
              key={card.rating}
              href={`#rating-${card.rating}`}
              className={cn(
                "rounded-full px-3 py-1 font-bold text-white text-xs hover:opacity-90",
                RATING_BADGE_COLORS[card.rating],
              )}
            >
              {card.name}
            </a>
          ))}
        </div>
      </header>

      {/* 区分ごとのカード */}
      <section aria-labelledby="ratings-list" className="space-y-3">
        <h2 id="ratings-list" className="font-bold text-xl">
          {t`4 つの年齢区分`}
        </h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {cards.map((card) => (
            <li
              key={card.rating}
              id={`rating-${card.rating}`}
              className="scroll-mt-24 space-y-3 rounded-2xl border bg-card p-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 shrink-0">
                  <MiniWorkCard rating={card.rating} isShown={true} />
                </div>
                <div className="min-w-0 space-y-1">
                  <span
                    className={cn(
                      "inline-block rounded px-2 font-bold text-white text-xs leading-5",
                      RATING_BADGE_COLORS[card.rating],
                    )}
                  >
                    {card.name}
                  </span>
                  <p className="font-semibold leading-6">{card.summary}</p>
                </div>
              </div>
              <div>
                <p className="font-medium text-muted-foreground text-xs">
                  {t`たとえば`}
                </p>
                <ul className="list-disc pl-5">
                  {card.examples.map((example) => (
                    <li key={example}>{example}</li>
                  ))}
                </ul>
              </div>
              <dl className="space-y-1.5 rounded-xl bg-muted/40 p-3 text-xs leading-5">
                <div className="flex gap-2">
                  <dt className="flex shrink-0 items-center gap-1 font-medium">
                    <EyeIcon aria-hidden className="size-3.5" />
                    {t`出る場所`}
                  </dt>
                  <dd>{card.where}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="flex shrink-0 items-center gap-1 font-medium">
                    <UsersIcon aria-hidden className="size-3.5" />
                    {t`見られる人`}
                  </dt>
                  <dd>{card.who}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      {/* 迷ったときの決め方 */}
      <section aria-labelledby="ratings-flow" className="space-y-3">
        <h2 id="ratings-flow" className="font-bold text-xl">
          {t`迷ったときの決め方`}
        </h2>
        <p>{t`上から順に確かめて、最初に「はい」になった区分を選んでください。`}</p>
        <ol className="space-y-1">
          {steps.map((step, index) => (
            <li key={step.answer} className="space-y-1">
              <div className="flex flex-col gap-2 rounded-2xl border bg-card p-3 sm:flex-row sm:items-center">
                <span className="flex min-w-0 flex-1 items-center gap-2 font-medium">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-bold text-xs">
                    {index + 1}
                  </span>
                  {step.question}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs">
                  {t`はい →`}
                  <span
                    className={cn(
                      "rounded px-2 font-bold text-white leading-5",
                      RATING_BADGE_COLORS[step.answer],
                    )}
                  >
                    {ratingName(step.answer)}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-1 pl-5 text-muted-foreground text-xs">
                <ArrowDownIcon aria-hidden className="size-3.5" />
                {t`いいえ`}
              </div>
            </li>
          ))}
          <li className="flex items-center gap-2 rounded-2xl border bg-card p-3 font-medium">
            <CheckCircle2Icon
              aria-hidden
              className="size-5 shrink-0 text-emerald-600"
            />
            {t`どれにも当てはまらない →`}
            <span
              className={cn(
                "rounded px-2 font-bold text-white text-xs leading-5",
                RATING_BADGE_COLORS.G,
              )}
            >
              {allAges}
            </span>
          </li>
        </ol>
        <p className="rounded-xl bg-amber-500/10 p-3 text-amber-900 dark:text-amber-100">
          {t`迷ったら、より厳しい区分を選んでください。`}
        </p>
      </section>

      {/* 投稿するときに気をつけること */}
      <section aria-labelledby="ratings-cautions" className="space-y-3">
        <h2 id="ratings-cautions" className="font-bold text-xl">
          {t`投稿するときに気をつけること`}
        </h2>
        <ul className="space-y-2">
          {cautions.map((caution) => (
            <li key={caution} className="flex gap-2">
              <CheckCircle2Icon
                aria-hidden
                className="mt-1.5 size-4 shrink-0 text-emerald-600"
              />
              <span>{caution}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* どの区分でも禁止 */}
      <section
        aria-labelledby="ratings-prohibited"
        className="space-y-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4"
      >
        <h2
          id="ratings-prohibited"
          className="flex items-center gap-2 font-bold text-destructive text-lg"
        >
          <AlertTriangleIcon aria-hidden className="size-5" />
          {t`どの区分でも投稿できないもの`}
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {prohibited.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-muted-foreground text-xs">
          {t`見つけた場合は削除し、アカウントの利用を止めることがあります。該当する作品を見かけたら、保存せずに作品ページの通報からお知らせください。`}
        </p>
      </section>

      {/* 見る側の設定 */}
      <section aria-labelledby="ratings-viewer" className="space-y-3">
        <h2 id="ratings-viewer" className="font-bold text-xl">
          {t`見る区分を選ぶには`}
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            {t`R-15を出すかどうか、R-18・R-18Gを見られるようにするかは、設定の「年齢制限（R15・R18）」で選べます。`}{" "}
            <Link
              to="/settings/restriction"
              className="text-clear-bright-blue underline-offset-2 hover:underline"
            >
              {t`設定を開く`}
            </Link>
          </li>
          <li>
            {t`新着・おすすめなどの一覧の上の「R-15」（R18の表示では「R18G」）スイッチで、その場で出したり隠したりもできます。スイッチが要らなければ、同じ設定画面で消せます。`}
          </li>
          <li>
            {t`共有の端末では、使い終わったらヘッダーの切り替えを「全年齢」に戻してください。`}
          </li>
        </ul>
      </section>

      <nav aria-label={t`関連するページ`} className="grid gap-2 sm:grid-cols-2">
        {[
          { to: "/terms/r18", label: t`R18コンテンツ利用規約` },
          { to: "/terms", label: t`利用規約` },
          { to: "/guideline", label: t`コミュニティガイドライン` },
          { to: "/help/posting", label: t`作品を投稿する（使い方ガイド）` },
        ].map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="flex items-center justify-between gap-2 rounded-2xl border bg-card p-3 font-medium hover:bg-muted"
          >
            {link.label}
            <ChevronRightIcon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          </Link>
        ))}
      </nav>
    </article>
  )
}
