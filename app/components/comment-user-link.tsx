import type { ReactNode } from "react"
import { Link } from "~/lib/app/locale-router"

type Props = {
  userId: string | null | undefined
  /** 退会済みの人はユーザーページが無いので、リンクにせずそのまま出す */
  isWithdrawn?: boolean | null
  className?: string
  children: ReactNode
}

/**
 * コメントの投稿者の名前・アイコンをユーザーページへのリンクにする
 */
export function CommentUserLink(props: Props) {
  if (props.isWithdrawn || !props.userId) {
    return <span className={props.className}>{props.children}</span>
  }

  return (
    <Link className={props.className} to={`/users/${props.userId}`}>
      {props.children}
    </Link>
  )
}
