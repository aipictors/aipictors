import { useLingui } from "@lingui/react/macro"
import { Bell, CalendarDays, ChevronRight, X } from "lucide-react"
import { useEffect, useLayoutEffect, useMemo } from "react"
import {
  ReleaseTagIcon,
  stripReleaseTagPrefix,
} from "~/components/release-tag-badge"
import { Button } from "~/components/ui/button"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import type { HomePreviewEvent } from "~/routes/($lang)._main._index/components/home-event-preview-list"
import { useRotatingHomeEvents } from "~/routes/($lang)._main._index/components/use-rotating-home-events"
import {
  applyHiddenNoticeCards,
  buildHomeNoticeInlineScript,
  HOME_NOTICE_HIDDEN_ATTRIBUTE,
  type HomeNoticeCard,
  type HomeNoticeKeys,
  isPinnedRelease,
  saveDismissedNoticeCard,
  toEventNoticeKeys,
  toReleaseNoticeKeys,
} from "~/routes/($lang)._main._index/utils/home-notice-dismiss"
import type {
  MicroCmsApiRelease,
  MicroCmsApiReleaseResponse,
} from "~/types/micro-cms-release-response"
import { toJstDisplayDate } from "~/utils/to-jst-display-date"

type Props = {
  events: HomePreviewEvent[]
  featuredReleases: MicroCmsApiRelease[]
  releaseList: MicroCmsApiReleaseResponse
}

// イベントの日時は「日本時間の壁時計を UTC として扱った秒」なので UTC の値で取り出す
// （サーバーとブラウザで同じ文字にする）
const formatEventDate = (unixTime: number) => {
  const date = new Date(unixTime * 1000)
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${month}.${day}`
}

const formatReleaseDate = (timestamp: number) => {
  const date = toJstDisplayDate(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${month}.${day}`
}

const useIsomorphicLayoutEffect =
  typeof document === "undefined" ? useEffect : useLayoutEffect

/** スマホだけに出す閉じるボタン（PC はこれまでどおり） */
function DismissButton(props: { card: HomeNoticeCard; keys: HomeNoticeKeys }) {
  const { t } = useLingui()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="-mr-1 ml-auto size-6 shrink-0 rounded-full text-muted-foreground md:hidden"
      aria-label={t`このお知らせを閉じる`}
      title={t`閉じる（新しいお知らせが来たらまた出ます）`}
      onClick={() => saveDismissedNoticeCard(props.keys, props.card)}
    >
      <X className="h-3.5 w-3.5" />
    </Button>
  )
}

