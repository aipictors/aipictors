import type { I18n } from "@lingui/core"
import { msg, plural } from "@lingui/core/macro"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { getPlanSpec } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
/**
 * 生成画像の保存期間（aipictors-api の src/lib/generation-retention.ts と同じ値）
 *
 * 期限を過ぎた画像はすぐには消さず、GRACE_DAYS のあいだ残す（履歴ではグレーにして、プランで戻せると案内する）。
 * そのあと画像だけを消し、生成情報（プロンプトや設定）は履歴に残す。
 * 期限は今のプランで決まるので、上のプランに入ればその期間の画像は戻る。保護した画像は消えない
 */

export type RetentionPlan = "FREE" | "LITE" | "STANDARD" | "PREMIUM"

export type PaidRetentionPlan = Exclude<RetentionPlan, "FREE">

export const RETENTION_DAYS: Record<RetentionPlan, number> = {
  FREE: 90,
  LITE: 180,
  STANDARD: 365,
  PREMIUM: 730,
}

/** 期限を過ぎてから画像を消すまで */
export const RETENTION_GRACE_DAYS = 30

/** 期限が近いことを知らせ始める日数 */
export const RETENTION_WARN_DAYS = 14

/** 保存期間で消し始める日（2027/01/01 00:00 JST、秒） */
export const RETENTION_ENFORCE_FROM = Date.parse("2026-12-31T15:00:00Z") / 1000

const DAY_SECONDS = 86400

const PLANS: RetentionPlan[] = ["FREE", "LITE", "STANDARD", "PREMIUM"]

export type RetentionState =
  /** まだ余裕がある（保護したものもここ） */
  | { kind: "kept" }
  /** もうすぐ期限 */
  | {
      kind: "expiring"
      daysLeft: number
      restorePlan: PaidRetentionPlan | null
    }
  /** 期限切れ。画像はまだ残っていて、プランで戻せる */
  | { kind: "expired"; daysLeft: number; restorePlan: PaidRetentionPlan | null }
  /** 画像を消す時期を過ぎた（生成情報だけ残る。片付けが済むまでは画像がまだ見えることがある） */
  | { kind: "deleted"; restorePlan: PaidRetentionPlan | null }

const toPlan = (plan: string | null | undefined): RetentionPlan =>
  PLANS.includes(plan as RetentionPlan) ? (plan as RetentionPlan) : "FREE"

/**
 * この画像を期限内に戻せるいちばん安いプラン（今より上のものだけ）
 * 入ってもすぐまた期限が来るプランは、ほかにないときだけ返す（入ったのに「あと◯日」が残ってしまう）
 */
export function toRestorePlan(
  ageSeconds: number,
  plan: string | null | undefined,
): PaidRetentionPlan | null {
  const current = PLANS.indexOf(toPlan(plan))
  const candidates = PLANS.slice(current + 1).filter(
    (candidate): candidate is PaidRetentionPlan =>
      candidate !== "FREE" &&
      RETENTION_DAYS[candidate] * DAY_SECONDS > ageSeconds,
  )
  return (
    candidates.find(
      (candidate) =>
        (RETENTION_DAYS[candidate] - RETENTION_WARN_DAYS) * DAY_SECONDS >=
        ageSeconds,
    ) ??
    candidates[0] ??
    null
  )
}

/** そのプランでの、この画像の保存期限（秒）。消し始める日より前に期限が来るものは、その日を期限にする */
export function toRetentionExpiresAt(
  completedAt: number,
  plan: string | null | undefined,
): number {
  return Math.max(
    completedAt + RETENTION_DAYS[toPlan(plan)] * DAY_SECONDS,
    RETENTION_ENFORCE_FROM,
  )
}

export function toRetentionState(props: {
  /** 生成した日時（秒） */
  completedAt: number | null | undefined
  isProtected: boolean | null | undefined
  plan: string | null | undefined
  nowSeconds: number
}): RetentionState {
  if (props.isProtected || !props.completedAt) return { kind: "kept" }
  const plan = toPlan(props.plan)
  const expiresAt = toRetentionExpiresAt(props.completedAt, plan)
  const deleteAt = expiresAt + RETENTION_GRACE_DAYS * DAY_SECONDS
  const restorePlan = toRestorePlan(props.nowSeconds - props.completedAt, plan)
  if (props.nowSeconds >= deleteAt) return { kind: "deleted", restorePlan }
  if (props.nowSeconds >= expiresAt) {
    return {
      kind: "expired",
      daysLeft: Math.max(
        1,
        Math.ceil((deleteAt - props.nowSeconds) / DAY_SECONDS),
      ),
      restorePlan,
    }
  }
  const daysLeft = Math.ceil((expiresAt - props.nowSeconds) / DAY_SECONDS)
  if (daysLeft <= RETENTION_WARN_DAYS) {
    return {
      kind: "expiring",
      daysLeft,
      restorePlan: toRestorePlan(
        props.nowSeconds - props.completedAt + daysLeft * DAY_SECONDS,
        plan,
      ),
    }
  }
  return { kind: "kept" }
}

/**
 * 画像がなく生成情報だけが残っている履歴か（保存期間を過ぎて画像を消したもの）。
 * できあがったのに画像がないそのほかの履歴は、今まで通り一覧に出さない
 */
export function isInfoOnlyHistory(
  task: {
    status?: string | null
    imageUrl?: string | null
    completedAt?: number | null
    isProtected?: boolean | null
  },
  plan: string | null | undefined,
  nowSeconds: number,
): boolean {
  return (
    task.status === "DONE" &&
    !task.imageUrl &&
    toRetentionState({
      completedAt: task.completedAt,
      isProtected: task.isProtected,
      plan,
      nowSeconds,
    }).kind === "deleted"
  )
}

/**
 * 保存期限切れで、上のプランに入るまで画像を使えない履歴の nanoid（まとめてダウンロード・投稿から外す）
 */
export function toRetentionLockedTaskIds(
  tasks: readonly {
    nanoid?: string | null
    status?: string | null
    completedAt?: number | null
    isProtected?: boolean | null
  }[],
  plan: string | null | undefined,
  nowSeconds: number,
): string[] {
  return tasks.flatMap((task) => {
    if (!task.nanoid || task.status !== "DONE") return []
    const state = toRetentionState({
      completedAt: task.completedAt,
      isProtected: task.isProtected,
      plan,
      nowSeconds,
    })
    const locked =
      (state.kind === "expired" || state.kind === "deleted") &&
      state.restorePlan !== null
    return locked ? [task.nanoid] : []
  })
}

export function toRetentionPlanLabel(plan: RetentionPlan, i18n: I18n): string {
  const spec = getPlanSpec(plan)
  return i18n.locale === DEFAULT_LOCALE ? spec.name : spec.enName
}

/** 保存期間の書き方（3か月・1年など） */
export function toRetentionPeriodLabel(
  plan: RetentionPlan,
  i18n: I18n,
): string {
  const months = Math.round(RETENTION_DAYS[plan] / 30.4)
  if (months % 12 === 0) {
    const years = months / 12
    return i18n._(msg`${plural(years, { other: `${years}年` })}`)
  }
  return i18n._(msg`${months}か月`)
}
