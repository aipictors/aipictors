import { useLingui } from "@lingui/react/macro"
import { ClockIcon, CrownIcon, LockIcon } from "lucide-react"
import { toast } from "sonner"
import { useLocale } from "~/hooks/use-locale"
import { cn } from "~/lib/utils"
import { openGenerationPlanUpgrade } from "~/routes/($lang).generation._index/utils/generation-plan-upgrade-store"
import {
  type PaidRetentionPlan,
  toRetentionExpiresAt,
  toRetentionPlanLabel,
} from "~/routes/($lang).generation._index/utils/generation-retention"
import { toTrialDateText } from "~/utils/to-trial-date-text"
import { trackGrowthEvent } from "~/utils/track-growth-event"

type RetentionUpgradeProps = {
  /** 生成した日時（秒） */
  completedAt: number
  /** 今のプラン（無料なら null） */
  currentPlan: string | null | undefined
  /** この画像を残せるいちばん安いプラン（null はどのプランでも延びない） */
  restorePlan: PaidRetentionPlan | null
}

/**
 * 保存期限の印を押したとき、この画像を残せるプランだけを並べて案内する（そのまま決済・プラン変更へ進める）
 * 以前はプランのページへ移るだけで、どのプランが要るか分からなかった。
 * 6 か月より古い画像のためにライトに入り、入っても印が消えない人がいた
 */
function useRetentionUpgrade(props: RetentionUpgradeProps) {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const plan = props.restorePlan
  const planLabel = plan ? toRetentionPlanLabel(plan, i18n) : null
  const title = planLabel
    ? tl`この画像を残すには${planLabel}プランが必要です`
    : tl`保護すると消えません`

  const toExpiresDate = (target: string | null | undefined) =>
    toTrialDateText(toRetentionExpiresAt(props.completedAt, target), locale)

  const toPlanNote = (target: PaidRetentionPlan) => {
    const date = toExpiresDate(target)
    return tl`この画像は${date}まで残ります`
  }

  const open = (source: "expiring" | "expired") => {
    trackGrowthEvent("retention_click", source)
    if (plan === null) {
      toast(title)
      return
    }
    const date = toExpiresDate(props.currentPlan)
    openGenerationPlanUpgrade({
      requiredPlan: plan,
      requiredPlanLabel: tl`これで残せます`,
      title,
      description: tl`保存期限は${date}です。過ぎても30日間はグレーで残り、そのあいだに必要なプランに入れば戻ります。「保護」した画像は、今のプランのままでも消えません。`,
      planNotes: {
        LITE: toPlanNote("LITE"),
        STANDARD: toPlanNote("STANDARD"),
        PREMIUM: toPlanNote("PREMIUM"),
      },
      source: `retention_${source}`,
    })
  }

  return { title, planLabel, open }
}

/**
 * 保存期限が近い画像の右上に出す「あと◯日」（左上は保存、左下は評価・投稿済みの印）
 */
export function GenerationRetentionExpiringChip(
  props: RetentionUpgradeProps & {
    daysLeft: number
    isCompact: boolean
  },
) {
  const { t } = useLingui()
  const upgrade = useRetentionUpgrade(props)
  return (
    <button
      type="button"
      onClick={() => upgrade.open("expiring")}
      title={upgrade.title}
      className={cn(
        "absolute top-1 right-1 z-10 flex items-center gap-0.5 rounded-full bg-amber-500/90 font-bold text-white shadow-sm backdrop-blur-sm",
        props.isCompact
          ? "px-1 py-0.5 text-[9px]"
          : "px-1.5 py-0.5 text-[10px]",
      )}
    >
      <ClockIcon className={props.isCompact ? "size-2.5" : "size-3"} />
      {t`あと${props.daysLeft}日`}
    </button>
  )
}

/**
 * 保存期限を過ぎた画像に重ねる表示。画像はグレーにして、プランで戻せることを案内する
 */
export function GenerationRetentionExpiredOverlay(
  props: RetentionUpgradeProps & {
    /** 画像を消すまでの日数（0 はもう消す時期を過ぎている） */
    daysLeft: number
    isCompact: boolean
    /** 下の履歴を押せるようにする（選択中や、プランで戻せないもの）。このときは案内だけ出す */
    isEditMode: boolean
  },
) {
  const { t: tl } = useLingui()
  const upgrade = useRetentionUpgrade(props)
  const { planLabel } = upgrade

  return (
    <div
      className={cn(
        "@container/expired absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 rounded-md bg-black/45 p-1.5 text-center text-white",
        props.isEditMode && "pointer-events-none",
      )}
    >
      <span className="flex items-center gap-1 font-bold text-[11px] leading-tight">
        <LockIcon className="size-3.5 shrink-0" />
        {tl`保存期限切れ`}
      </span>
      {!props.isCompact && (
        <span className="text-[10px] leading-tight opacity-90">
          {props.daysLeft > 0
            ? tl`あと${props.daysLeft}日で画像を削除`
            : tl`まもなく画像を削除`}
        </span>
      )}
      {!props.isEditMode && planLabel && (
        <button
          type="button"
          onClick={() => upgrade.open("expired")}
          title={upgrade.title}
          className={cn(
            "mt-0.5 flex max-w-full items-center gap-1 whitespace-nowrap rounded-full bg-linear-to-r from-amber-400 to-pink-500 font-bold text-white shadow-md transition-transform active:scale-95",
            props.isCompact
              ? "px-2 py-0.5 text-[10px]"
              : "px-2.5 py-1 text-[10px]",
          )}
        >
          <CrownIcon className="size-3 shrink-0" />
          {props.isCompact ? (
            tl`復活`
          ) : (
            <>
              {/* スマホの 3 列などプラン名まで入らない幅では短く出す（押せば必要なプランが出る） */}
              <span className="@max-[9rem]/expired:hidden min-w-0 truncate">
                {tl`${planLabel}で復活`}
              </span>
              <span className="@min-[9rem]/expired:hidden">{tl`復活`}</span>
            </>
          )}
        </button>
      )}
      {!planLabel && !props.isCompact && (
        <span className="text-[10px] leading-tight opacity-90">
          {tl`保護すると消えません`}
        </span>
      )}
    </div>
  )
}
