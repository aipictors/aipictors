/**
 * クリスマスのトップ（雪・Merry Christmas の演出・クリスマス作品の棚）
 * 日本時間の 2026/12/25 の 1 日だけ。`?xmas=1` を付けると期間外でも見られる（確認用）
 */
export const CHRISTMAS = {
  id: "christmas-2026",
  // 日本時間の 2026/12/25 0:00 〜 2026/12/26 0:00
  startAt: Date.UTC(2026, 11, 24, 15),
  endAt: Date.UTC(2026, 11, 25, 15),
  /** 棚に並べる作品を探す言葉（タイトル・タグ） */
  searchWord: "クリスマス",
  tagPath: `/tags/${encodeURIComponent("クリスマス")}`,
} as const

export const CHRISTMAS_PREVIEW_PARAM = "xmas"

export const isChristmasActive = (now = Date.now()) =>
  now >= CHRISTMAS.startAt && now < CHRISTMAS.endAt

/** 期間中か、確認用の `?xmas=1` が付いている */
export const isChristmasShown = (url: URL | string, now = Date.now()) => {
  if (isChristmasActive(now)) return true
  const params =
    typeof url === "string" ? new URL(url).searchParams : url.searchParams
  return params.get(CHRISTMAS_PREVIEW_PARAM) === "1"
}
