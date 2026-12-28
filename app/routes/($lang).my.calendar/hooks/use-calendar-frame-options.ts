import { useLingui } from "@lingui/react/macro"
import { useMemo } from "react"
import { useCalendarImages } from "~/routes/($lang).my.calendar/hooks/use-calendar-images"
import {
  type CalendarPageState,
  getVisibleCells,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"
import type { CalendarFrameOptions } from "~/routes/($lang).my.calendar/utils/draw-calendar-page"
import { OFFICIAL_LOGO_URL } from "~/routes/($lang).my.calendar/utils/draw-official-logo"
import { toWorkPageUrl } from "~/routes/($lang).my.calendar/utils/draw-qr-code"
import { isOfficialCalendarWork } from "~/routes/($lang).my.calendar/utils/official-calendar-works"

/**
 * 画面に出す絵の枠の中身（サムネイルの絵で描く。書き出しは元の絵で描き直す）
 */
export function useCalendarFrameOptions(
  page: CalendarPageState,
  showQrCode: boolean,
  showOfficialLogo: boolean,
): CalendarFrameOptions {
  const { t } = useLingui()
  const cells = getVisibleCells(page)
  const images = useCalendarImages([
    ...cells.flatMap((cell) => cell.work?.largeThumbnailImageURL ?? []),
    ...(showOfficialLogo ? [OFFICIAL_LOGO_URL] : []),
  ])
  const emptyText = t`作品を選んでください`
  const loadingText = t`読み込み中…`
  const failedText = t`読み込めませんでした`

  return useMemo(() => {
    const logo = images.get(OFFICIAL_LOGO_URL)
    return {
      layout: page.layout,
      margin: page.margin,
      marginColor: page.marginColor,
      gap: page.gap,
      gapColor: page.gapColor,
      cells: getVisibleCells(page).map((cell) => {
        const image =
          cell.work === null
            ? undefined
            : images.get(cell.work.largeThumbnailImageURL)
        return {
          image: image === undefined || image === "FAILED" ? null : image,
          adjust: cell,
          placeholder:
            cell.work === null
              ? emptyText
              : image === "FAILED"
                ? failedText
                : loadingText,
          qrText:
            showQrCode && cell.work !== null
              ? toWorkPageUrl(cell.work.id)
              : null,
          logo:
            showOfficialLogo &&
            cell.work !== null &&
            isOfficialCalendarWork(cell.work.id) &&
            logo !== undefined &&
            logo !== "FAILED"
              ? logo
              : null,
        }
      }),
    }
  }, [
    page,
    images,
    showQrCode,
    showOfficialLogo,
    emptyText,
    loadingText,
    failedText,
  ])
}
