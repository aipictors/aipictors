/**
 * 作品ページのメイン画像の sizes（表示される幅の見込み）。
 *
 * パソコン（768px 以上）では、左のメニューと余白を除いた幅（画面幅 − 424px ほど）が上限で、
 * 高さは 72vh まで（スマホは 64vh まで）。横長の画像は幅で、縦長の画像は高さで大きさが決まる。
 * 以前は 60vw としていたが、1920px の画面では実際は 1300〜1500px ほどで表示されるため、
 * 小さい縮小版が選ばれて引き伸ばされ、横長の画像が粗く見えていた。
 *
 * 計算（100vw - 424px、72vh * 1.5 など）は書かず、vw と整数の vh だけにする。
 * Cloudflare の Early Hints（103）が Link ヘッダーの imagesizes を写すとき、
 * 計算の入った値は最初のカンマで切ってしまい、壊れた sizes（画面幅いっぱいとみなされる）になっていた。
 * 画面幅 − 424px は、1600px 以上は 80vw、それより狭いパソコンは 70vw で近づける（どちらも少し大きめ）
 *
 * スマホの幅は 88vw とする（実際は左右の余白を除いた 100vw − 16px ほど）。100vw だと画素密度 1.75 の端末
 * （PageSpeed Insights のモバイルの Moto G Power も）で 412 × 1.75 = 721px となり 800px 版（縦長で約 100KB）が選ばれ、
 * 640px 版（約 45KB）の倍を読んで LCP が 1 秒ほど遅れていた（必要な幅は 396 × 1.75 = 693px で 640px 版は 92%）。
 * 画素密度 2 以上の端末は 88vw でも今までどおり 800px・1280px 版になる
 */
const MOBILE_WIDTH = "88vw"
const PC_WIDE = "(min-width: 1600px)"
const PC = "(min-width: 768px)"

export const toWorkImageSizes = (aspectRatio: number | undefined): string => {
  if (!aspectRatio || !Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return `${PC_WIDE} 80vw, ${PC} 70vw, ${MOBILE_WIDTH}`
  }
  const pcHeight = `${Math.round(72 * aspectRatio)}vh`
  const mobileHeight = `${Math.round(64 * aspectRatio)}vh`
  return `${PC_WIDE} min(80vw, ${pcHeight}), ${PC} min(70vw, ${pcHeight}), min(${MOBILE_WIDTH}, ${mobileHeight})`
}

/**
 * 複数枚の作品で、画像ごとの大きさの手がかり（元の幅・縦横比）を返す。
 * 分かっているのはメイン画像（1 枚目）の値だけなので、2 枚目以降には使わない。
 * 以前は全部の画像に 1 枚目の値を使っていたので、1 枚目が縦長で後ろに横長の画像があると、
 * 横長の画像も縦長として小さい縮小版（元の幅も 1 枚目の幅まで）が選ばれ、粗く見えていた
 */
export const pickWorkImageSizeHint = <T>(
  url: string,
  imageURLs: string[],
  mainImageHint: T | undefined,
): T | undefined => (url === imageURLs[0] ? mainImageHint : undefined)

/**
 * 作品ページのメイン画像（1 枚の作品）の大きさのクラス。
 * 高さを h-full（親の高さの %）にすると、Safari では読み込み前（枠の高さだけ確保していたとき）の
 * 大きさのまま描き直されず、画像が帯のように小さく出たり幅 0 で消えたりした（更新すると戻る）。
 * 幅・高さは auto にして、上限（max-w・max-h）の中で縦横比のまま出す。
 * 高さの上限は外の枠（max-h-[64vh]・overflow-hidden）と同じ 64vh にする。パソコンで 72vh にすると
 * 枠からはみ出した下の部分が切れる
 */
export const WORK_MAIN_IMAGE_SIZE_CLASS_NAME =
  "h-auto w-auto max-w-full max-h-[64vh]"

/**
 * 作品ページのメイン画像（1 枚の作品）の幅。縦横比が分かるときは、枠（幅いっぱい・高さ 64vh）に
 * 収まる大きさまで広げる。w-auto のままだと元の画像より大きくならず、元が小さい画像
 * （266×400px など初期の作品）は枠の真ん中に小さく出ていた。
 * 幅だけ vh で決め、上限は今までどおり max-w-full・max-h-[64vh] に任せる（高さを % にしない）
 */
export const toWorkMainImageStyle = (
  aspectRatio: number | undefined,
): { width: string } | undefined => {
  if (!aspectRatio || !Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    return undefined
  }
  return { width: `${Math.round(64 * aspectRatio * 100) / 100}vh` }
}
