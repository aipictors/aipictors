import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  baseModelLabel,
  kindLabel,
  ratingLabel,
} from "~/lib/user-models/constants"
import type { UserModel } from "~/lib/user-models/types"
import { Layers3Icon } from "lucide-react"
import { cn } from "~/lib/utils"

type KindProps = {
  kind: UserModel["kind"]
  className?: string
}

export function UserModelKindBadge(props: KindProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 font-bold text-[10px] uppercase leading-none tracking-wide",
        props.kind === "LORA"
          ? "bg-violet-700 text-white"
          : "bg-sky-700 text-white",
        props.className,
      )}
    >
      {kindLabel(props.kind)}
    </span>
  )
}

type BaseProps = {
  baseModel: UserModel["baseModel"]
  className?: string
}

export function UserModelBaseBadge(props: BaseProps) {
  const { i18n } = useLingui()
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-black/55 px-1.5 py-0.5 font-medium text-[10px] text-white leading-none backdrop-blur-sm",
        props.className,
      )}
    >
      {baseModelLabel(props.baseModel, i18n)}
    </span>
  )
}

type RatingProps = {
  rating: UserModel["rating"]
  className?: string
}

export function UserModelRatingBadge(props: RatingProps) {
  if (props.rating === "G") return null
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 font-bold text-[10px] leading-none",
        props.rating === "R15"
          ? "bg-amber-500 text-white"
          : "bg-rose-600 text-white",
        props.className,
      )}
    >
      {ratingLabel(props.rating)}
    </span>
  )
}

type StatusProps = {
  status: UserModel["status"]
  /**
   * URL から取り込み中（UPLOADING のときの表示を変える）
   */
  isImporting?: boolean
  className?: string
}

const statusLabels: Record<UserModel["status"], MessageDescriptor> = {
  READY: msg`公開中`,
  UPLOADING: msg`アップロード未完了`,
  DISABLED: msg`無効`,
  DELETED: msg`削除済み`,
}

export function UserModelStatusBadge(props: StatusProps) {
  const { t, i18n } = useLingui()
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-[11px]",
        props.status === "READY" &&
          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        props.status === "UPLOADING" &&
          "bg-amber-500/10 text-amber-700 dark:text-amber-400",
        (props.status === "DISABLED" || props.status === "DELETED") &&
          "bg-destructive/10 text-destructive",
        props.className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          props.status === "READY" && "bg-emerald-500",
          props.status === "UPLOADING" && "bg-amber-500",
          (props.status === "DISABLED" || props.status === "DELETED") &&
            "bg-destructive",
        )}
      />
      {props.status === "UPLOADING" && props.isImporting
        ? t`取り込み中`
        : i18n._(statusLabels[props.status])}
    </span>
  )
}

/**
 * 非公開のモデル（本人だけが見える・使える）
 */
export function UserModelPrivateBadge(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2 py-0.5 font-medium text-[11px] text-slate-700 dark:text-slate-300",
        props.className,
      )}
    >
      {t`非公開`}
    </span>
  )
}

/**
 * 「3バージョン」の印（バージョンをまとめたモデルのカード）。まとまりの中の 1 つを個別に出す一覧（自分のモデル）では、バージョン名を出す
 */
export function UserModelVersionBadge(props: {
  model: Pick<UserModel, "versionCount" | "versionName" | "versionGroupId">
  className?: string
}) {
  const { t } = useLingui()
  const count = props.model.versionCount ?? 1
  const label =
    count > 1
      ? t`${count}バージョン`
      : props.model.versionGroupId
        ? props.model.versionName
        : null
  if (!label) return null
  return (
    <span
      data-testid="user-model-version-badge"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md bg-amber-600 px-1.5 py-0.5 font-bold text-[10px] text-white leading-none",
        props.className,
      )}
    >
      <Layers3Icon className="size-2.5" />
      {label}
    </span>
  )
}
