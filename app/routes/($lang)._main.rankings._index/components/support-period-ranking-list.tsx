import { Trans, useLingui } from "@lingui/react/macro"
import { Trophy } from "lucide-react"
import { HiddenCoinSupportNotice } from "~/components/hidden-coin-support-notice"
import { SupportRankAvatar } from "~/components/support-rank-avatar"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { useHideCoinSupport } from "~/hooks/use-hide-coin-support"
import { Link } from "~/lib/app/locale-router"
import type { SupportPeriodRankingData } from "~/lib/server/support-rankings.server"

const formatNumber = (value: number) => value.toLocaleString()

type ColumnProps = {
  title: string
  colorClass: string
  emptyText: string
  data: SupportPeriodRankingData | null
}

function RankingColumn(props: ColumnProps) {
  const { t } = useLingui()
  const items = props.data?.items ?? []
  const formatBreakdown = (row: (typeof items)[number]) => {
    const parts = []

    if (row.freePtAmount > 0) {
      const freeAmount = formatNumber(row.freePtAmount)
      parts.push(t`${freeAmount} pt（フリー）`)
    }

    if (row.premiumPtAmount > 0) {
      const premiumAmount = formatNumber(row.premiumPtAmount)
      parts.push(t`${premiumAmount} pt（プレミアム）`)
    }

    return parts.join(" + ")
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className={`text-lg ${props.colorClass}`}>
          {props.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground text-sm">
            {props.emptyText}
          </p>
        ) : (
          <div className="space-y-2">
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              {items.slice(0, 3).map((row) => (
                <Link
                  key={`${props.title}-${row.rank}-${row.userId}`}
                  to={`/users/${row.userLogin ?? row.userId}`}
                  className="flex flex-col items-center gap-2 rounded-xl border bg-muted/30 p-4 text-center transition-colors hover:bg-muted/50"
                >
                  <SupportRankAvatar
                    rank={row.rank}
                    iconUrl={row.iconUrl}
                    name={row.userName ?? row.userLogin ?? row.userId}
                    size="lg"
                  />
                  <p className="mt-1 truncate font-semibold text-sm">
                    {row.userName || row.userLogin || row.userId}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    @{row.userLogin ?? row.userId}
                  </p>
                  <p className={`font-bold text-xl ${props.colorClass}`}>
                    {formatNumber(row.ptAmount)} pt
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatBreakdown(row)}
                  </p>
                </Link>
              ))}
            </div>

            {items.slice(3).map((row) => (
              <Link
                key={`${props.title}-${row.rank}-${row.userId}`}
                to={`/users/${row.userLogin ?? row.userId}`}
                className="flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors hover:bg-muted/30"
              >
                <SupportRankAvatar
                  rank={row.rank}
                  iconUrl={row.iconUrl}
                  name={row.userName ?? row.userLogin ?? row.userId}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-sm">
                    {row.userName || row.userLogin || row.userId}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    @{row.userLogin ?? row.userId}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`shrink-0 font-bold text-sm ${props.colorClass}`}
                  >
                    {formatNumber(row.ptAmount)} pt
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {formatBreakdown(row)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function SupportPeriodRankingList(props: {
  receivedRanking: SupportPeriodRankingData | null
  sentRanking: SupportPeriodRankingData | null
  periodLabel: string
}) {
  const { t } = useLingui()
  // 推しを表示しない設定の人には、ランキングの代わりに設定のお知らせを出す
  const isHideCoinSupport = useHideCoinSupport()
  if (isHideCoinSupport) return <HiddenCoinSupportNotice />

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200/40 bg-gradient-to-br from-amber-50/80 via-background to-sky-50/80 p-4 dark:border-amber-900/40 dark:from-amber-950/20 dark:to-sky-950/20">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-amber-500/10 p-2 text-amber-500">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">{t`推し・貢献度ランキング`}</h3>
            <p className="mt-1 text-muted-foreground text-sm">
              <Trans>
                フリーコイン 1pt / プレミアムコイン 10pt で換算した{" "}
                {props.periodLabel} の集計です。
              </Trans>
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RankingColumn
          title={t`推しランキング`}
          colorClass="text-amber-500"
          emptyText={t`この期間の推しランキングはまだありません。`}
          data={props.receivedRanking}
        />
        <RankingColumn
          title={t`貢献度ランキング`}
          colorClass="text-sky-500"
          emptyText={t`この期間の貢献度ランキングはまだありません。`}
          data={props.sentRanking}
        />
      </div>
    </div>
  )
}
