import { useEffect, useState } from "react"
import { loadCalendarPreviewImage } from "~/routes/($lang).my.calendar/utils/load-calendar-image"

/** 読めた絵。FAILED は読めなかったもの、キーがないものは読み込み中 */
export type CalendarImages = ReadonlyMap<string, ImageBitmap | "FAILED">

/**
 * プレビューに使う絵を読む。読めたものから順に返す
 */
export function useCalendarImages(urls: string[]): CalendarImages {
  const [images, setImages] = useState<CalendarImages>(() => new Map())
  // 配列は描画のたびに作り直されるので、中身が同じなら読み直さない
  const key = [...new Set(urls)].join("\n")

  useEffect(() => {
    let isCancelled = false
    for (const url of key === "" ? [] : key.split("\n")) {
      loadCalendarPreviewImage(url)
        .catch(() => "FAILED" as const)
        .then((image) => {
          if (isCancelled) return
          setImages((previous) =>
            previous.get(url) === image
              ? previous
              : new Map(previous).set(url, image),
          )
        })
    }
    return () => {
      isCancelled = true
    }
  }, [key])

  return images
}
