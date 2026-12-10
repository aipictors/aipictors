/**
 * ポーズ一覧ページ（/generation/poses）の URL。画面（ブラウザ）からも使うので、ほかのモジュールを読まない
 */

export const POSE_LIBRARY_PATH = "/generation/poses"

/** カテゴリのページの 1 ページの件数 */
export const POSES_PER_PAGE = 60

/** サムネの縦横（px。R2 の WebP） */
export const POSE_THUMB_SIZE = 256

const thumbBaseUrl =
  "https://assets.aipictors.com/generation/studio/poses/v1/thumbs"

/** サムネ（番号はカテゴリの中で 0 始まり） */
export const toPoseThumbUrl = (categoryId: string, index: number) =>
  `${thumbBaseUrl}/${categoryId}/${index}.webp`

export const isPoseCategoryId = (value: string | undefined): value is string =>
  value !== undefined && /^[a-z][a-z-]{0,31}$/.test(value)

/** カテゴリのページ（page は 0 始まり。URL の ?page= は 2 ページ目から） */
export const toPoseCategoryPath = (categoryId: string, page = 0) =>
  `${POSE_LIBRARY_PATH}/${categoryId}${page > 0 ? `?page=${page + 1}` : ""}`

/** カード（id="pose-<番号>"） */
export const toPoseAnchorId = (index: number) => `pose-${index}`

/** そのポーズが載っているページのカード */
export const toPoseLocationPath = (categoryId: string, index: number) =>
  `${toPoseCategoryPath(categoryId, Math.floor(index / POSES_PER_PAGE))}#${toPoseAnchorId(index)}`

/**
 * URL の ?page=（1 始まり）→ 0 始まり。無い・2 未満は 0。
 * 数でない値・「1」は null（正しい URL に転送する）
 */
export const parsePosePageParam = (value: string | null) => {
  if (value === null) return 0
  if (!/^\d{1,5}$/.test(value)) return null
  const page = Number(value)
  return page >= 2 ? page - 1 : null
}
