import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon, SparklesIcon, TrophyIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { trackGrowthEvent } from "~/utils/track-growth-event"

/**
 * ホームの、ランキングとプランへの大きな入口（アプリのホームと同じ 2 つ並び）。
 * 全年齢のホームでは、その下にスペシャル枠ガチャの細いバナー
 */
export function HomeQuickLinks(props: {
  /** R18 のトップ（ランキングを /r に） */
  isSensitive?: boolean
}) {
  const { t } = useLingui()

  return (
    <nav
      aria-label={t`ランキングとプラン`}
      className="grid grid-cols-2 gap-2.5"
    >
      <Link
        to={props.isSensitive ? "/r/rankings" : "/rankings"}
        className="flex h-[52px] items-center gap-2 rounded-2xl bg-amber-500/10 px-3.5 font-extrabold text-sm transition-transform active:scale-[0.97] motion-reduce:transition-none dark:bg-amber-500/20"
      >
        <TrophyIcon className="size-5 shrink-0 text-amber-500" />
        <span className="min-w-0 flex-1 truncate">
          {t({ message: `ランキング`, context: "Ranking" })}
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      <Link
        to="/plus"
        onClick={() => trackGrowthEvent("plus_nav_click", "home_quick_link")}
        className="flex h-[52px] items-center gap-2 rounded-2xl bg-violet-500/10 px-3.5 font-extrabold text-sm transition-transform active:scale-[0.97] motion-reduce:transition-none dark:bg-violet-500/20"
      >
        <SparklesIcon className="size-5 shrink-0 text-violet-500" />
        <span className="min-w-0 flex-1 truncate">
          {t({ message: `プラン`, context: "Plans" })}
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </Link>
      {!props.isSensitive && (
        <Link
          to="/gacha"
          onClick={() => trackGrowthEvent("gacha_nav_click", "home_quick_link")}
          className="group relative col-span-2 flex h-[88px] items-center overflow-hidden rounded-2xl bg-linear-to-r from-[#3b1670] to-[#2a0f4f] transition-transform active:scale-[0.98] motion-reduce:transition-none md:h-[112px]"
        >
          {/* 絵は切らずに左に置く（横長の絵を細い帯に敷き詰めると顔しか見えなかった）。右の白っぽい部分は外して、帯の色へなじませる */}
          <span
            className="relative h-full shrink-0 overflow-hidden"
            style={{ aspectRatio: "600 / 340" }}
          >
            <img
              src="/images/gacha/special-gacha-banner.sm.webp"
              alt=""
              loading="lazy"
              width={800}
              height={340}
              className="h-full w-auto max-w-none"
            />
            <span className="absolute inset-y-0 right-0 w-1/4 bg-linear-to-r from-transparent to-[#3b1670]" />
          </span>
          <span className="relative ml-auto flex min-w-0 flex-col items-end pr-3.5 pl-2 text-right text-white">
            <span className="font-black text-sm drop-shadow md:text-base">
              {t({
                message: `スペシャル枠ガチャ`,
                context: "Special Frame Gacha",
              })}
            </span>
            <span className="font-bold text-[11px] text-amber-200 md:text-xs">
              {t`毎日 1 回目はお得・10 連は SR 以上確定`}
            </span>
          </span>
          <ChevronRightIcon className="relative mr-2 size-4 shrink-0 text-white/80" />
        </Link>
      )}
    </nav>
  )
}
