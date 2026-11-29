import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon, CrownIcon } from "lucide-react"
import { useEffect, useState } from "react"
import {
  appPillRowClassName,
  appPillTabClassName,
} from "~/components/app/app-pill-tab"
import {
  RankingList,
  RankingPodium,
} from "~/components/ranking/ranking-awards-view"
import { Skeleton } from "~/components/ui/skeleton"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import type {
  HomeRankingPeriod,
  HomeRankingResponse,
} from "~/routes/api.home-rankings/route"
import { toCalendarDateText } from "~/utils/to-calendar-date-text"

const PERIODS: HomeRankingPeriod[] = ["daily", "weekly", "monthly"]

/** 一度読んだ期間はタブを切り替えても読み直さない（ページを開いている間）。全年齢と R18 は別に覚える */
const loadedRankingsByRating = {
  all: new Map<HomeRankingPeriod, HomeRankingResponse>(),
  r18: new Map<HomeRankingPeriod, HomeRankingResponse>(),
}

/**
 * トップの「ランキング」タブ（ページを移らずにタブの中で出す）
 *
 * 選んだときに初めて読む。中身は全員同じなので /api/home-rankings が拠点のキャッシュから返す
 */
export function HomeRankingTabContent(props: {
  /** R18 のトップ（R18 の集計を出し、リンクを /r に） */
  isSensitive?: boolean
}) {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const loadedRankings = props.isSensitive
    ? loadedRankingsByRating.r18
    : loadedRankingsByRating.all
  const rankingsPath = props.isSensitive ? "/r/rankings" : "/rankings"
  const [period, setPeriod] = useState<HomeRankingPeriod>("daily")
  const [rankings, setRankings] = useState(() => new Map(loadedRankings))
  const [failedPeriod, setFailedPeriod] = useState<HomeRankingPeriod | null>(
    null,
  )
  const ranking = rankings.get(period)

  useEffect(() => {
    if (loadedRankings.has(period)) return
    let isCancelled = false
    setFailedPeriod(null)
    fetch(
      `/api/home-rankings?period=${period}${props.isSensitive ? "&sensitive=1" : ""}`,
    )
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status))
        return (await response.json()) as HomeRankingResponse
      })
      .then((data) => {
        loadedRankings.set(period, data)
        if (!isCancelled) setRankings(new Map(loadedRankings))
      })
      .catch(() => {
        if (!isCancelled) setFailedPeriod(period)
      })
    return () => {
      isCancelled = true
    }
  }, [period, loadedRankings, props.isSensitive])

  const labels: Record<HomeRankingPeriod, string> = {
    daily: tl`デイリー`,
    weekly: tl`ウィークリー`,
    monthly: tl`マンスリー`,
  }

  const periodTitle = (ranking: HomeRankingResponse) => {
    const { year, month, day, weekIndex } = ranking
    if (day !== undefined) {
      return toCalendarDateText(locale, { month, day })
    }
    if (weekIndex !== undefined) {
      const monthText = toCalendarDateText(locale, { month })
      return tl`${monthText} 第${weekIndex}週`
    }
    return tl`${year}年${month}月`
  }

  const periodLabel =
    i18n.locale === DEFAULT_LOCALE
      ? labels[period]
      : labels[period].toLowerCase()

  return (
    <section
      aria-label={tl`ランキング`}
      className="fade-in-0 animate-in space-y-4 pb-6 duration-200"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFE08A] to-[#E2A21B]"
          >
            <CrownIcon className="size-5 fill-white/40 text-white" />
          </span>
          <div className="min-w-0">
            <h2 className="font-black text-lg leading-tight">
              {tl`ランキング`}
            </h2>
            <p className="truncate font-bold text-muted-foreground text-xs">
              {ranking ? periodTitle(ranking) : " "}
            </p>
          </div>
        </div>
        <Link
          to={ranking?.href ?? rankingsPath}
          className="inline-flex shrink-0 items-center gap-0.5 font-bold text-clear-bright-blue text-sm hover:opacity-80"
        >
          {tl({ message: `もっと見る`, context: "See all" })}
          <ChevronRightIcon className="size-4" />
        </Link>
      </div>

      <div className={appPillRowClassName} role="tablist">
        {PERIODS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={period === value}
            onClick={() => setPeriod(value)}
            className={cn(
              appPillTabClassName(period === value),
              "flex-1 sm:flex-none",
            )}
          >
            {labels[value]}
          </button>
        ))}
      </div>

      {ranking ? (
        ranking.items.length > 0 ? (
          <div className="space-y-4">
            <RankingPodium items={ranking.items} />
            <RankingList items={ranking.items.slice(3)} startRank={4} />
            <Link
              to={ranking.href}
              className="flex h-12 items-center justify-center gap-1 rounded-2xl bg-muted font-bold text-sm transition-colors hover:bg-muted/70"
            >
              {tl`${periodLabel}ランキングを 200 位まで見る`}
              <ChevronRightIcon className="size-4" />
            </Link>
          </div>
        ) : (
          <p className="py-16 text-center text-muted-foreground text-sm">
            {tl`この期間のランキングはまだありません`}
          </p>
        )
      ) : failedPeriod === period ? (
        <div className="space-y-3 py-12 text-center">
          <p className="text-muted-foreground text-sm">
            {tl`読み込みに失敗しました`}
          </p>
          <Link
            to={rankingsPath}
            className="font-bold text-clear-bright-blue text-sm"
          >
            {tl`ランキングのページを開く`}
          </Link>
        </div>
      ) : (
        <HomeRankingSkeleton />
      )}
    </section>
  )
}

function HomeRankingSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="mx-auto grid max-w-3xl grid-cols-3 items-end gap-2.5 md:gap-6">
        <Skeleton className="aspect-[5/6] w-full rounded-2xl" />
        <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
        <Skeleton className="aspect-square w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: 並びが変わらない仮の枠
          <Skeleton key={index} className="h-24 rounded-2xl lg:h-72" />
        ))}
      </div>
    </div>
  )
}
