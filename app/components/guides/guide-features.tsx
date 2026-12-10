import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  ImagesIcon,
  LayersIcon,
  SparklesIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react"
import { GuideImage } from "~/components/guides/guide-parts"
import { Button } from "~/components/ui/button"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { Link } from "~/lib/app/locale-router"
import type { GuideBlock } from "~/lib/guides/guide-types"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  getPlanSpec,
  PLAN_KEYS,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"

/**
 * 機能の紹介（features 記事）。スマホは画像が上、PC は左に画像
 */
export function GuideFeatureBlock(props: {
  block: Extract<GuideBlock, { type: "feature" }>
}) {
  const { block } = props
  return (
    <section className="grid grid-cols-1 gap-4 overflow-hidden rounded-2xl border bg-card p-3 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-5 md:p-4">
      <div className="overflow-hidden rounded-xl border bg-muted">
        <GuideImage
          id={block.image}
          alt={block.alt}
          sizes="(min-width: 768px) 300px, calc(100vw - 58px)"
          className="object-contain"
        />
      </div>
      <div className="flex flex-col items-start gap-2 px-1 pb-1">
        {block.badge && (
          <span className="rounded-full bg-violet-500/10 px-2 py-0.5 font-medium text-violet-700 text-xs dark:text-violet-300">
            {block.badge}
          </span>
        )}
        <h3 className="font-bold text-base leading-snug md:text-lg">
          {block.title}
        </h3>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {block.text}
        </p>
        <Link
          to={block.to}
          className="mt-1 inline-flex min-h-8 items-center gap-0.5 rounded-full border px-3 py-1 font-medium text-sm hover:border-foreground/40 hover:bg-muted"
        >
          {block.linkLabel}
          <ChevronRightIcon className="size-3.5" aria-hidden />
        </Link>
      </div>
    </section>
  )
}

/**
 * プランごとの料金と枚数。金額は見ている人の国に合わせる（日本語は円、現地通貨で払える国は現地通貨だけ、
 * ほかと国がわからないとき（サーバーの描画）は円と目安）。数字は料金の設定（plan-specs）から読む
 */
export function GuidePlansBlock() {
  const { t, i18n } = useLingui()
  const lp = useLocalPrice()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  return (
    <div className="space-y-2">
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {PLAN_KEYS.map((key) => {
          const spec = getPlanSpec(key)
          const isFree = spec.price === 0
          const dailyImages = spec.dailyImages
          const perRequest = spec.imagesPerRequest
          const approx = lp.approx(spec.price)
          return (
            <li
              key={key}
              className={
                key === "LITE"
                  ? "flex flex-col gap-1 rounded-2xl border border-violet-500/40 bg-violet-500/5 p-3"
                  : "flex flex-col gap-1 rounded-2xl border bg-card p-3"
              }
            >
              <span className="font-semibold text-sm">
                {isDefaultLocale ? spec.name : spec.enName}
              </span>
              <span className="font-bold text-lg leading-tight tabular-nums">
                {isFree ? t`無料` : lp.price(spec.price)}
                {!isFree && (
                  <span className="ml-0.5 font-normal text-muted-foreground text-xs">
                    {t`/月`}
                  </span>
                )}
              </span>
              {!isFree && approx && (
                <span className="text-muted-foreground text-xs">{approx}</span>
              )}
              <span className="mt-1 text-muted-foreground text-xs leading-relaxed">
                {t`1日${dailyImages}枚まで・1回${perRequest}枚`}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-muted-foreground text-xs">
        {lp.isLocalOnly
          ? t`料金は月額です。年払いにすると2か月分おトクです。いつでも解約できます`
          : isDefaultLocale
            ? t`料金は月額（税込）です。年払いにすると2か月分おトクです。いつでも解約できます`
            : t`料金は月額です。お支払いは円で、目安の額は見ている国の通貨です。年払いにすると2か月分おトクです。いつでも解約できます`}
      </p>
    </div>
  )
}

/**
 * 記事の最後に置く「Aipictorsでできること」（features 記事と料金プランへの案内）
 */
export function GuideFeaturesBox() {
  const { t, i18n } = useLingui()
  const lp = useLocalPrice()
  const toApproxText = useApproxPriceText()
  const free = getPlanSpec("FREE")
  const lite = getPlanSpec("LITE")
  const freeImages = free.dailyImages
  const litePrice = toMoneyNumberText(lite.price)
  const liteLocalPrice = lp.price(lite.price)
  // 英語などの文だけにある円の目安（日本語の文と現地通貨だけの国では空）
  const usd =
    i18n.locale === DEFAULT_LOCALE ? "" : toApproxText(lite.price, i18n.locale)
  const items = [
    { icon: WandSparklesIcon, text: t`無料で毎日${freeImages}枚、AIで画像を生成` },
    { icon: BoxIcon, text: t`3Dスタジオで、人形のポーズとカメラから構図を決める` },
    { icon: LayersIcon, text: t`LoRAの学習とアップロード（自分のキャラクターや画風）` },
    { icon: ClapperboardIcon, text: t`画像や文章から、音付きのAI動画` },
    { icon: ImagesIcon, text: t`70万件以上の作品の呪文を、そのまま使って生成` },
    { icon: UsersIcon, text: t`お題・ランキング・イベントで作品を見てもらう` },
  ]
  return (
    <aside className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
      <p className="flex items-center gap-2 font-bold">
        <SparklesIcon className="size-4 text-violet-500" aria-hidden />
        {t`Aipictorsでできること`}
      </p>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.text} className="flex items-start gap-2">
            <item.icon
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-xs">
        {lp.isLocalOnly
          ? t`有料プランは${liteLocalPrice}/月から。いつでも解約できます`
          : t`有料プランは¥${litePrice}/月から。いつでも解約できます${usd}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/guides/features">{t`機能と料金のまとめ`}</Link>
        </Button>
        <Button asChild variant="ghost" className="rounded-full">
          <Link to="/plus">
            {t`プランを見る`}
            <ChevronRightIcon className="ml-0.5 size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </aside>
  )
}
