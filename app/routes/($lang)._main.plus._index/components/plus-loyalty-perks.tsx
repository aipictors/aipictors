import { useLingui } from "@lingui/react/macro"
import { CoinsIcon, ShieldCheckIcon } from "lucide-react"
import {
  LOYALTY_LADDER_TABLE,
  type LoyaltyPlan,
  type LoyaltyStatus,
  PLAN_TENURE_BADGE_SERIES,
  PLAN_TENURE_BADGES,
} from "~/lib/loyalty-perks"
import { cn } from "~/lib/utils"

type Props = {
  /** 自分の継続の状態（契約中のときだけ。無ければ段の説明だけ） */
  status?: LoyaltyStatus | null
  /** 解約の画面など狭い場所用（表を省いて短く） */
  isCompact?: boolean
  className?: string
}

const PLANS: LoyaltyPlan[] = ["LITE", "STANDARD", "PREMIUM"]

/**
 * 継続特典（プランごとに、使った期間の累計で増える特典）と、継続の実績バッジ
 */
export function PlusLoyaltyPerks(props: Props) {
  const { t } = useLingui()
  const planLabel = (plan: LoyaltyPlan) =>
    plan === "PREMIUM"
      ? t`プレミアム`
      : plan === "STANDARD"
        ? t`スタンダード`
        : t`ライト`
  const daysOf = (plan: LoyaltyPlan) => props.status?.ladders?.[plan]?.days ?? 0
  const monthsOf = (plan: LoyaltyPlan) =>
    props.status?.ladders?.[plan]?.months ?? 0
  const coin = Math.round((props.status?.coinBonusRate ?? 0) * 100)
  const protect = props.status?.protectBonus ?? 0
  const current = props.status?.currentPlan ?? null
  const next = props.status?.next ?? null
  const cell = (value: { coin: number; protect: number }) => {
    const parts: string[] = []
    if (value.coin > 0) parts.push(t`コイン+${value.coin}%`)
    if (value.protect > 0) parts.push(t`保護+${value.protect}`)
    return parts.length > 0 ? parts.join(" / ") : "—"
  }

  return (
    <section
      aria-labelledby="plus-loyalty-perks"
      className={cn(
        "rounded-3xl border bg-gradient-to-br from-fuchsia-500/10 via-background to-amber-500/10",
        props.isCompact ? "p-3" : "p-5 md:p-8",
        props.className,
      )}
      data-testid="plus-loyalty-perks"
    >
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500 px-3 py-1 font-bold text-white text-xs">
          <CoinsIcon className="size-3.5" />
          {t`継続特典`}
        </p>
        <h2
          id="plus-loyalty-perks"
          className={cn(
            "font-bold",
            props.isCompact ? "text-sm" : "text-xl md:text-2xl",
          )}
        >
          {t`使うほど、特典が増えます`}
        </h2>
        {!props.isCompact && (
          <p className="text-muted-foreground text-sm">
            {t`プランごとに、使った期間の累計で特典が増えます。上のプランの期間は下のプランにも数え、いくつかの段に届いているときは、いちばん良い特典が効きます。これまでの期間も含み、解約しても累計は消えません（お試し期間は含みません）。`}
          </p>
        )}
      </div>

      {props.status && props.status.activeDays > 0 && (
        <div
          className="mt-3 space-y-2 rounded-2xl border bg-background/80 p-3"
          data-testid="plus-loyalty-progress"
        >
          <div className="grid grid-cols-3 gap-2 text-center">
            {PLANS.map((plan) => (
              <div
                key={plan}
                className={cn(
                  "rounded-xl bg-muted/50 px-2 py-1.5",
                  current === plan && "ring-2 ring-fuchsia-400",
                )}
              >
                <p className="text-[11px] text-muted-foreground">
                  {plan === "LITE"
                    ? t`ライト以上`
                    : plan === "STANDARD"
                      ? t`スタンダード以上`
                      : t`プレミアム`}
                </p>
                <p className="font-bold text-sm">
                  {t`${monthsOf(plan)}か月目`}
                  <span className="ml-1 font-normal text-[11px] text-muted-foreground">
                    {t`${daysOf(plan)}日`}
                  </span>
                </p>
              </div>
            ))}
          </div>
          <p className="font-semibold text-sm">
            {t`いま効いている特典: 毎日のコイン +${coin}%・保護できる生成画像 +${protect}枚`}
          </p>
          {next && current && (
            <p className="text-muted-foreground text-xs">
              {t`${planLabel(current)}の${next.months}か月目の特典まで、あと${next.daysLeft}日`}
            </p>
          )}
        </div>
      )}

      {!props.isCompact && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-0 overflow-hidden rounded-2xl border bg-background text-xs">
            <thead>
              <tr className="bg-muted/60">
                <th className="px-2 py-2 text-left font-semibold">{t`累計`}</th>
                {PLANS.map((plan) => (
                  <th key={plan} className="px-2 py-2 text-left font-semibold">
                    {planLabel(plan)}
                  </th>
                ))}
                <th className="px-2 py-2 text-left font-semibold">
                  {t`ヘッダー枠（全プラン）`}
                </th>
              </tr>
            </thead>
            <tbody>
              {LOYALTY_LADDER_TABLE.map((row) => (
                <tr key={row.months} className="border-t">
                  <td className="border-t px-2 py-2 font-bold">
                    {t`${row.months}か月`}
                  </td>
                  {PLANS.map((plan) => (
                    <td
                      key={plan}
                      className={cn(
                        "border-t px-2 py-2",
                        props.status &&
                          monthsOf(plan) >= row.months &&
                          "bg-fuchsia-500/10 font-semibold text-fuchsia-700 dark:text-fuchsia-300",
                      )}
                    >
                      {cell(row[plan])}
                    </td>
                  ))}
                  <td className="border-t px-2 py-1.5">
                    {row.frame ? (
                      <img
                        src={`/header-frames/${row.frame}.sp.webp`}
                        alt=""
                        width={100}
                        height={40}
                        loading="lazy"
                        className="h-7 w-[70px] rounded-sm bg-gradient-to-br from-sky-200 to-violet-200 object-cover"
                      />
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <ShieldCheckIcon className="size-3.5" />
            {t`保護は「保護できる生成画像」の追加枚数。各段の値はその月までの合計です。`}
          </p>
        </div>
      )}

      {/* 継続の実績バッジ（Aipictors+・スタンダード・プレミアムの 3 種類） */}
      <div className="mt-4 space-y-2" data-testid="plus-loyalty-badges">
        <p className="font-bold text-sm">
          {t`継続の実績バッジ`}
          <span className="ml-2 font-normal text-muted-foreground text-xs">
            {t`プランごとの累計でランクが上がり、プロフィールの実績に並びます`}
          </span>
        </p>
        {PLAN_TENURE_BADGE_SERIES.filter(
          (series) => !props.isCompact || series.plan === (current ?? "LITE"),
        ).map((series) => (
          <div key={series.prefix} className="flex items-center gap-2">
            <span className="w-16 shrink-0 font-semibold text-[11px] text-muted-foreground">
              {series.plan === "LITE" ? t`全プラン` : planLabel(series.plan)}
            </span>
            <ul className="grid min-w-0 flex-1 grid-cols-8 gap-1">
              {PLAN_TENURE_BADGES.map((badge) => {
                const isOwned = daysOf(series.plan) >= badge.days
                return (
                  <li key={badge.days} className="flex justify-center">
                    <img
                      src={`/achievements/badges/${series.prefix}-${badge.days}.svg`}
                      alt={badge.rank}
                      title={
                        badge.days >= 365
                          ? t`${badge.rank}（${badge.days / 365}年）`
                          : t`${badge.rank}（${badge.days / 30}か月）`
                      }
                      width={56}
                      height={56}
                      loading="lazy"
                      className={cn(
                        "size-9 md:size-14",
                        props.status && !isOwned && "opacity-35 grayscale",
                      )}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
