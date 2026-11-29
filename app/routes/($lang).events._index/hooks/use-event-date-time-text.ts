import { useLingui } from "@lingui/react/macro"
import { format } from "date-fns"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { toJstDisplayDate } from "~/utils/to-jst-display-date"

/**
 * イベントの日時（日本時間の壁時計を UTC として扱った UNIX 秒）を表示用の文字列にする。
 * サーバー（UTC）とブラウザのどちらでも同じ文字になるようにする
 * @param time
 * @returns
 */
export function useEventDateTimeText(time: number) {
  const { i18n } = useLingui()

  const japanTime = toJstDisplayDate((time - 9 * 60 * 60) * 1000)

  return format(
    japanTime,
    i18n.locale === DEFAULT_LOCALE
      ? "yyyy年MM月dd日 HH時mm分"
      : "yyyy/MM/dd HH:mm",
  )
}
