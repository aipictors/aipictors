/**
 * files.aipictors.com の画像を、表示サイズに縮小した版の URL にする。
 *
 * 縮小版は R2（image-variants）のカスタムドメイン variants.aipictors.com から直接配る
 * （Worker も Snippet も通らない。キャッシュルールでエッジに 1 年置く）。
 * まだ作られていない幅は 404 になるので、RESIZED_IMAGE_FALLBACK_SCRIPT が
 * 縮小の Worker（files.aipictors.com/_w/<幅>/<キー>、aipictors-cron の image-resize-worker）に切り替える。
 * Worker が作った縮小版は R2 に保存され、次からは variants.aipictors.com で見つかる。
 * アニメーション画像などは Worker が元の画像をそのまま返す。
 */

const RESIZABLE_ORIGIN = "https://files.aipictors.com/"

/** 縮小版の置き場所（R2 image-variants の公開ドメイン。キーは v2/<幅>/<元のキー>） */
export const RESIZED_IMAGE_ORIGIN = "https://variants.aipictors.com"

const VARIANT_PREFIX = `${RESIZED_IMAGE_ORIGIN}/v2/`

/**
 * 作品ページのメイン画像（LCP）の縮小版を、ページと同じドメインから配るときの場所。
 * worker-entry.ts が variants.aipictors.com の同じキーを取って返し、拠点に 1 年置く（Worker は最初の 1 回だけ動く）。
 * 別のドメインだと、HTML を読んだあとに DNS・TCP・TLS の接続を作り直す分だけ最初の画像が遅れていた
 * （スマホの PageSpeed Insights の LCP で 0.5 秒ほど）。同じドメインなら HTML と同じ接続で読む
 */
export const SAME_ORIGIN_VARIANT_PREFIX = "https://www.aipictors.com/v2/"

/**
 * assets.aipictors.com（静的な見本・モデルのサムネイル）の縮小版。
 * 画像は 512〜1024px のまま 32〜86px の枠に出していて、生成画面だけで 1.9MB 読んでいた。
 * 縮小版は scripts/make-asset-thumbs.sh が assets バケットの _t/<幅>/<元のキー> に置く。
 * まだ置いていないものは 404 になるので、RESIZED_IMAGE_FALLBACK_SCRIPT が元の画像に戻す
 */
const ASSET_ORIGIN = "https://assets.aipictors.com/"
const ASSET_THUMB_PREFIX = `${ASSET_ORIGIN}_t/`
const ASSET_THUMB_WIDTHS = [96, 240] as const

function toAssetThumbUrl(url: string, width: number): string {
  if (!url.startsWith(ASSET_ORIGIN)) return url
  const key = url.slice(ASSET_ORIGIN.length)
  if (!key.endsWith(".webp") || key.startsWith("_t/") || key.includes("?")) {
    return url
  }
  const w = ASSET_THUMB_WIDTHS.find((candidate) => candidate >= width)
  return w ? `${ASSET_THUMB_PREFIX}${w}/${key}` : url
}

/** 縮小版を作る Worker のルート */
const RESIZE_WORKER_PREFIX = `${RESIZABLE_ORIGIN}_w/`

/**
 * 使う幅（Worker 側の WIDTHS に含まれるもの）。
 * 種類が多いほど縮小の処理と R2 への保存が増えるので絞っている
 */
const RESIZED_IMAGE_WIDTHS = [96, 240, 480, 640, 800, 1280] as const

/**
 * 作品ページのメイン画像だけで使う大きい幅（Worker 側の WIDTHS に含まれるもの）。
 * パソコンで横長の画像を大きく出すと 1280px では足りず引き伸ばされて粗く見えるので、
 * 元画像の幅が分かっているときだけ、元画像より小さい幅を候補に足す
 */
const LARGE_RESIZED_IMAGE_WIDTHS = [1920, 2560] as const

/**
 * 動く画像（アニメーション WebP）の 1 コマ目がほしいとき（アイコン・ヘッダーの小さい表示）に URL へ付ける。
 * 縮小版が R2 に無いときに縮小の Worker へ切り替わっても付いたままで、Worker が 1 コマ目の縮小版を返す。
 * 動かない画像は今までと同じ縮小版が返る。作品の動く画像には付けない（Worker は still なしなら元をそのまま返す）
 */
const STILL_QUERY = "?still=1"

