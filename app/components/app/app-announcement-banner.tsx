import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import { Info, X } from "lucide-react"
import { useEffect, useState } from "react"

const emergencyAnnouncementsQuery = graphql(`
  query emergencyAnnouncements {
    emergencyAnnouncements {
      url
      content
    }
  }
`)

// お知らせ内容をハッシュ化する簡易関数
const hashString = (str: string): string => {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // 32bit整数に変換
  }
  return hash.toString()
}

// 閉じたお知らせのハッシュを保存/取得
const DISMISSED_ANNOUNCEMENTS_KEY = "dismissed-announcements"

const getDismissedAnnouncements = (): string[] => {
  if (typeof window === "undefined") return []
  try {
    const stored = localStorage.getItem(DISMISSED_ANNOUNCEMENTS_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

const addDismissedAnnouncement = (contentHash: string): void => {
  if (typeof window === "undefined") return
  try {
    const dismissed = getDismissedAnnouncements()
    if (!dismissed.includes(contentHash)) {
      dismissed.push(contentHash)
      localStorage.setItem(
        DISMISSED_ANNOUNCEMENTS_KEY,
        JSON.stringify(dismissed),
      )
    }
  } catch {
    // localStorage が使えない場合は何もしない
  }
}

/**
 * 緊急お知らせバナー
 */
export function AppAnnouncementBanner(): React.ReactNode {
  const { t } = useLingui()
  const [isAnnouncementVisible, setIsAnnouncementVisible] = useState(true)
  const location = useLocation()

  // 表示対象のパスを判定（トップ画面専用）
  // `($lang)` を使っているため、`/` と `/<lang>` の両方をトップ扱いにする
  const isAnnouncementPath =
    location.pathname === "/" || /^\/[a-z]{2}$/.test(location.pathname)

  const { data: announcementData } = useQuery(emergencyAnnouncementsQuery, {
    skip: !isAnnouncementPath,
  })

  // お知らせが読み込まれたら、過去に閉じたものかチェック
  useEffect(() => {
    if (announcementData?.emergencyAnnouncements?.content) {
      const contentHash = hashString(
        announcementData.emergencyAnnouncements.content,
      )
      const dismissed = getDismissedAnnouncements()
      if (dismissed.includes(contentHash)) {
        setIsAnnouncementVisible(false)
      }
    }
  }, [announcementData])

  const navigateToExternal = (url: string) => {
    window.open(url, "_blank", "noreferrer")
  }

  const handleNavigate = (url: string) => {
    window.location.href = url
  }

  const handleClose = () => {
    if (announcementData?.emergencyAnnouncements?.content) {
      const contentHash = hashString(
        announcementData.emergencyAnnouncements.content,
      )
      addDismissedAnnouncement(contentHash)
    }
    setIsAnnouncementVisible(false)
  }

  // 表示条件をチェック
  if (!isAnnouncementVisible || !isAnnouncementPath) {
    return null
  }

  // 実際のお知らせデータがない場合は表示しない（空文字列もチェック）
  if (
    !announcementData?.emergencyAnnouncements ||
    !announcementData.emergencyAnnouncements.content ||
    announcementData.emergencyAnnouncements.content.trim() === ""
  ) {
    return null
  }

  return (
    <div className="border-slate-200 border-b bg-slate-50/50 dark:border-slate-700 dark:bg-slate-800/50">
      <div className="relative w-full px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 pr-10">
          {/* Close button */}
          <button
            type="button"
            onClick={handleClose}
            className="-translate-y-1/2 absolute top-1/2 right-4 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
            aria-label={t`お知らせを閉じる`}
          >
            <X className="h-4 w-4" />
          </button>

          {/* Icon */}
          <div className="flex-shrink-0 rounded-full bg-blue-100 p-1.5 dark:bg-blue-900/30">
            <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>

          {/* Content */}
          {announcementData.emergencyAnnouncements.url &&
          announcementData.emergencyAnnouncements.url.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                announcementData.emergencyAnnouncements.url.startsWith("http")
                  ? navigateToExternal(
                      announcementData.emergencyAnnouncements.url,
                    )
                  : handleNavigate(announcementData.emergencyAnnouncements.url)
              }
              className="min-w-0 flex-1 text-left transition-colors hover:text-blue-600 dark:hover:text-blue-400"
            >
              <div className="flex items-center gap-2">
                <span className="truncate font-medium text-slate-700 text-sm dark:text-slate-200">
                  {announcementData.emergencyAnnouncements.content}
                </span>
                <svg
                  className="h-3 w-3 text-slate-400"
                  aria-hidden="true"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </button>
          ) : (
            <div className="min-w-0 flex-1">
              <span className="truncate font-medium text-slate-700 text-sm dark:text-slate-200">
                {announcementData.emergencyAnnouncements.content}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
