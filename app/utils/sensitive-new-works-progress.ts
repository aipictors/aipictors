const PROGRESS_KEY = "r18NewWorksProgress"

export type SensitiveNewWorksProgress = {
  /** 最後に見たページ（0 始まり） */
  page: number
  /** 最後に見た時刻（ミリ秒） */
  at: number
}

export function readSensitiveNewWorksProgress(): SensitiveNewWorksProgress | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (raw === null) return null
    const parsed = JSON.parse(raw)
    if (
      typeof parsed?.page !== "number" ||
      typeof parsed?.at !== "number" ||
      parsed.page < 0
    ) {
      return null
    }
    return { page: parsed.page, at: parsed.at }
  } catch {
    return null
  }
}

export function writeSensitiveNewWorksProgress(
  progress: SensitiveNewWorksProgress,
): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // 保存できなくても一覧は使える
  }
  applyContinueBannerReserve(progress)
}

/** これより前に見ていれば、R18 の新着はまず増えている（「前回から N 件の新着」の帯が出る）とみなす */
export const CONTINUE_BANNER_LIKELY_AFTER_MS = 30 * 60 * 1000

/**
 * 「前回の続きから」の帯（sensitive-continue-banner.tsx）が出そうか。
 * 帯は表示のあとに読み込んでから差し込まれ、下のタブ・一覧が押し下げられていた（R18 トップのスマホで戻ったときの CLS）。
 * 出そうなときは描画前から帯の場所を取っておく
 */
export function isContinueBannerLikely(
  progress: SensitiveNewWorksProgress | null,
  now: number,
): boolean {
  if (progress === null) return false
  return (
    progress.page > 0 || now - progress.at > CONTINUE_BANNER_LIKELY_AFTER_MS
  )
}

/** head に置く: isContinueBannerLikely と同じ判定で html に data-aip-r-continue を付ける（app/theme.css が帯の場所を取る） */
export const CONTINUE_BANNER_INLINE_SCRIPT = `try{var p=JSON.parse(localStorage.getItem("${PROGRESS_KEY}")||"null");if(p&&typeof p.page==="number"&&typeof p.at==="number"&&p.page>=0&&(p.page>0||Date.now()-p.at>${30 * 60 * 1000}))document.documentElement.dataset.aipRContinue="1"}catch(e){}`

/** 位置を書いたら html の印も合わせる（同じタブの中で /r に戻ったときのため） */
function applyContinueBannerReserve(progress: SensitiveNewWorksProgress) {
  if (typeof document === "undefined") return
  if (isContinueBannerLikely(progress, Date.now())) {
    document.documentElement.dataset.aipRContinue = "1"
  } else {
    delete document.documentElement.dataset.aipRContinue
  }
}

/**
 * 前回の位置に戻るページ
 * 新着が増えると前回の作品は後ろへずれるので、増えた分のページを足す
 */
export function toResumePage(
  page: number,
  newCount: number,
  perPage: number,
): number {
  return page + Math.floor(newCount / perPage)
}
