import { formatDate } from "~/utils/format-date"
import { useLocale } from "~/hooks/use-locale"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { toJstDisplayDate } from "~/utils/to-jst-display-date"

/**
 * 時刻の文字列を返す
 * @param time
 */
export const toDateTimeText: (time: number, isSimple?: boolean) => string = (
  time: number,
  isSimple?: boolean,
): string => {
  const locale = useLocale()

  const date = toJstDisplayDate(time * 1000)
  return isSimple || locale !== DEFAULT_LOCALE
    ? formatDate(date, "yyyy/MM/dd HH:mm")
    : formatDate(date, "yyyy年MM月dd日 HH時mm分")
}
