/**
 * 開いたままの通知の履歴に、あとから届いた通知を先頭へ足す。
 * 先頭の 1 ページを取り直した結果（新しい順）のうち、まだ一覧にないものだけを返す。
 * 返した件数だけ後ろの位置がずれるので、呼び出し側は続きを読む位置（offset）もその件数だけ進める。
 */
export const pickNewNotifications = <T extends { id: string }>(
  current: readonly T[],
  fetched: readonly T[],
): T[] => {
  const known = new Set(current.map((item) => item.id))
  return fetched.filter((item) => !known.has(item.id))
}
