import { useLingui } from "@lingui/react/macro"
import {
  CalendarClockIcon,
  CoinsIcon,
  CrownIcon,
  ExternalLinkIcon,
  LayoutGridIcon,
  MegaphoneIcon,
  TagIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "~/components/ui/button"
import {
  PromotionWorkCard,
  WorkPromotionBanner,
  WorkPromotionMark,
} from "~/components/work/work-promotion"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * 宣伝枠のご案内。何が・どこに・どう出るかを見本で見せ、出し方（プラン / プレミアムコイン）とルールをまとめる。
 * 値段・日数・枠の数は aipictors-system の lib/work-promotion-purchase.ts と同じ
 */
export function PromotionGuidePage() {
  const { t: tl, i18n } = useLingui()

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 font-bold text-pink-600 text-sm dark:text-pink-400">
          <MegaphoneIcon className="size-4" />
          {tl`宣伝枠`}
        </p>
        <h1 className="font-bold text-2xl md:text-3xl">
          {tl`あなたの作品を、ホームの一番目立つ場所に`}
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          {tl`宣伝枠に出した作品は7日間、トップの「おすすめ作品」の一覧の先頭に、PR の印付きで表示されます。作品集や自分のサービス、依頼の受付などを、より多くの人に見てもらえます。`}
        </p>
      </header>

      <section className="space-y-4">
        <SectionTitle icon={<LayoutGridIcon className="size-5" />}>
          {tl`こんなふうに表示されます`}
        </SectionTitle>
        <div className="space-y-2 rounded-2xl border bg-muted/30 p-4">
          <p className="font-bold">{tl`おすすめ作品`}</p>
          <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs">
            {tl`トップのお知らせのすぐ下（見本）。宣伝の作品は先頭に`}
            <WorkPromotionMark />
            {i18n.locale === DEFAULT_LOCALE ? "の印付きで並びます" : ""}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <PromotionWorkCard
              title={tl`あなたの作品のタイトル`}
              userName={tl`あなた`}
              relatedUrl="https://example.com"
            />
            {/* 宣伝の後ろには、宣伝ではないおすすめ作品が PR の印なしで並ぶ */}
            <ExamplePickCard />
            <ExamplePickCard className="hidden sm:block" />
          </div>
        </div>
        <ul className="space-y-2 text-sm">
          <Point icon={<CalendarClockIcon className="size-4" />}>
            {tl`7日間、トップの「おすすめ作品」の一覧の先頭に、PR の印付きで表示されます`}
          </Point>
          <Point icon={<ExternalLinkIcon className="size-4" />}>
            {tl`作品の「関連リンク」に入れたページへのボタンが付きます（作品集・ショップ・依頼の受付など）`}
          </Point>
          <Point icon={<TagIcon className="size-4" />}>
            {tl`作品ページに宣伝の帯が出て、一覧のサムネイルに PR のしるしが付きます`}
          </Point>
        </ul>
        <div className="space-y-1.5">
          <p className="text-muted-foreground text-xs">
            {tl`作品ページの帯（見本）`}
          </p>
          <WorkPromotionBanner
            userName={tl`あなた`}
            relatedUrl="https://example.com"
            isPreview
          />
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle icon={<MegaphoneIcon className="size-5" />}>
          {tl`出し方は2つ`}
        </SectionTitle>
        <div className="grid gap-3 md:grid-cols-2">
          <WayCard
            icon={<CrownIcon className="size-5 text-amber-500" />}
            title={tl`プランの特典で（週1作品）`}
            badge={tl`スタンダード・プレミアム`}
            steps={[
              tl`投稿画面の下の方にある「宣伝作品」で「宣伝作品に設定する」にチェック`,
              tl`公開した時から7日間表示されます`,
            ]}
            action={
              <Button asChild variant="secondary" className="w-full">
                <Link to="/plus">{tl`プランを見る`}</Link>
              </Button>
            }
          />
          <WayCard
            icon={<CoinsIcon className="size-5 text-pink-500" />}
            title={tl`プレミアムコインで（いつでも）`}
            badge={tl`プランなしでもOK`}
            steps={[
              tl`公開中の自分の作品のページで「宣伝する」を押す`,
              tl`プレミアムコイン500枚で、押した時から7日間表示されます`,
            ]}
            action={
              <Button asChild variant="secondary" className="w-full">
                <Link to="/settings/points">{tl`コインの残高を見る`}</Link>
              </Button>
            }
          />
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle icon={<TagIcon className="size-5" />}>
          {tl`ルール`}
        </SectionTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
          <li>
            {tl`宣伝できるのは、ひとりにつき全年齢（全年齢・R15）と R18（R18・R18G）でそれぞれ1作品ずつです。7日たつと次の作品に入れ替えられます`}
          </li>
          <li>
            {tl`全年齢の作品は通常のホームに、R18 の作品は R18 のホームに出ます`}
          </li>
          <li>
            {tl`一度出すと取り消せません。コインで出した場合もコインは戻りません`}
          </li>
          <li>
            {tl`コインで出すときはプレミアムコインだけが使えます（無料コインは使えません）`}
          </li>
          <li>
            {tl`宣伝枠以外（作品の説明やコメントなど）での宣伝は規約違反です`}
          </li>
        </ul>
        <p className="text-muted-foreground text-xs">
          {tl`分からないことは、サポートや Discord のお問い合わせでお気軽にどうぞ。`}
        </p>
      </section>
    </div>
  )
}

function SectionTitle(props: { icon: ReactNode; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-bold text-lg">
      <span className="text-pink-500">{props.icon}</span>
      {props.children}
    </h2>
  )
}

function Point(props: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 text-pink-500">{props.icon}</span>
      <span>{props.children}</span>
    </li>
  )
}

function WayCard(props: {
  icon: ReactNode
  title: string
  badge: string
  steps: string[]
  action: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border p-4">
      <div className="space-y-1">
        <p className="flex items-center gap-2 font-bold">
          {props.icon}
          {props.title}
        </p>
        <span className="inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          {props.badge}
        </span>
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">
        {props.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="mt-auto">{props.action}</div>
    </div>
  )
}

/**
 * 見本の「おすすめ作品」で、宣伝の後ろに並ぶ宣伝ではない作品（PR の印なし）
 */
function ExamplePickCard(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <div className={props.className}>
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-muted p-2 text-center text-muted-foreground text-xs">
        {t`ほかのおすすめ作品（PR なし）`}
      </div>
    </div>
  )
}