export function HomeQuickPreviewBar(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const { currentIndex } = useRotatingHomeEvents(props.events, {
    fadeMs: 0,
    startAfterInteraction: true,
  })
  const rotatingReleases = useRotatingHomeEvents(props.featuredReleases, {
    intervalMs: 3600,
    fadeMs: 0,
    startAfterInteraction: true,
  })

  const firstEvent = props.events[currentIndex]
  const firstRelease =
    props.featuredReleases[rotatingReleases.currentIndex] ??
    props.releaseList.contents[0]

  // スマホでは閉じたら次から出さない（中身が新しくなるとまた出る）。
  // メンテナンスなど大事なお知らせが入っているあいだは、サイトのお知らせの枠は閉じられない
  const releaseCandidates =
    props.featuredReleases.length > 0
      ? props.featuredReleases
      : props.releaseList.contents.slice(0, 1)
  const isReleasePinned = releaseCandidates.some((release) =>
    isPinnedRelease(release),
  )
  const eventKeysText = JSON.stringify(toEventNoticeKeys(props.events))
  const releaseKeysText = isReleasePinned
    ? null
    : JSON.stringify(toReleaseNoticeKeys(releaseCandidates))
  const noticeKeys = useMemo<HomeNoticeKeys>(
    () => ({
      events: JSON.parse(eventKeysText),
      ...(releaseKeysText === null
        ? {}
        : { releases: JSON.parse(releaseKeysText) }),
    }),
    [eventKeysText, releaseKeysText],
  )

  // クライアントでの画面の切り替えでは下のスクリプトが動かないので、描画の前に記録を当てる
  useIsomorphicLayoutEffect(() => {
    applyHiddenNoticeCards(noticeKeys)
    return () => {
      document.documentElement.removeAttribute(HOME_NOTICE_HIDDEN_ATTRIBUTE)
    }
  }, [noticeKeys])

  const releaseTitle = firstRelease
    ? stripReleaseTagPrefix(t.text(firstRelease.title), firstRelease.tag)
    : ""

  // スマホでも 2 つを横に並べる。見出しの「>」は見出しの文字のすぐ横に置き、本文は 2 行まで
  const cardClass =
    "min-w-0 rounded-xl border bg-card px-2.5 py-2 shadow-sm md:px-3"
  const headLinkClass =
    "group inline-flex min-h-6 min-w-0 items-center gap-1 font-semibold text-xs hover:text-foreground"

  return (
    <div data-home-notice-bar="" className="grid grid-cols-2 gap-2">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: 閉じた記録で最初の描画から隠す（中身はこちらで作った鍵だけ）
        dangerouslySetInnerHTML={{
          __html: buildHomeNoticeInlineScript(noticeKeys),
        }}
      />
      <div data-home-notice-card="events" className={cardClass}>
        <div className="flex items-center gap-1">
          <Link to="/events" className={headLinkClass}>
            <CalendarDays className="size-3.5 shrink-0 text-violet-500" />
            <h2 className="truncate">{tl`開催イベント`}</h2>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
          <DismissButton card="events" keys={noticeKeys} />
        </div>

        {firstEvent ? (
          // 切り替えは下から少しずらして出すだけにする（薄くフェードさせると、途中の薄い文字が読みにくかった）
          <div
            key={currentIndex}
            className="motion-safe:slide-in-from-bottom-1 motion-safe:animate-in motion-safe:duration-300"
          >
            <Link
              to={`/events/${firstEvent.slug}`}
              className="-mx-1 mt-1.5 flex items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:bg-muted/40"
            >
              {firstEvent.thumbnailImageUrl && (
                <img
                  src={firstEvent.thumbnailImageUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={96}
                  height={54}
                  data-testid="home-event-thumbnail"
                  className="size-10 shrink-0 rounded-md bg-muted object-cover md:h-[54px] md:w-24"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-medium text-xs leading-snug md:line-clamp-1 md:text-sm">
                  {t.text(firstEvent.title) || tl`イベントを見る`}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground md:text-[11px]">
                  <span
                    className={
                      firstEvent.status === "ONGOING"
                        ? "size-1.5 shrink-0 rounded-full bg-emerald-500"
                        : "size-1.5 shrink-0 rounded-full bg-amber-500"
                    }
                  />
                  <span className="shrink-0">
                    {firstEvent.status === "ONGOING" ? tl`開催中` : tl`予定`}
                  </span>
                  <span className="truncate">
                    〜
                    {formatEventDate(firstEvent.endAt)}
                  </span>
                  {firstEvent.tags[0] && t.text(firstEvent.tags[0]) && (
                    <span className="hidden truncate md:inline">
                      #{t.text(firstEvent.tags[0])}
                    </span>
                  )}
                </p>
              </div>
            </Link>
          </div>
        ) : (
          <div className="mt-1.5 text-muted-foreground text-xs">
            {tl`表示できるイベントはありません`}
          </div>
        )}
      </div>

      <div
        data-home-notice-card={isReleasePinned ? undefined : "releases"}
        className={cardClass}
      >
        <div className="flex items-center gap-1">
          <Link to="/releases" className={headLinkClass}>
            <Bell className="size-3.5 shrink-0 text-sky-500" />
            <h2 className="truncate">{tl`お知らせ`}</h2>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
          {!isReleasePinned && (
            <DismissButton card="releases" keys={noticeKeys} />
          )}
        </div>

        {firstRelease ? (
          <div
            key={rotatingReleases.currentIndex}
            className="motion-safe:slide-in-from-bottom-1 motion-safe:animate-in motion-safe:duration-300"
          >
            <Link
              to={`/releases/${firstRelease.id}`}
              className="-mx-1 mt-1.5 flex items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:bg-muted/40"
            >
              <ReleaseTagIcon
                tag={firstRelease.tag}
                className="size-10 md:size-[54px] md:rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-medium text-xs leading-snug md:line-clamp-1 md:text-sm">
                  {releaseTitle || tl`最新のお知らせを見る`}
                </p>
                <p className="mt-0.5 text-[10px] text-muted-foreground md:text-[11px]">
                  {formatReleaseDate(firstRelease.createdAt)}
                </p>
              </div>
            </Link>
          </div>
        ) : (
          <div className="mt-1.5 text-muted-foreground text-xs">
            {tl`表示できるお知らせはありません`}
          </div>
        )}
      </div>
    </div>
  )
}
