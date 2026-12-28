import type { MetaFunction } from "@remix-run/cloudflare"
import { META } from "~/config"
import { CalendarMaker } from "~/routes/($lang).my.calendar/components/calendar-maker"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.MY_CALENDAR, undefined, props.params.lang)
}

/**
 * 自分の作品で年間カレンダーを作る（ログインしていないときは /my のレイアウトがログイン画面を出す）
 */
export default function MyCalendar() {
  return <CalendarMaker />
}
