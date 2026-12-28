import type { CalendarWork } from "~/routes/($lang).my.calendar/components/calendar-work-fragment"

const ID_PREFIX = "official-"

/** 絵を差し替えたら上げる（ブラウザに残った古い絵を出さないため） */
const IMAGE_VERSION = 2

/**
 * 公式のぴくたーちゃんの絵（1 月〜12 月。4:3 で枠とぴったり同じ大きさ）。
 * 投稿された作品ではないので、作品と同じ形にして id で見分ける
 */
export const OFFICIAL_CALENDAR_WORKS: CalendarWork[] = Array.from(
  { length: 12 },
  (_, index) => {
    const month = String(index + 1).padStart(2, "0")
    const directory = "/images/pictor-chan/calendar"
    return {
      id: `${ID_PREFIX}${month}`,
      title: "ぴくたーちゃん（Aipictors 公式）",
      imageURL: `${directory}/${month}.webp?v=${IMAGE_VERSION}`,
      imageWidth: 2304,
      imageHeight: 1728,
      largeThumbnailImageURL: `${directory}/${month}.sm.webp?v=${IMAGE_VERSION}`,
      smallThumbnailImageURL: `${directory}/${month}.sm.webp?v=${IMAGE_VERSION}`,
      likesCount: 0,
    }
  },
)

export const isOfficialCalendarWork = (workId: string) =>
  workId.startsWith(ID_PREFIX)