function isResizable(url: string | null | undefined): url is string {
  if (!url?.startsWith(RESIZABLE_ORIGIN)) return false
  const key = url.slice(RESIZABLE_ORIGIN.length)
  return key.length > 0 && !key.startsWith("_w/") && !key.includes("?")
}

/**
 * 生成画像（generative-files.aipictors.com/<uuid>）。みんなのモデルの見本・サムネイルは生成画像の URL のままで、
 * 1〜1.5MB の PNG を 128〜300px の枠に出していた。options.generative を付けた所（モデルの画像）だけ、
 * 縮小の Worker の g/<uuid>（元は R2 generative-files）にする。生成履歴には付けない（縮小版が R2 に増えるだけなので）
 */
const GENERATIVE_ORIGIN = "https://generative-files.aipictors.com/"
const GENERATIVE_KEY_PREFIX = "g/"
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** 縮小版のキー（files のキー、または g/<uuid>）。縮小できない URL は null */
function resizeKeyOf(
  url: string | null | undefined,
  generative = false,
): string | null {
  if (!url) return null
  if (isResizable(url)) return url.slice(RESIZABLE_ORIGIN.length)
  // isResizable は型の絞り込みをするので、ここでは string として扱い直す
  const text: string = url
  if (!generative || !text.startsWith(GENERATIVE_ORIGIN)) return null
  const id = text.slice(GENERATIVE_ORIGIN.length)
  return UUID_PATTERN.test(id) ? `${GENERATIVE_KEY_PREFIX}${id}` : null
}

/** 縮小の Worker の URL（_w/<幅>/<キー>）のキーから元の画像の URL */
function originalOfResizeKey(key: string): string {
  return key.startsWith(GENERATIVE_KEY_PREFIX)
    ? GENERATIVE_ORIGIN + key.slice(GENERATIVE_KEY_PREFIX.length)
    : RESIZABLE_ORIGIN + key
}

function pickWidth(
  width: number,
  widths: readonly number[] = RESIZED_IMAGE_WIDTHS,
) {
  return widths.find((w) => w >= width) ?? widths[widths.length - 1]
}

/**
 * 幅 width（以上で一番近い対応幅）に縮小した画像の URL。縮小できない URL はそのまま返す
 */
export function toResizedImageUrl(
  url: string | null | undefined,
  width: number,
  options: { still?: boolean; generative?: boolean } = {},
): string | undefined {
  if (!url) return undefined
  const key = resizeKeyOf(url, options.generative)
  if (key === null) return toAssetThumbUrl(url, width)
  return `${VARIANT_PREFIX}${pickWidth(width)}/${key}${options.still ? STILL_QUERY : ""}`
}

/**
 * 決まった大きさで出す画像（src を toResizedImageUrl(url, width) にしているもの）の、画素密度ごとの srcset。
 * PC の Retina（2 倍）やスマホ（3 倍）では width の版だと画素が足りず、引き伸ばされてぼけるので、
 * 2 倍・3 倍の画面には大きい版を選ばせる。files.aipictors.com 以外（縮小版の置き場が違うもの）は undefined
 */
export function toResizedImageDensitySrcSet(
  url: string | null | undefined,
  width: number,
  options: { still?: boolean; generative?: boolean } = {},
): string | undefined {
  if (resizeKeyOf(url, options.generative) === null) return undefined
  const entries: string[] = []
  let previous: string | undefined
  for (const density of [1, 2, 3]) {
    const resized = toResizedImageUrl(url, width * density, options)
    if (!resized || resized === previous) break
    entries.push(`${resized} ${density}x`)
    previous = resized
  }
  return entries.length > 1 ? entries.join(", ") : undefined
}

/** 生成履歴のサムネイルを差し替える大きさ（縮小の Worker の幅） */
const HISTORY_IMAGE_WIDTHS = [480, 800, 1280] as const

/**
 * 生成履歴のサムネイル（横 240px）が、枠に対して画素が足りないときに代わりに出す画像の URL。足りていれば null。
 * 枠の中に全体を収める（object-contain）ので、必要な幅は枠と絵の縦横比で決まる。
 * 本人だけが見る画像なので、縮小版を R2 に残さない ?temp=1 を付ける。
 * 画素密度は 2 倍まで（3 倍のスマホは 2 倍ぶんあれば十分細かく見え、通信量を増やさない）
 */
