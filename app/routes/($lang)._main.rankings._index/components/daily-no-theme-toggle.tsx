import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { cn } from "~/lib/utils"

/** URL の ?daily=no-theme で「お題の作品を除いた日間」（AwardType DAILY_NO_THEME）を出す */
export const DAILY_NO_THEME_PARAM = "daily"
export const DAILY_NO_THEME_VALUE = "no-theme"

export const isDailyNoThemeUrl = (url: string) =>
  new URL(url).searchParams.get(DAILY_NO_THEME_PARAM) === DAILY_NO_THEME_VALUE

/**
 * 日間ランキングの「すべて ／ お題の作品を除く」の切り替え。
 * 実績「ランキング1位」はどちらの1位も数えるので、どちらも見られるようにする
 */
export function DailyNoThemeToggle() {
  const { t } = useLingui()
  const [searchParams, setSearchParams] = useSearchParams()
  const isNoTheme =
    searchParams.get(DAILY_NO_THEME_PARAM) === DAILY_NO_THEME_VALUE

  const change = (noTheme: boolean) => {
    const next = new URLSearchParams(searchParams)
    if (noTheme) {
      next.set(DAILY_NO_THEME_PARAM, DAILY_NO_THEME_VALUE)
    } else {
      next.delete(DAILY_NO_THEME_PARAM)
    }
    setSearchParams(next, { preventScrollReset: true })
  }

  const items = [
    { noTheme: false, label: t`すべての作品` },
    { noTheme: true, label: t`お題の作品を除く` },
  ]

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div
        role="tablist"
        aria-label={t`日間ランキングの集計`}
        className="inline-flex rounded-full border bg-muted/60 p-1 text-sm"
      >
        {items.map((item) => (
          <button
            key={String(item.noTheme)}
            type="button"
            role="tab"
            aria-selected={isNoTheme === item.noTheme}
            onClick={() => change(item.noTheme)}
            className={cn(
              "rounded-full px-3 py-1 font-medium transition-colors",
              isNoTheme === item.noTheme
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {isNoTheme && (
        <p className="text-muted-foreground text-xs">
          {t`その日のお題に参加した作品を除いた日間ランキングです`}
        </p>
      )}
    </div>
  )
}
