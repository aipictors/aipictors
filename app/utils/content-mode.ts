import { PREFIXED_LOCALE_PATTERN } from "~/lib/i18n/locales"
/**
 * 全年齢 / R18 のどちらを見ているか（モード）
 *
 * R18 のページは URL の先頭が /r だが、生成・設定・作品ページなどには /r のページがなく、
 * URL だけで判断すると、そこを通ったとたんに全年齢に戻っていた。
 * モードは切り替えたときだけ変わるものとして覚えておき、/r のページがある移動先はそちらへ置き換える。
 */
const CONTENT_MODE_KEY = "aipictors.contentMode"

export type ContentMode = "all" | "r18"

const MODE_CHANGE_EVENT = "aipictors:content-mode"

export const readContentMode = (): ContentMode => {
  try {
    return localStorage.getItem(CONTENT_MODE_KEY) === "r18" ? "r18" : "all"
  } catch {
    return "all"
  }
}

/**
 * html の data-aip-mode（ヘッダーの切り替えの描画前の見た目に使う）を今のモードに合わせる
 * 最初の値は head のスクリプト（CONTENT_MODE_INLINE_SCRIPT）が入れる
 */
const syncContentModeAttribute = () => {
  document.documentElement.dataset.aipMode = readContentMode()
}

export const writeContentMode = (mode: ContentMode) => {
  try {
    if (readContentMode() === mode) return
    localStorage.setItem(CONTENT_MODE_KEY, mode)
    syncContentModeAttribute()
    window.dispatchEvent(new Event(MODE_CHANGE_EVENT))
  } catch {
    // 保存できない環境では URL だけで判断する
  }
}

export const subscribeContentMode = (listener: () => void) => {
  window.addEventListener(MODE_CHANGE_EVENT, listener)
  // ほかのタブで切り替えたとき
  const onStorage = () => {
    syncContentModeAttribute()
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(MODE_CHANGE_EVENT, listener)
    window.removeEventListener("storage", onStorage)
  }
}

/**
 * head に置く: 覚えているモードを html の data-aip-mode に書く（属性なので React の突き合わせには関わらない）
 */
export const CONTENT_MODE_INLINE_SCRIPT = `try{document.documentElement.dataset.aipMode=localStorage.getItem("${CONTENT_MODE_KEY}")==="r18"?"r18":"all"}catch(e){}`

const splitLocale = (pathname: string) => {
  const match = pathname.match(
    new RegExp(String.raw`^\/${PREFIXED_LOCALE_PATTERN}(?=\/|$)`),
  )
  const localePrefix = match ? match[0] : ""
  return {
    localePrefix,
    path: pathname.slice(localePrefix.length) || "/",
  }
}

export const isR18Path = (pathname: string) => {
  return /^\/r(?:\/|$)/.test(splitLocale(pathname).path)
}

/**
 * /r のページがあるパス（app/routes の ($lang).r.* と同じ）
 * 作品ページは載せない: 作品の年齢区分に合わせてサーバーが /posts と /r/posts を振り分けるので、
 * ここで置き換えると行ったり来たりになる
 */
const R18_TWIN_PATHS: RegExp[] = [
  /^\/posts\/(?:2d|3d|2\.5d)\/?$/,
  /^\/(?:novels|notes|videos)\/?$/,
  /^\/(?:ai-)?rankings(?:\/|$)/,
  /^\/popular\/?$/,
  /^\/albums\/?$/,
  /^\/search(?:\/|$)/,
  /^\/archive\/?$/,
  /^\/styles(?:\/[^/]+)?\/?$/,
  /^\/home\/?$/,
  /^\/collections(?:\/|$)/,
  /^\/comments\/new\/?$/,
  // /events/new（イベント作成）は /r のページがない
  /^\/events(?:\/(?!new\/?$)[^/]+(?:\/award)?)?\/?$/,
  /^\/followers\/?$/,
  /^\/following\/?$/,
  /^\/models\/[^/]+\/?$/,
  /^\/series\/?$/,
  /^\/tags(?:\/[^/]+)?\/?$/,
  /^\/prompts(?:\/(?:tags|models)\/[^/]+)?\/?$/,
  /^\/themes(?:\/|$)/,
  /^\/users\/[^/]+(?:\/(?:albums|badges|collections|notes|novels|posts|stickers|videos))?\/?$/,
]

/**
 * /r のページはあるが、全年齢のパスを置き換えないもの（app/routes の ($lang).r.* と ($lang)._main.r.*）
 * 作品ページはサーバーが年齢区分で振り分ける。一覧からのリンクは /r/posts/:id を直接指す
 */
const R18_ROUTE_PATHS: RegExp[] = [/^\/posts\/[^/]+\/?$/]

/** トップ系のページは /r のタブになる */
const R18_HOME_TABS: Record<string, string> = {
  "/": "new",
  "/new-works": "new",
  "/posts": "new",
  "/follow-user-works": "follow-user",
  "/follow-tag-works": "follow-tag",
}

