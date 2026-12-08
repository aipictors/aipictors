import { useLingui } from "@lingui/react/macro"
import { LockKeyholeIcon, StickyNoteIcon } from "lucide-react"
import { cn } from "~/lib/utils"

type Props = {
  /** サムネイルが小さいときはアイコンだけ */
  isCompact: boolean
  /** メモを付けているときはメモの印も出す */
  hasMemo?: boolean
}

/**
 * 生成履歴の「保護済み」の印（保存期間を過ぎても消えない画像）。右下に出す（左下は星・投稿済み、右上は削除・選択）
 */
export function GenerationProtectedBadge(props: Props) {
  const { t } = useLingui()
  const label = t`保護済み`

  return (
    <span
      title={t`保護した画像です。保存期間を過ぎても消えません`}
      aria-label={label}
      className={cn(
        "pointer-events-none absolute right-1 bottom-1 z-10 flex items-center gap-1 rounded-full bg-sky-600/90 font-medium text-white shadow ring-1 ring-white/40",
        props.isCompact ? "p-1" : "px-1.5 py-0.5 text-[11px] leading-4",
      )}
    >
      <LockKeyholeIcon className="size-3 shrink-0" />
      {!props.isCompact && label}
      {props.hasMemo && (
        <StickyNoteIcon aria-label={t`メモあり`} className="size-3 shrink-0" />
      )}
    </span>
  )
}
