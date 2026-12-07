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
        // 前後の作品のカードと見分けやすいように、薄い青の地と太めの枠にする（Discord の要望）
        "flex w-full items-center justify-center gap-2 rounded-xl border-2 border-sky-400 bg-sky-500/10 px-3 py-3 font-semibold text-sky-700 text-sm transition-colors hover:bg-sky-500/20 dark:border-sky-500 dark:text-sky-300",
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
