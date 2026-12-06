export type ViewerRating = "G" | "R15" | "R18" | "R18G"

type ViewerPreferenceRating = "G" | "R15" | "R18" | "R18G"

/**
 * 通常モード（全年齢側）の一覧で表示するレーティング
 * - 未ログイン: 従来通り G と R15
 * - ログイン済み: 「(通常モード時)R15作品を表示する」がOFF（G）なら G のみ
 *   設定を一度も保存していないユーザ（null）は、これまでの表示を変えないよう G と R15 にする
 * @param props
 */
export function toNormalModeRatings(props: {
  isLoggedIn: boolean
  preferenceRating: ViewerPreferenceRating | null
}): ViewerRating[] {
  if (!props.isLoggedIn) {
    return ["G", "R15"]
  }

  if (props.preferenceRating === "G") {
    return ["G"]
  }

  return ["G", "R15"]
}

/**
 * センシティブモード（R18側）の一覧で表示するレーティング
 * R18G は、ログインの有無によらず本人が有効にしたときだけ含める
 * - 未ログイン: R18 のトップの「表示設定」で有効にしたとき（端末に記憶。preferenceRating に "R18G" を渡す）
 * - ログイン済み: 「(センシティブモード時)R18G作品を表示する」がONのとき
 * @param props
 */
export function toSensitiveModeRatings(props: {
  isLoggedIn: boolean
  preferenceRating: ViewerPreferenceRating | null
}): ViewerRating[] {
  if (props.preferenceRating === "R18G") {
    return ["R18", "R18G"]
  }

  return ["R18"]
}

/**
 * 一覧の上の「R-15」「R18G」ボタンで一時的に隠した区分を外す。
 * 設定で出さない区分はもともと入っていないので、ここでは減らすだけ（設定を超えて増やさない）
 * @param ratings 設定から決まる区分（toNormalModeRatings・toSensitiveModeRatings の結果）
 * @param hidden ボタンで隠している区分
 */
export function withoutHiddenRatings(
  ratings: ViewerRating[],
  hidden: { isR15Hidden: boolean; isR18gHidden: boolean },
): ViewerRating[] {
  return ratings.filter(
    (rating) =>
      !(rating === "R15" && hidden.isR15Hidden) &&
      !(rating === "R18G" && hidden.isR18gHidden),
  )
}

/**
 * 決まった区分で取った一覧（サーバーで未ログインとして取りキャッシュした分など）から、
 * 閲覧者の設定で出さない区分の作品を外す。区分が分からない作品はそのまま残す
 * @param works
 * @param ratings
 */
export function filterWorksByRatings<T extends { rating?: string | null }>(
  works: T[],
  ratings: ViewerRating[],
): T[] {
  return works.filter(
    (work) => !work.rating || (ratings as string[]).includes(work.rating),
  )
}

/**
 * 年齢制限の組み合わせが同じか（順番は問わない）
 * @param a
 * @param b
 */
export function isSameRatings(
  a: readonly string[],
  b: readonly string[],
): boolean {
  return a.length === b.length && a.every((rating) => b.includes(rating))
}
