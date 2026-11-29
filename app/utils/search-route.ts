import { OPTIONAL_LOCALE_PREFIX } from "~/utils/locale-path"
type SearchPathOptions = {
  basePath?: string
}

export function buildSearchPath(
  searchTerm?: string | null,
  searchParams?: URLSearchParams,
  options?: SearchPathOptions,
): string {
  const rawBasePath = options?.basePath ?? "/search"
  const basePath = rawBasePath.endsWith("/")
    ? rawBasePath.slice(0, -1)
    : rawBasePath
  // 「#小説」「＃小説」のようにタグの印を付けて入れても、タグ名で探す
  const trimmed =
    searchTerm
      ?.trim()
      .replace(/^[#＃]+/, "")
      .trim() ?? ""
  const params = new URLSearchParams(searchParams?.toString() ?? "")

  params.delete("q")

  if (params.has("rating") && !params.has("age_limit")) {
    params.set("age_limit", params.get("rating") ?? "")
  }
  params.delete("rating")

  if (trimmed) {
    params.set("tag", trimmed)
  } else {
    params.delete("tag")
  }

  if ((trimmed || params.toString()) && !params.has("age_limit")) {
    params.set("age_limit", "")
  }

  const query = params.toString()
  // /search/?… は配信側で /search?… へ 302 され、1 往復ぶん遅くなるので末尾の / を付けない
  return query ? `${basePath}?${query}` : basePath
}

const SEARCH_TERM_PATH = new RegExp(
  `^${OPTIONAL_LOCALE_PREFIX}/(?:r/)?search/([^/?#]+)`,
)
const SEARCH_PATH = new RegExp(
  `^${OPTIONAL_LOCALE_PREFIX}/(?:r/)?search(?:/|$)`,
)

export function getSearchTermFromPathname(pathname: string): string | null {
  const match = pathname.match(SEARCH_TERM_PATH)

  if (!match) {
    return null
  }

  return decodeURIComponent(match[1])
}

export function isSearchPathname(pathname: string): boolean {
  return SEARCH_PATH.test(pathname)
}
