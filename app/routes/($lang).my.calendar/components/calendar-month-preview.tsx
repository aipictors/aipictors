import { useEffect, useRef, useState } from "react"
import type { CalendarWork } from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import {
  type CalendarImageFit,
  renderCalendarPage,
} from "~/routes/($lang).my.calendar/utils/draw-calendar-page"
import type { WeekStart } from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import { loadCalendarPreviewImage } from "~/routes/($lang).my.calendar/utils/load-calendar-image"

type Props = Readonly<{
  year: number
  month: number
  weekStart: WeekStart
  fit: CalendarImageFit
  showCaption: boolean
  work: CalendarWork | null
  placeholder: string
  loadingText: string
}>

/**
 * プレビューの倍率（2480×3508 の 1/4。高精細の画面でもぼけない程度）
 */
const PREVIEW_SCALE = 0.25

/**
 * 1 か月分の版下のプレビュー（サムネイルの絵で描く。書き出しは元の絵で描き直す）
 */
export function CalendarMonthPreview(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [image, setImage] = useState<ImageBitmap | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const imageUrl = props.work?.largeThumbnailImageURL ?? null

  useEffect(() => {
    setImage(null)
    if (imageUrl === null) return
    let isCancelled = false
    setIsLoading(true)
    loadCalendarPreviewImage(imageUrl)
      .then((bitmap) => {
        if (!isCancelled) setImage(bitmap)
      })
      .catch(() => {
        // 読めなかったときは枠だけ出す（書き出しのときにもう一度読む）
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false)
      })
    return () => {
      isCancelled = true
    }
  }, [imageUrl])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null) return
    renderCalendarPage(
      canvas,
      {
        year: props.year,
        month: props.month,
        weekStart: props.weekStart,
        image,
        imageWidth: image?.width ?? 0,
        imageHeight: image?.height ?? 0,
        fit: props.fit,
        caption: props.showCaption ? (props.work?.title ?? null) : null,
        placeholder:
          isLoading || (imageUrl !== null && image === null)
            ? props.loadingText
            : props.placeholder,
      },
      PREVIEW_SCALE,
    )
  }, [
    image,
    imageUrl,
    isLoading,
    props.year,
    props.month,
    props.weekStart,
    props.fit,
    props.showCaption,
    props.work?.title,
    props.placeholder,
    props.loadingText,
  ])

  return (
    <canvas
      ref={canvasRef}
      className="aspect-[2480/3508] h-auto w-full rounded-sm border bg-white shadow-sm"
    />
  )
}
