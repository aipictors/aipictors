/**
 * スタンプの詳細ページで「今このページのスタンプを追加した」かどうか。
 * 同じ作者の別のスタンプへ移っても画面の部品は使い回されるので、追加した ID で持ち、別のスタンプでは「追加済み」にしない
 */
export function isStickerAdded(
  addedStickerId: string | null,
  currentStickerId: string,
): boolean {
  return addedStickerId !== null && addedStickerId === currentStickerId
}
