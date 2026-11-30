/**
 * サブスク（ライト以上）だった人を覚えておく（app/components/ads/ad-slot.tsx の useAdVisibility）
 * プランの取得が一時的に失敗したときと、描画前の広告枠の扱いに使う
 */
export const AD_FREE_STORAGE_KEY = "aipictors-ad-free-until"

/**
 * サーバーはプランが分からないので、広告・DLsite・プランの案内の枠を出して描画し、
 * プランが届いてから消していた（サブスクの人の作品ページ PC の右の列が上へずれる CLS）。
 * 描画前に html の data-aip-ad-free に印を付け、app/theme.css で .aip-ad-free-hide を先に隠す
 */
export const AD_FREE_INLINE_SCRIPT = `try{if(Number(localStorage.getItem("${AD_FREE_STORAGE_KEY}"))>Date.now())document.documentElement.dataset.aipAdFree="1"}catch(e){}`
