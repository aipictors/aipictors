import { useLingui } from "@lingui/react/macro"
import { CircleDollarSign, Sparkles, TrendingUp, Wallet } from "lucide-react"
import { CoinIcon } from "~/components/coin-icon"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Badge } from "~/components/ui/badge"
import { useHideCoinSupport } from "~/hooks/use-hide-coin-support"
import { Link } from "~/lib/app/locale-router"

type Props = {
  compact?: boolean
}

export function CoinHelpContent(props: Props) {
  const { t } = useLingui()
  const isHideCoinSupport = useHideCoinSupport()
  const sectionClassName = props.compact
    ? "space-y-2 rounded-lg border p-4"
    : "space-y-3 rounded-xl border p-5"

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="font-semibold text-lg">{t`コイン・pt・推しの基本`}</p>
        <p className="text-muted-foreground text-sm leading-6">
          {t`Aipictors では、画像生成に使うコインと、ユーザーを応援するときの pt が連動しています。どのコインが何に使えるか、ランキングがどう決まるかをここでまとめて確認できます。`}
        </p>
      </div>

      <div className={sectionClassName}>
        <p className="flex items-center gap-2 font-semibold">
          <CoinIcon className="h-4 w-4 shrink-0" />
          <span>{t`フリーコインとは`}</span>
        </p>
        <p className="text-sm leading-6">
          {t`フリーコインは、主に毎日の付与やキャンペーンで受け取る無料コインです。画像生成に使えるほか、ユーザーを応援する用途にも使えます。`}
        </p>
        <p className="text-muted-foreground text-sm leading-6">
          {t`毎日付与されたフリーコインは当日 24:00 に失効します。フリーコインで推されると、推された枚数の 2/3（切り捨て）が受け取りから 30 日有効のフリーコインとして入ります（1 日 300 枚まで）。受け取ったフリーコインも生成や推しに使えます。生成ではプレミアムコインより先に、期限の近いものから使われます。`}
        </p>
      </div>

      <div className={sectionClassName}>
        <p className="flex items-center gap-2 font-semibold">
          <PremiumCoinIcon className="h-4 w-4 shrink-0" />
          <span>{t`プレミアムコインとは`}</span>
        </p>
        <p className="text-sm leading-6">
          {t`プレミアムコインは購入して増やせるコインです。画像生成や応援に使えます（推しはフリーコインと同じく、ユーザーへの推しに使えます）。生成時はフリーコインを先に消費し、足りない分だけプレミアムコインが使われます。`}
        </p>
        <p className="text-muted-foreground text-sm leading-6">
          {t`購入したプレミアムコインは購入日から 3 か月で失効します。応援で受け取ったプレミアムコインは、交換用の残高として管理される場合があります。`}
        </p>
      </div>

      <div className={sectionClassName}>
        <p className="flex items-center gap-2 font-semibold">
          <CircleDollarSign className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>{t`pt とは`}</span>
        </p>
        <p className="text-sm leading-6">
          {t`pt は応援の強さを表すポイントです。フリーコイン 1 枚で 1 pt、プレミアムコイン 1 枚で 10 pt として集計されます。`}
        </p>
        <div className="flex flex-wrap gap-2 text-sm">
          <Badge variant="secondary">1 free coin = 1 pt</Badge>
          <Badge variant="secondary">1 premium coin = 10 pt</Badge>
        </div>
      </div>

      <div className={sectionClassName}>
        <p className="flex items-center gap-2 font-semibold">
          <TrendingUp className="h-4 w-4 shrink-0 text-sky-500" />
          <span>{t`推しランキング・貢献度ランキングとは`}</span>
        </p>
        <p className="text-sm leading-6">
          {t`推しランキングは「どれだけ応援されたか」、貢献度ランキングは「どれだけ応援したか」を週間 pt で集計したランキングです。`}
        </p>
        <p className="text-muted-foreground text-sm leading-6">
          {t`累計はサービス開始からの合計値、ランキングページは週ごとの順位です。フリーとプレミアムの内訳を見ると、どの種類の応援が多いかも確認できます。`}
        </p>
      </div>

      <div className={sectionClassName}>
        <p className="flex items-center gap-2 font-semibold">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-500" />
          <span>{t`コインの使い道`}</span>
        </p>
        <ul className="list-inside list-disc space-y-2 text-sm leading-6">
          <li>{t`画像生成: モデルや機能に応じてコインを消費します。`}</li>
          <li>
            {t`推し・応援: ユーザーを応援すると、pt としてランキングに反映されます。推しはフリーコイン・プレミアムコインともユーザーへの推しだけで、プロフィールの「推す」か作品ページの作者の欄の「作者を推す」から送れます（作品への推しは終了しました）。権利者さんと作者さんへの配慮として、作品にお金がひもづかないようにしています。`}
          </li>
          <li>
            {t`報酬: クリエイター報酬に参加すると、あなたへの推しのうち有料のプレミアムコインの分が報酬として銀行口座へ振り込まれます（1,000 コインにつき 500 円。R18・R18G の作品を公開している人は対象外）。Amazon ギフト券への交換は終了しました。`}
          </li>
        </ul>
      </div>

      <div className="rounded-lg border border-dashed p-4 text-sm leading-6">
        <p className="flex items-center gap-2 font-semibold">
          <Wallet className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span>{t`詳しい画面`}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link className="underline underline-offset-4" to="/settings/points">
            {t`コイン設定`}
          </Link>
          <Link
            className="underline underline-offset-4"
            to="/settings/support-received"
          >
            {t`推された累計と交換`}
          </Link>
          {!isHideCoinSupport && (
            <>
              <Link
                className="underline underline-offset-4"
                to="/coin-rankings?kind=received"
              >
                {t`推しランキング`}
              </Link>
              <Link
                className="underline underline-offset-4"
                to="/coin-rankings?kind=sent"
              >
                {t`貢献度ランキング`}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
