/**
 * まとめて保護するボタンで、何をどれだけ変えるかを決める
 * - 選んだものが全部保護済みなら「保護を外す」（全部が対象）
 * - そうでなければ「保護する」。まだ保護していないものを、上限まで（選んだ順に）。入りきらない分は skippedCount
 */
export const planProtectAction = (props: {
  selectedIds: string[]
  protectedIds: string[]
  protectedCount: number
  maxCount: number
}) => {
  const protectedSet = new Set(props.protectedIds)
  const unprotected = props.selectedIds.filter((id) => !protectedSet.has(id))
  if (props.selectedIds.length > 0 && unprotected.length === 0) {
    return {
      mode: "unprotect" as const,
      targetIds: props.selectedIds,
      skippedCount: 0,
    }
  }
  const remaining = Math.max(0, props.maxCount - props.protectedCount)
  const targetIds = unprotected.slice(0, remaining)
  return {
    mode: "protect" as const,
    targetIds,
    skippedCount: unprotected.length - targetIds.length,
  }
}
