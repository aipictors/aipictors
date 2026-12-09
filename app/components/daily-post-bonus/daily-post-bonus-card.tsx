import { useLingui } from "@lingui/react/macro"
import { CheckCircle2Icon, ClockIcon, GiftIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { useDailyPostBonus } from "~/hooks/use-daily-post-bonus"
import { cn } from "~/lib/utils"

type Props = {
  /** 投稿完了の画面など、投稿へのリンクを出さないとき */
  hideLink?: boolean
  /** 公開で投稿した直後（読み取りの反映が遅れて「未達成」と出ないよう、確認中として出す） */
  justPosted?: boolean
  /** 値が変わると状態を読み直す（投稿の直後は確認待ちになる） */
  reloadKey?: number
  className?: string
}

/**
 * 「今日の投稿ボーナス 達成 / 確認中 / 未達成・連続N日」
 * 付与は投稿から 1 時間たっても公開のままの作品だけ（aipictors-api の cron）。止めている間は何も出さない
 */
export function DailyPostBonusCard(props: Props) {
  const { t } = useLingui()
  const status = useDailyPostBonus(props.reloadKey)

  if (status === null) return null

  const state =
    props.justPosted === true && status.state === "none"
      ? "pending"
      : status.state
  const streak = status.streak
  const holdMinutes = status.holdMinutes
  const coins = status.coins
  const streakBonusCoins = status.streakBonusCoins
  const streakDays = status.streakDays
  const daysLeft = status.daysToStreakBonus

  return (
    <div
      className={cn(
        "rounded-md border p-3 text-sm",
        state === "achieved"
          ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40"
          : "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40",
        props.className,
      )}
    >
      <div className="flex items-center gap-2 font-bold">
        {state === "achieved" && (
          <CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" />
        )}
        {state === "pending" && (
          <ClockIcon className="size-4 shrink-0 text-amber-600" />
        )}
        {state === "none" && (
          <GiftIcon className="size-4 shrink-0 text-amber-600" />
        )}
        <span>
          {state === "achieved"
            ? t`今日の投稿ボーナス: 達成`
            : state === "pending"
              ? t`今日の投稿ボーナス: 確認中`
              : t`今日の投稿ボーナス: 未達成`}
        </span>
        <span className="ml-auto text-xs font-normal opacity-80">
          {t`連続${streak}日`}
        </span>
      </div>
      <p className="mt-1 opacity-80">
        {state === "achieved"
          ? t`フリーコイン${coins}枚を受け取りました。`
          : state === "pending"
            ? t`投稿から${holdMinutes}分たっても公開のままなら、フリーコイン${coins}枚が届きます。`
            : t`今日はじめての公開投稿で、フリーコイン${coins}枚がもらえます。`}
        {t`${streakDays}日続けると、さらに${streakBonusCoins}枚（あと${daysLeft}日）。`}
      </p>
      {state === "none" && props.hideLink !== true && (
        <Link
          to="/new/image"
          className="mt-2 inline-flex min-h-6 items-center text-xs font-bold underline"
        >
          {t`作品を投稿する`}
        </Link>
      )}
    </div>
  )
}
