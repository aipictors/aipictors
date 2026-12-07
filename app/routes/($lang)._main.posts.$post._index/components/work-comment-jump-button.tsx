import { useLingui } from "@lingui/react/macro"
import { MessageCircleIcon } from "lucide-react"
import { cn } from "~/lib/utils"

/** コメント欄の囲みの id（作品ページの WorkCommentList の外側に付ける） */
export const WORK_COMMENTS_ELEMENT_ID = "work-comments"

/**
 * コメントのボタンの文言の種類（件数がまだ分からないときは「コメント」だけ）
 */
export const workCommentJumpLabelKind = (
  commentCount: number | null,
): "loading" | "write" | "view" => {
  if (commentCount === null) return "loading"
  return commentCount === 0 ? "write" : "view"
}

type Props = {
  /** 読み込み中は null */
  commentCount: number | null
  className?: string
}

/**
 * 作品のすぐ下に出す、コメント欄へ移るボタン。
 * コメント欄は作者の他の作品の一覧の下にあり、作品の多い作者だと見つけにくいので、ここから移れるようにする。
 * 押すとコメント欄までスクロールし、入力欄にフォーカスする（ログインしていない・書けないときはスクロールだけ）
 */
export function WorkCommentJumpButton(props: Props) {
  const { t } = useLingui()
  const kind = workCommentJumpLabelKind(props.commentCount)

  const onClick = () => {
    const element = document.getElementById(WORK_COMMENTS_ELEMENT_ID)
    if (element === null) return
    element.scrollIntoView({ behavior: "smooth", block: "start" })
    const textarea = element.querySelector("textarea")
    if (textarea !== null && !textarea.disabled) {
      textarea.focus({ preventScroll: true })
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-xl border bg-card px-3 py-2.5 font-medium text-sm transition-colors hover:bg-muted",
        props.className,
      )}
    >
      <MessageCircleIcon className="size-4 shrink-0" aria-hidden={true} />
      {kind === "write"
        ? t`コメントを書く`
        : kind === "view"
          ? t`コメント（${props.commentCount}件）を見る・書く`
          : t`コメント`}
    </button>
  )
}
