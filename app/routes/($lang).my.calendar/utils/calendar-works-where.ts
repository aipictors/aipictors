/**
 * カレンダーに入れられる自分の作品の条件（全年齢・R15 の画像の作品。投稿から 24 時間以内のものも含める）
 */
export function calendarWorksWhere(userId: string) {
  return {
    userId,
    ratings: ["G" as const, "R15" as const],
    workTypes: ["WORK" as const],
    // 省略すると API は投稿から 24 時間より前の作品だけ返す
    isNowCreatedAt: true,
  }
}
