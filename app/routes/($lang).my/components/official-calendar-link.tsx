import { useLingui } from "@lingui/react/macro"
import { CalendarDaysIcon, ChevronRightIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"

/**
 * ログインしなくても保存できる公式ぴくたーちゃんカレンダーへの案内
 */
export function OfficialCalendarLink() {
  const { t } = useLingui()

  return (
    <Link
      to="/calendar"
      className="mx-auto mt-4 flex w-full max-w-xl items-center gap-3 rounded-lg border bg-card p-4 text-sm hover:bg-muted"
    >
      <CalendarDaysIcon className="size-5 shrink-0" />
      <span className="flex-1">
        {t`公式ぴくたーちゃんの 2027 年カレンダー（PDF）は、ログインなしでダウンロードできます`}
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  )
}
