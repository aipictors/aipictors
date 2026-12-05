/**
 * お問い合わせの画面で、会話の最新までスクロールしてよいか
 * 通知から運営のメッセージ（?letter=）を開いたときは、上にあるそのメッセージが見えなくならないよう、
 * 利用者が何か送るまでは会話の最後へ動かさない
 */
export function shouldScrollToLatestMessage(props: {
  focusedLetterId: string | null
  hasSentMessage: boolean
}): boolean {
  return props.focusedLetterId === null || props.hasSentMessage
}
