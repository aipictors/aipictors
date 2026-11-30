import { PREFIXED_LOCALE_PATTERN } from "~/lib/i18n/locales"

const LOCALE_PREFIX = new RegExp(`^\\/(${PREFIXED_LOCALE_PATTERN})(?=\\/|$)`)

/**
 * 全年齢と R18 のページを行き来するときの移動先
 */
export const getLocalePrefix = (pathname: string) => {
  const localeMatch = pathname.match(LOCALE_PREFIX)
  return localeMatch ? `/${localeMatch[1]}` : ""
}

export const buildAllAgesPath = (pathname: string, search: string) => {
  const localePrefix = getLocalePrefix(pathname)
  const pathWithoutLocale = pathname.slice(localePrefix.length) || "/"

  if (pathWithoutLocale !== "/r") {
    const pathWithoutR = pathWithoutLocale.replace(/^\/r/, "")
    return `${localePrefix}${pathWithoutR || "/"}${search}`
  }

  const params = new URLSearchParams(search)
  const tab = params.get("tab")
  params.delete("tab")
  const restSearch = params.toString()
  const searchSuffix = restSearch.length > 0 ? `?${restSearch}` : ""

  if (tab === "home") {
    return `${localePrefix}/home${searchSuffix}`
  }

  if (tab === "follow-user") {
    return `${localePrefix}/follow-user-works${searchSuffix}`
  }

  if (tab === "follow-tag") {
    return `${localePrefix}/follow-tag-works${searchSuffix}`
  }

  return `${localePrefix}/${searchSuffix}`
}
