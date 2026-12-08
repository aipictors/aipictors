/**
 * 生成画面に戻ったときに残高を読み直す間隔の下限（タブの切り替えを繰り返しても読みすぎない。
 * /api/coins/summary は付与・失効の確認で書き込みもするので重い）
 */
export const coinSummaryRefocusMinIntervalMs = 15_000

/**
 * 画面に戻ったときに読み直すか（前に読んでから一定時間たっていれば読む）
 */
export const shouldRefreshCoinSummaryOnFocus = (props: {
  now: number
  lastLoadedAt: number
}) => props.now - props.lastLoadedAt >= coinSummaryRefocusMinIntervalMs

/**
 * 次に日付が変わる時刻（日本時間 0:00、毎日分の失効・付与のあと）までのミリ秒。
 * サーバーの失効は 0:00 すぎに走るので、少しあけて読む
 */
export const msUntilNextJstDayChange = (now: number, delayMs = 30_000) => {
  const jstOffsetMs = 9 * 60 * 60 * 1000
  const dayMs = 24 * 60 * 60 * 1000
  const jstNow = now + jstOffsetMs
  const nextJstMidnight = Math.floor(jstNow / dayMs) * dayMs + dayMs
  return nextJstMidnight - jstNow + delayMs
}
