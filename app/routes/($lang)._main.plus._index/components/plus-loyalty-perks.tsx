import { useLingui } from "@lingui/react/macro"
import { CoinsIcon, ShieldCheckIcon } from "lucide-react"
import { type LoyaltyStatus, PLAN_TENURE_BADGES } from "~/lib/loyalty-perks"
import { cn } from "~/lib/utils"

type Props = {
  /** 自分の継続の状態（契約中のときだけ。無ければ段階の説明だけ） */
  status?: LoyaltyStatus | null
  /** 解約の画面など狭い場所用（説明を短く） */
  isCompact?: boolean
  className?: string
}

/**
 * 継続特典（続けた期間で増える特典）の段階と、今どこまで来ているか
 */
export function PlusLoyaltyPerks(props: Props) {
  const { t } = useLingui()
  const months = props.status?.months ?? 0
  const frameIcon = (slug: string) => (
    <img
      src={`/header-frames/${slug}.sp.webp`}
      alt=""
      width={100}
      height={40}
      className="h-8 w-20 rounded-sm bg-gradient-to-br from-sky-200 to-violet-200 object-cover"
    />
  )
  const steps = [
    {
      months: 2,
      icon: frameIcon("loyalty-laurel"),
      title: t`2か月目`,
      body: t`継続者だけのヘッダー枠「継続の月桂樹」・毎日のコイン +5%`,
    },
    {
      months: 3,
      icon: <ShieldCheckIcon className="size-6 text-sky-500" />,
      title: t`3か月目`,
      body: t`保護できる生成画像 +50枚`,
    },
    {
      months: 6,
      icon: <CoinsIcon className="size-6 text-amber-500" />,
      title: t`6か月目`,
      body: t`毎日のコイン +10%`,
    },
    {
      months: 12,
      icon: frameIcon("loyalty-crown"),
      title: t`12か月目`,
      body: t`特別なヘッダー枠「継続の金冠」`,
    },
    {
      months: 18,
      icon: <ShieldCheckIcon className="size-6 text-indigo-500" />,
      title: t`18か月目`,
      body: t`保護できる生成画像 +100枚`,
    },
    {
      months: 24,
      icon: frameIcon("loyalty-star"),
      title: t`24か月目`,
      body: t`ヘッダー枠「継続の星冠」`,
    },
    {
      months: 36,
      icon: frameIcon("loyalty-rainbow"),
      title: t`36か月目`,
      body: t`ヘッダー枠「継続の虹冠」・保護できる生成画像 +150枚`,
    },
  ]
  const next = props.status?.next ?? null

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
          {t`続けるほど、特典が増えます`}
        </h2>
        {!props.isCompact && (
          <p className="text-muted-foreground text-sm">
            {t`有料プランを使った期間の累計で数えます（これまでの期間も含みます。お試し期間は含みません）。解約しても累計は消えず、また入れば続きから数えます。`}
          </p>
        )}
      </div>

      {props.status && props.status.months > 0 && (
        <div
          className="mt-3 rounded-2xl border bg-background/80 p-3"
          data-testid="plus-loyalty-progress"
        >
          <p className="font-semibold text-sm">
            {t`いま累計${months}か月目（${props.status.activeDays}日目）`}
          </p>
          {next && (
            <>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400"
                  style={{
                    width: `${Math.min(100, Math.max(4, (props.status.activeDays / ((next.months - 1) * 30 + 1)) * 100))}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-muted-foreground text-xs">
                {t`${next.months}か月目の特典まで、あと${next.daysLeft}日`}
              </p>
            </>
          )}
        </div>
      )}

      <ol
        className={cn(
          "mt-3 grid gap-2",
          props.isCompact ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-4",
        )}
      >
        {steps.map((step) => {
          const isReached = months >= step.months
          return (
            <li
              key={step.months}
              className={cn(
                "flex items-center gap-3 rounded-2xl border bg-background p-3",
                isReached && "border-fuchsia-400 ring-1 ring-fuchsia-400/50",
              )}
            >
              <span className="flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl bg-muted/60">
                {step.icon}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-bold text-sm">
                  {step.title}
                  {isReached && (
                    <span className="rounded-full bg-fuchsia-500 px-1.5 py-0.5 text-[10px] text-white">
                      {t`達成`}
                    </span>
                  )}
                </span>
                <span className="block text-muted-foreground text-xs leading-snug">
                  {step.body}
                </span>
              </span>
            </li>
          )
        })}
      </ol>

      {/* 継続の実績バッジ（続けた期間でランクが上がる。過去に続けていた期間も、一番長い期間で付く） */}
      <div className="mt-4 space-y-2" data-testid="plus-loyalty-badges">
        <p className="font-bold text-sm">
          {t`継続の実績バッジ`}
          <span className="ml-2 font-normal text-muted-foreground text-xs">
            {t`使った期間の累計でランクが上がり、プロフィールの実績に並びます`}
          </span>
        </p>
        <ul
          className={cn(
            "grid gap-2",
            props.isCompact ? "grid-cols-4" : "grid-cols-4 sm:grid-cols-8",
          )}
        >
          {PLAN_TENURE_BADGES.map((badge) => {
            const isOwned = (props.status?.bestDays ?? 0) >= badge.days
            return (
              <li key={badge.days} className="flex flex-col items-center gap-1">
                <img
                  src={`/achievements/badges/plan-tenure-${badge.days}.svg`}
                  alt={badge.rank}
                  width={72}
                  height={72}
                  loading="lazy"
                  className={cn(
                    "size-14 md:size-18",
                    props.status && !isOwned && "opacity-40 grayscale",
                  )}
                />
                {!props.isCompact && (
                  <span className="text-center text-[10px] text-muted-foreground leading-tight">
                    {badge.days >= 365
                      ? t`${badge.days / 365}年`
                      : t`${badge.days / 30}か月`}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        {props.status?.nextBadge && props.status.months > 0 && (
          <p className="text-muted-foreground text-xs">
            {t`次のバッジまで、あと${props.status.nextBadge.daysLeft}日`}
          </p>
        )}
      </div>
    </section>
  )
}