export function toSharperHistoryImageUrl(props: {
  imageUrl: string | null | undefined
  naturalWidth: number
  naturalHeight: number
  frameWidth: number
  frameHeight: number
  devicePixelRatio: number
}): string | null {
  const key = resizeKeyOf(props.imageUrl, true)
  if (!key?.startsWith(GENERATIVE_KEY_PREFIX)) return null
  if (props.naturalWidth <= 0 || props.naturalHeight <= 0) return null
  const scale =
    Math.min(
      props.frameWidth / props.naturalWidth,
      props.frameHeight / props.naturalHeight,
    ) * Math.min(2, Math.max(1, props.devicePixelRatio))
  // 1 割までの引き伸ばしは見分けがつかないので差し替えない
  if (scale <= 1.1) return null
  const width = pickWidth(props.naturalWidth * scale, HISTORY_IMAGE_WIDTHS)
  return `${RESIZE_WORKER_PREFIX}${width}/${key}?temp=1`
}

/**
 * 縮小版の URL が読めなかったときに次に試す URL。
 * R2 に無い縮小版 → 縮小の Worker（作って返す）→ 元の画像。それ以外は null
 */
export function nextResizedImageUrl(url: string): string | null {
  if (url.startsWith(ASSET_THUMB_PREFIX)) {
    return (
      ASSET_ORIGIN + url.slice(ASSET_THUMB_PREFIX.length).replace(/^\d+\//, "")
    )
  }
  for (const prefix of [VARIANT_PREFIX, SAME_ORIGIN_VARIANT_PREFIX]) {
    if (url.startsWith(prefix)) {
      return RESIZE_WORKER_PREFIX + url.slice(prefix.length)
    }
  }
  if (url.startsWith(RESIZE_WORKER_PREFIX)) {
    const key = url
      .slice(RESIZE_WORKER_PREFIX.length)
      .replace(/^\d+\//, "")
      .replace(/\?.*$/, "")
    return originalOfResizeKey(key)
  }
  return null
}

/**
 * head に置く: 縮小版の <img>（srcset・<picture> の <source> も）が 404 などで読めなかったら、
 * nextResizedImageUrl と同じ順で URL を差し替える。
 * hydration 前の SSR の画像も扱えるように、React ではなく window の capture で受ける。
 * 差し替えたときはイベントを止める（各コンポーネントの onError は最後の元画像でも読めなかったときだけ動く）
 */
export const RESIZED_IMAGE_FALLBACK_SCRIPT = `(function(){var V=${JSON.stringify(VARIANT_PREFIX)},S=${JSON.stringify(SAME_ORIGIN_VARIANT_PREFIX)},W=${JSON.stringify(RESIZE_WORKER_PREFIX)},O=${JSON.stringify(RESIZABLE_ORIGIN)},AT=${JSON.stringify(ASSET_THUMB_PREFIX)},AO=${JSON.stringify(ASSET_ORIGIN)},G=${JSON.stringify(GENERATIVE_ORIGIN)};function p(u){return u.indexOf(V)===0?V:u.indexOf(S)===0?S:null}function n(u){if(u.indexOf(AT)===0)return AO+u.slice(AT.length).replace(/^\\d+\\//,"");var q=p(u);if(q)return W+u.slice(q.length);if(u.indexOf(W)===0){var k=u.slice(W.length).replace(/^\\d+\\//,"").replace(/\\?.*$/,"");return k.indexOf("g/")===0?G+k.slice(2):O+k}return null}addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG")return;var u=t.currentSrc||t.src||"",x=n(u);if(!x)return;e.stopImmediatePropagation();var v=p(u)!==null;function f(el){var s=el.getAttribute("srcset");if(!s)return;if(v){if(s.indexOf(V)>=0||s.indexOf(S)>=0)el.setAttribute("srcset",s.split(V).join(W).split(S).join(W))}else if(s.indexOf(W)>=0)el.removeAttribute("srcset")}var r=t.parentNode;if(r&&r.tagName==="PICTURE")for(var i=0;i<r.children.length;i++)if(r.children[i].tagName==="SOURCE")f(r.children[i]);f(t);var a=t.getAttribute("src")||"";if(!v)t.setAttribute("src",x);else if(p(a))t.setAttribute("src",n(a))},true)})()`

/**
 * object-cover で枠いっぱいに切り抜くときの sizes。
 * 枠より横長の絵は高さで合わせるので、描かれる幅は枠の幅より広くなる。
 * 枠の幅のままだと小さい候補が選ばれて引き伸ばされ、ぼけて見えるので、その分を掛ける。
 * entries は狭い画面の指定を最後に置く（sizes と同じ順。最後の media は無視する）
 */
export function toCoverImageSizes(
  entries: { media?: string; width: string; aspectRatio: number }[],
  imageAspectRatio: number | null | undefined,
): string {
  return entries
    .map((entry, index) => {
      const scale =
        imageAspectRatio && imageAspectRatio > 0
          ? Math.max(1, imageAspectRatio / entry.aspectRatio)
          : 1
      const width =
        scale > 1.05
          ? `calc(${entry.width} * ${Math.round(scale * 100) / 100})`
          : entry.width
      const isLast = index === entries.length - 1
      return entry.media && !isLast ? `${entry.media} ${width}` : width
    })
    .join(", ")
}

/**
 * object-cover の枠（縦横比 frameAspectRatio）に画像（imageAspectRatio）を切り抜いて出すときの sizes。
 * 枠より横長の絵は高さで合わせて横にはみ出すので、sizes の各幅をその分だけ大きくする（メディア条件はそのまま）。
 * 分からないとき・枠より縦長のときは sizes をそのまま返す
 */
export function scaleCoverImageSizes(
  sizes: string,
  imageAspectRatio: number | null | undefined,
  frameAspectRatio: number,
): string {
  if (!imageAspectRatio || imageAspectRatio <= 0 || frameAspectRatio <= 0) {
    return sizes
  }
  const scale = imageAspectRatio / frameAspectRatio
  if (scale <= 1.05) return sizes
  const factor = Math.round(scale * 100) / 100
  return sizes
    .split(",")
    .map((entry) =>
      entry.replace(
        /(\d+(?:\.\d+)?)(px|vw)\s*$/,
        (_, n: string, unit: string) =>
          `${Math.round(Number(n) * factor)}${unit}`,
      ),
    )
    .join(",")
}

/**
 * srcset 用の文字列。maxWidth（元画像の幅）を超える幅は作らない。
 * 一番大きい候補も元画像ではなく再圧縮版にする（元画像は画質が高く重い）。
 * large は元画像の幅（maxWidth）が分かっている大きい表示用で、1920・2560px も候補にする
 */
export function toResizedImageSrcSet(
  url: string | null | undefined,
  options: {
    minWidth?: number
    maxWidth?: number
    large?: boolean
    still?: boolean
    /** ページと同じドメインの縮小版にする（作品ページのメイン画像だけ。SAME_ORIGIN_VARIANT_PREFIX） */
    sameOrigin?: boolean
    /** 生成画像の URL も縮小する（みんなのモデルの画像だけ。GENERATIVE_ORIGIN） */
    generative?: boolean
  } = {},
): string | undefined {
  const key = resizeKeyOf(url, options.generative)
  if (key === null) return undefined
  const minWidth = options.minWidth ?? 0
  const maxWidth = options.maxWidth ?? Number.POSITIVE_INFINITY
  const allWidths: readonly number[] =
    options.large && Number.isFinite(maxWidth)
      ? [...RESIZED_IMAGE_WIDTHS, ...LARGE_RESIZED_IMAGE_WIDTHS]
      : RESIZED_IMAGE_WIDTHS
  const prefix = options.sameOrigin
    ? SAME_ORIGIN_VARIANT_PREFIX
    : VARIANT_PREFIX
  const toUrl = (w: number) =>
    `${prefix}${pickWidth(w, allWidths)}/${key}${options.still ? STILL_QUERY : ""}`
  const widths = allWidths.filter((w) => w >= minWidth && w < maxWidth)
  const entries = widths.map((w) => `${toUrl(w)} ${w}w`)
  // large で元画像が一番大きい幅より大きいときは、一番大きい縮小版（実際の幅で書いたもの）で終わりにする
  const isLargerThanAll =
    options.large === true && maxWidth > allWidths[allWidths.length - 1]
  if (Number.isFinite(maxWidth) && !isLargerThanAll) {
    entries.push(`${toUrl(maxWidth)} ${Math.round(maxWidth)}w`)
  }
  return entries.length > 0 ? entries.join(", ") : undefined
}

/**
 * 小さいサムネイル（高さ 400px ほど）の srcset に、それより大きい幅の候補を大きいサムネイルから足す。
 * 一覧は小さいサムネイルから縮小版を作るが、PC の Retina やスマホで大きめの枠に出すと
 * 小さいサムネイルの幅（270〜600px）では画素が足りず、引き伸ばされてぼけていた。
 * 小さい幅の候補は今までどおり小さいサムネイルの版（作り済みの縮小版がそのまま使える）。
 * 幅が分からないときは足さない（どの候補が本当に大きいか分からないため）
 */
export function toThumbnailSrcSet(
  small: { url: string | null | undefined; width?: number | null },
  large: { url?: string | null; width?: number | null } | null | undefined,
  options: { minWidth?: number } = {},
): string | undefined {
  const smallWidth = small.width || undefined
  const base = toResizedImageSrcSet(small.url, {
    minWidth: options.minWidth,
    maxWidth: smallWidth,
  })
  const largeWidth = large?.width || 0
  if (!smallWidth || !isResizable(large?.url) || largeWidth <= smallWidth) {
    return base
  }
  const largeKey = large.url.slice(RESIZABLE_ORIGIN.length)
  const toLargeUrl = (w: number) =>
    `${VARIANT_PREFIX}${pickWidth(w)}/${largeKey}`
  const extra = RESIZED_IMAGE_WIDTHS.filter(
    (w) => w > smallWidth && w < largeWidth,
  ).map((w) => `${toLargeUrl(w)} ${w}w`)
  // 一番大きい候補は大きいサムネイルの実際の幅（1280px を超えるときは 1280px 版）
  const lastWidth = Math.min(
    largeWidth,
    RESIZED_IMAGE_WIDTHS[RESIZED_IMAGE_WIDTHS.length - 1],
  )
  if (
    lastWidth > smallWidth &&
    !extra.some((e) => e.endsWith(` ${lastWidth}w`))
  ) {
    extra.push(`${toLargeUrl(lastWidth)} ${Math.round(lastWidth)}w`)
  }
  return [base, ...extra].filter(Boolean).join(", ") || undefined
}

/**
 * 元画像の幅（DB の値）を srcset の上限に使えるときだけ返す。400px に満たない記録は誤りとみなして使わない
 * （実際は 1024px の画像で 192 と記録されていることがあり、上限にすると 192px の縮小版 1 枚だけになってぼける）
 */
export function toOriginalImageMaxWidth(
  width: number | null | undefined,
): number | undefined {
  return width && width >= 400 ? width : undefined
}

/**
 * 作品ページの大きい画像用の srcset の指定。
 * 元の幅（DB の値）が 400px に満たないときは、記録の誤りとみなして上限に使わない
 * （実際は 1024px の画像で幅が 192 と記録されていると、240px の縮小版 1 枚だけが候補になり、ぼけて表示された）
 */
export function toMainImageSrcSetOptions(
  hint: { width: number } | null | undefined,
): { minWidth: number; maxWidth?: number; large?: boolean } {
  const minWidth = 400
  const maxWidth = toOriginalImageMaxWidth(hint?.width)
  return maxWidth ? { minWidth, maxWidth, large: true } : { minWidth }
}

type ThumbnailWork = {
  smallThumbnailImageURL: string
  smallThumbnailImageWidth?: number | null
  smallThumbnailImageHeight?: number | null
  largeThumbnailImageURL?: string | null
  largeThumbnailImageWidth?: number | null
}

/**
 * 作品のサムネイルを枠（縦横比 frameAspectRatio）いっぱいに切り抜いて出す <img> の src・srcSet・sizes。
 * sizes には枠の幅を書く。枠より横長の絵は横にはみ出して描かれる分を足し、
 * 小さいサムネイルで足りない大きさのときは大きいサムネイルの版を選ばせる
 */
export function toCoverThumbnailProps(
  work: ThumbnailWork,
  sizes: string,
  frameAspectRatio = 1,
): { src: string | undefined; srcSet?: string; sizes?: string } {
  const srcSet = toThumbnailSrcSet(
    { url: work.smallThumbnailImageURL, width: work.smallThumbnailImageWidth },
    { url: work.largeThumbnailImageURL, width: work.largeThumbnailImageWidth },
    { minWidth: 160 },
  )
  return {
    src: toResizedImageUrl(work.smallThumbnailImageURL, 240),
    srcSet,
    sizes: srcSet
      ? scaleCoverImageSizes(
          sizes,
          (work.smallThumbnailImageWidth ?? 0) /
            (work.smallThumbnailImageHeight || 1),
          frameAspectRatio,
        )
      : undefined,
  }
}