/**
 * リンクに付けると「全年齢に切り替える」リンクになる属性（ページ内の全年齢／センシティブの切り替えなど）。
 * R18 のままだと ContentModeGuard が全年齢のリンクを /r に置き換え、押しても R18 のページに戻っていた
 */
export const ALL_AGES_SWITCH_LINK_ATTRIBUTE = "data-content-mode-all"

/**
 * ContentModeGuard がリンクを押されたときにすること。
 * "switch-to-all": 全年齢に切り替えて、リンクはそのまま開く／"keep": 何もしない／それ以外: 置き換える先
 */
export const resolveGuardedLink = (props: {
  mode: ContentMode
  pathname: string
  search: string
  isAllAgesSwitchLink: boolean
}): "switch-to-all" | "keep" | string => {
  if (props.mode !== "r18") return "keep"
  if (props.isAllAgesSwitchLink) return "switch-to-all"
  return toR18Path(props.pathname, props.search) ?? "keep"
}

/**
 * 全年齢のパスに対応する R18 のパス。/r のページがなければ null（生成・設定・作品ページなど）
 */
export const toR18Path = (pathname: string, search = ""): string | null => {
  const { localePrefix, path } = splitLocale(pathname)

  if (isR18Path(pathname)) return null

  const tab = R18_HOME_TABS[path]
  if (tab !== undefined) {
    const params = new URLSearchParams(search)
    params.set("tab", tab)
    return `${localePrefix}/r?${params.toString()}`
  }

  if (R18_TWIN_PATHS.some((pattern) => pattern.test(path))) {
    return `${localePrefix}/r${path}${search}`
  }

  return null
}

/** 作品・小説・コラムの個別ページ（R18 の同じページはない） */
const WORK_PAGE_PATHS: RegExp[] = [
  /^\/posts\/(?!(?:2d|2\.5d|3d)\/?$)[^/]+\/?$/,
  /^\/(?:novels|notes)\/[^/]+\/?$/,
]

/**
 * この R18 のページを開いたことを「R18 に切り替えた」として覚えるかどうか。
 *
 * 個別の作品・小説・コラムのページは、作品の年齢区分に合わせてサーバーが /posts から
 * /r/posts へ振り分けるので、本人が切り替えたわけではない。これを覚えてしまうと、
 * 全年齢で見ていた人が R18 の作品を 1 つ開いただけでサイト全体が R18 のままになり、
 * サイドバーのフォロー新着やプロフィールが R18 側に飛んでいた。
 */
export const isR18ModeSwitchPath = (pathname: string): boolean => {
  if (!isR18Path(pathname)) return false
  const { path } = splitLocale(pathname)
  const pathWithoutR18 = path.replace(/^\/r/, "") || "/"
  return !WORK_PAGE_PATHS.some((pattern) => pattern.test(pathWithoutR18))
}

/**
 * ヘッダーで R18 に切り替えたときの移動先。移動しないときは null
 * 全年齢の作品ページはそのままだとロゴやメニューが変わらず切り替わったと分からないので、R18 のトップへ
 */
export const toR18SwitchPath = (
  pathname: string,
  search = "",
): string | null => {
  const target = toR18Path(pathname, search)
  if (target !== null) return target
  if (isR18Path(pathname)) return null
  const { localePrefix, path } = splitLocale(pathname)
  if (WORK_PAGE_PATHS.some((pattern) => pattern.test(path))) {
    return toR18Path(localePrefix || "/")
  }
  return null
}

/** 全年齢ではページが分かれているが、R18 ではトップのタブにあるもの */
const R18_TAB_PATHS: Record<string, string> = {
  "/new-works": "new",
  "/posts": "new",
  "/follow-user-works": "follow-user",
  "/follow-tag-works": "follow-tag",
}

/**
 * /r のページがないパスを開いたときの移動先。移動しないときは null
 * /r/xxx は ($lang) が r として xxx の全年齢のページに当たり、R18 なのに全年齢の作品が出ていた。
 * 新しいページを足しても同じことが起きないよう、/r のページがあるもの以外はすべて /r を外す
 */
export const toR18FallbackPath = (
  pathname: string,
  search = "",
): string | null => {
  const { localePrefix, path: rawPath } = splitLocale(pathname)
  if (!/^\/r\/./.test(rawPath)) return null
  const path = rawPath.slice(2).replace(/(?<=.)\/$/, "")

  const tab = R18_TAB_PATHS[path]
  if (tab !== undefined) {
    const params = new URLSearchParams(search)
    params.set("tab", tab)
    return `${localePrefix}/r?${params.toString()}`
  }

  if (R18_ROUTE_PATHS.some((pattern) => pattern.test(path))) return null
  if (R18_TWIN_PATHS.some((pattern) => pattern.test(path))) return null

  return `${localePrefix}${path}${search}`
}
