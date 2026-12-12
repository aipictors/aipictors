import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData, useParams, useSearchParams } from "@remix-run/react"
import { format } from "date-fns"
import { graphql } from "gql.tada"
import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crown,
  Heart,
  ListChecks,
  Pencil,
  PenLine,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react"
import React, { useContext, useEffect, useId } from "react"
import type { Thing, WithContext } from "schema-dts"
import { toast } from "sonner"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { appPillTabClassName } from "~/components/app/app-pill-tab"
import {
  isMedalRank,
  RANK_MEDAL_STYLES,
  RankCrown,
  RankMedalBadge,
} from "~/components/ranking/ranking-medal"
import { SensitiveToggle } from "~/components/sensitive/sensitive-toggle"
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Button } from "~/components/ui/button"
import { Label } from "~/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { Switch } from "~/components/ui/switch"
import { config, META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { usePersistentState } from "~/hooks/use-persistent-state"
import { createContentText, useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import {
  DEFAULT_LOCALE,
  LOCALES,
  toLocaleFromPathPrefix,
  toLocaleFromLang,
} from "~/lib/i18n/locales"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { isR18Work } from "~/lib/is-r18-work"
import { loaderClient } from "~/lib/loader-client"
import { cn } from "~/lib/utils"
import { CopyWorkUrlButton } from "~/routes/($lang)._main.posts.$post._index/components/work-action-copy-url"
import { XIntent } from "~/routes/($lang)._main.posts.$post._index/components/work-action-share-x"
import {
  EventAwardWorkList,
  EventAwardWorkListItemFragment,
} from "~/routes/($lang).events.$event._index/components/event-award-work-list"
import { EventRatingSegment } from "~/routes/($lang).events.$event._index/components/event-rating-segment"
import {
  EventWorkList,
  EventWorkListItemFragment,
} from "~/routes/($lang).events.$event._index/components/event-work-list"
import { UserEventReportDialog } from "~/routes/($lang).events.$event._index/components/user-event-report-dialog"
import type { SortType } from "~/types/sort-type"
import { createMeta } from "~/utils/create-meta"
import { withWorkRobots } from "~/utils/english-work-robots"
import {
  getIndexedEventLocales,
  localizeEventDescription,
  localizeEventTitle,
  localizeOfficialEventDescriptionHtml,
} from "~/utils/event-localization"
import { toJstDisplayDate } from "~/utils/to-jst-display-date"
import { toSafeUserEventDescriptionHtml } from "~/utils/user-event-description-html"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"
import { msg } from "@lingui/core/macro"
import { getLinguiI18n, getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { toLocalePathPrefix } from "~/utils/locale-path"

const DEFAULT_WORK_ORDER_BY: IntrospectionEnum<"WorkOrderBy"> = "DATE_CREATED"

const DEFAULT_EVENT_WORK_RATINGS: IntrospectionEnum<"Rating">[] = [
  "G",
  "R15",
  "R18",
  "R18G",
]

/** R18 版（/r/events/…）で出す作品の区分 */
const SENSITIVE_EVENT_WORK_RATINGS: IntrospectionEnum<"Rating">[] = [
  "R18",
  "R18G",
]

/** R18 版のイベントページか（/r/events/… も同じ画面で、作品だけ R18・R18G にする） */
const isSensitiveEventPath = (pathname: string) =>
  /^(\/en)?\/r\/events\//.test(pathname)

type NormalizedEvent = {
  /** 公式が主催する枠（ピックアップモデルのお題など） */
  isOfficial?: boolean
  eventSource: "OFFICIAL" | "USER"
  id: string
  slug: string
  title: string
  description: string
  thumbnailImageUrl: string
  headerImageUrl: string
  startAt: number
  endAt: number
  mainTag: string
  tags: string[]
  status: string
  remainingDays: number
  worksCount: number
  participantCount: number
  rankingEnabled: boolean
  rankingType: string
  participationGuide: string
  announcementText: string
  ratings?: IntrospectionEnum<"Rating">[] | null
  isSensitive: boolean
  userId?: string | null
  userName?: string | null
  userIconUrl?: string | null
  works: any[]
  awardWorks: any[]
}

const URL_REGEXP = /(https?:\/\/[^\s<]+[^\s<.,:;!?()[\]{}"'])/g

const buildEventAnnouncementText = (props: {
  title: string
  tag: string
  startAt: number
  endAt: number
  slug: string
}) => {
  const startAt = new Date(props.startAt * 1000).toLocaleString("ja-JP")
  const endAt = new Date(props.endAt * 1000).toLocaleString("ja-JP")

  return `${props.title}\n開催期間: ${startAt}〜${endAt}\n参加タグ: #${props.tag}\n詳細: https://www.aipictors.com/events/${props.slug}`
}

// 題名・説明は画面の言語の訳（なければ原文。app/utils/event-localization.ts）。告知文は原文のまま
const normalizeOfficialEvent = (
  event: any,
  locale: string,
): NormalizedEvent => ({
  eventSource: "OFFICIAL",
  id: event.id,
  slug: event.slug,
  title: localizeEventTitle(locale, event),
  description: localizeOfficialEventDescriptionHtml(locale, event),
  thumbnailImageUrl: event.thumbnailImageUrl,
  headerImageUrl: event.headerImageUrl,
  startAt: event.startAt,
  endAt: event.endAt,
  mainTag: event.tag,
  tags: event.tag ? [event.tag] : [],
  status: event.status,
  remainingDays: event.remainingDays,
  worksCount: event.worksCount,
  participantCount: 0,
  rankingEnabled: Boolean(event.awardWorks?.length),
  rankingType: "LIKES",
  participationGuide: event.wayToJoin ?? "",
  announcementText: buildEventAnnouncementText({
    title: event.title,
    tag: event.tag,
    startAt: event.startAt,
    endAt: event.endAt,
    slug: event.slug,
  }),
  ratings: null,
  isSensitive: false,
  works: event.works ?? [],
  awardWorks: event.awardWorks ?? [],
})

const normalizeUserEvent = (event: any, locale: string): NormalizedEvent => ({
  eventSource: "USER",
  isOfficial: event.isOfficial === true,
  id: event.id,
  slug: event.slug,
  title: localizeEventTitle(locale, event),
  description: toSafeUserEventDescriptionHtml(
    localizeEventDescription(locale, event).text,
  ),
  thumbnailImageUrl:
    event.thumbnailImageUrl || event.headerImageUrl || "/images/opepnepe.png",
  headerImageUrl:
    event.headerImageUrl || event.thumbnailImageUrl || "/images/opepnepe.png",
  startAt: event.startAt,
  endAt: event.endAt,
  mainTag: event.mainTag,
  tags: event.tags,
  status: event.status,
  remainingDays: event.remainingDays,
  worksCount: event.entryCount,
  participantCount: event.participantCount,
  rankingEnabled: event.rankingEnabled,
  rankingType: event.rankingType ?? "LIKES",
  participationGuide: event.participationGuide ?? "",
  announcementText:
    event.announcementText ||
    buildEventAnnouncementText({
      title: event.title,
      tag: event.mainTag,
      startAt: event.startAt,
      endAt: event.endAt,
      slug: event.slug,
    }),
  ratings: event.ratings,
  isSensitive: event.isSensitive ?? false,
  userId: event.userId,
  userName: event.userName,
  userIconUrl: event.userIconUrl ?? null,
  works: event.works ?? [],
  awardWorks: event.awardWorks ?? [],
})

const getEventRatingBadgeText = (
  event: Pick<NormalizedEvent, "ratings" | "isSensitive">,
) => {
  if (event.ratings && event.ratings.length > 0) {
    return event.ratings.join(", ")
  }

  if (event.isSensitive) {
    return "R18"
  }

  return null
}

const getStatusBadgeClassName = (status: string) => {
  if (status === "ONGOING") {
    return "border-transparent bg-emerald-500 text-white"
  }

  if (status === "UPCOMING") {
    return "border-transparent bg-sky-500 text-white"
  }

  return "border-transparent bg-slate-500 text-white"
}

/**
 * 参加タグをコピーする（タグの表示はタグ検索に飛ぶので、付け忘れたときにコピーしづらかった）
 */
function EventTagCopyButton(props: { tag: string }) {
  const { t } = useLingui()

  const [isCopied, setIsCopied] = React.useState(false)

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(props.tag)
      setIsCopied(true)
      toast(t`「${props.tag}」をコピーしました`)
      setTimeout(() => setIsCopied(false), 1500)
    } catch {
      toast(t`コピーに失敗しました`)
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={t`「${props.tag}」をコピー`}
      title={t`タグをコピー`}
      className="flex size-8 items-center justify-center rounded-r-full text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
    >
      {isCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </button>
  )
}

function EventActionShare(props: {
  slug: string
  title: string
  announcementText: string
}) {
  const { t } = useLingui()

  const currentUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/events/${props.slug}`
      : `https://www.aipictors.com/events/${props.slug}`

  const onCopyAnnouncement = async () => {
    try {
      await navigator.clipboard.writeText(props.announcementText)
      toast(t`告知文をコピーしました`)
    } catch {
      toast(t`告知文のコピーに失敗しました`)
    }
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-11 gap-2 rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
        >
          <Share2 className="size-4" />
          {t`共有`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">
              {t`イベントを共有する`}
            </h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {props.title}
            </p>
          </div>
          <div className="grid gap-2">
            <CopyWorkUrlButton currentUrl={currentUrl} />
            <XIntent
              text={props.announcementText}
              hashtags={["Aipictors"]}
              label={t`Xで告知する`}
            />
            <Button
              variant="secondary"
              className="w-full gap-2"
              onClick={onCopyAnnouncement}
            >
              <Copy className="size-4" />
              {t`告知文をコピー`}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * 長い説明は高さを抑えて「続きを読む」で開く
 */
function CollapsibleDescription(props: { html: string }) {
  const { t } = useLingui()
  const ref = React.useRef<HTMLDivElement>(null)
  const [isExpanded, setIsExpanded] = React.useState(false)
  const [isOverflowing, setIsOverflowing] = React.useState(false)

  useEffect(() => {
    const element = ref.current
    if (element === null) return
    setIsOverflowing(element.scrollHeight > element.clientHeight + 8)
  }, [props.html])

  return (
    <div className="space-y-2">
      <div className="relative">
        <div
          ref={ref}
          className={cn(
            "prose prose-sm dark:prose-invert max-w-none leading-7",
            // HTML でない説明（改行区切りの文章）は改行をそのまま見せる
            !/<[a-z][\s\S]*>/i.test(props.html) && "whitespace-pre-line",
            !isExpanded && "max-h-56 overflow-hidden",
          )}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted event description HTML
          dangerouslySetInnerHTML={{ __html: props.html }}
        />
        {!isExpanded && isOverflowing && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent" />
        )}
      </div>
      {isOverflowing && (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
        >
          {isExpanded
            ? t({ message: `閉じる`, context: "Show less" })
            : t`続きを読む`}
          <ChevronDown
            className={cn(
              "size-4 transition-transform",
              isExpanded && "rotate-180",
            )}
          />
        </Button>
      )}
    </div>
  )
}

function LinkifiedTextBlock(props: {
  text: string
  className?: string
  linkClassName?: string
}) {
  const lines = props.text.split("\n")

  return (
    <div className={props.className}>
      {lines.map((line, lineIndex) => {
        const parts = line.split(URL_REGEXP)

        return (
          <div key={`${lineIndex}-${line}`}>
            {parts.map((part, partIndex) => {
              if (!part) {
                return null
              }

              if (/^https?:\/\//.test(part)) {
                return (
                  <a
                    key={`${lineIndex}-${partIndex}-${part}`}
                    href={part}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={props.linkClassName}
                  >
                    {part}
                  </a>
                )
              }

              return (
                <React.Fragment key={`${lineIndex}-${partIndex}-${part}`}>
                  {part}
                </React.Fragment>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

// startAt / endAt は日本時間の壁時計を UTC として扱った秒。
// toJstDisplayDate でサーバー（UTC）とブラウザ（JST）のどちらでも同じ文字にする（食い違うと #418）
const toEventDisplayDate = (time: number) =>
  toJstDisplayDate((time - 9 * 60 * 60) * 1000)

const formatEventDateTimeText = (time: number, locale: string) => {
  const japanTime = toEventDisplayDate(time)

  return format(
    japanTime,
    locale === DEFAULT_LOCALE ? "yyyy年M月d日 HH:mm" : "MMM d, yyyy HH:mm",
  )
}

const formatEventYmdText = (time: number) =>
  format(toEventDisplayDate(time), "yyyy/M/d")

export async function loader(props: LoaderFunctionArgs) {
  const event = props.params.event

  const url = new URL(props.request.url)

  const urlParams = url.searchParams

  const isSensitivePage = isSensitiveEventPath(url.pathname)

  const pageParam = urlParams.get("page")

  const page = pageParam ? Number(pageParam) : 0

  if (event === undefined) {
    throw new Response(null, { status: 404 })
  }

  const orderBy = urlParams.get("WorkOrderby")
    ? (urlParams.get("WorkOrderby") as IntrospectionEnum<"WorkOrderBy">)
    : DEFAULT_WORK_ORDER_BY

  const sort = urlParams.get("worksOrderDeskAsc")
    ? (urlParams.get("worksOrderDeskAsc") as SortType)
    : "DESC"

  const ratingParam = urlParams.get(
    "rating",
  ) as IntrospectionEnum<"Rating"> | null

  const defaultRatings = isSensitivePage
    ? SENSITIVE_EVENT_WORK_RATINGS
    : DEFAULT_EVENT_WORK_RATINGS

  const rating =
    ratingParam && defaultRatings.includes(ratingParam) ? ratingParam : null

  const eventsResp = await loaderClient.query({
    query: eventDetailQuery,
    variables: {
      // 運営のイベントの画像は言語ごとのものがあればそれ（なければ元の画像）
      locale: toLocaleFromLang(props.params.lang),
      limit: 64,
      offset: page * 64,
      slug: event,
      where: {
        ratings: rating ? [rating] : defaultRatings,
        isNowCreatedAt: true,
        orderBy,
        sort,
      },
      isSensitive: true,
      // 検索に載せる言語版を決めるため、題名の訳は全言語の分を取る（画面に使う訳は今の言語と英語だけ）
      indexLocales: LOCALES.map((locale) => locale.code).filter(
        (code) => code !== DEFAULT_LOCALE,
      ),
    },
  })

  const appEvent = eventsResp.data.appEvent
  const userEvent = eventsResp.data.userEvent

  if (appEvent === null && userEvent === null) {
    throw new Response(null, { status: 404 })
  }

  const locale = toLocaleFromLang(props.params.lang)
  const source = appEvent ?? userEvent
  // 題名の訳がある言語版だけ検索に載せる（作品と同じ。root の hreflang もこの言語だけ）
  const indexedLocales = source
    ? getIndexedEventLocales({
        title: source.title,
        sourceLocale: source.sourceLocale,
        titleTranslations: source.indexTitleTranslations,
      })
    : [DEFAULT_LOCALE]

  return {
    appEvent: appEvent
      ? normalizeOfficialEvent(appEvent, locale)
      : normalizeUserEvent(userEvent, locale),
    page,
    isSensitivePage,
    indexedLocales,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMinute,
})

export const meta: MetaFunction<typeof loader> = ({ data, params }) => {
  const locale = toLocaleFromPathPrefix(params.lang) ?? DEFAULT_LOCALE
  const i18n = getLinguiI18nForLang(params.lang)
  if (!data) {
    return [{ title: i18n._(msg`イベントが見つかりませんでした`) }]
  }

  const appEvent = data.appEvent as NormalizedEvent
  // 投稿者の文は、英語などでは日本語を含まないときだけ出す
  const content = createContentText(locale !== DEFAULT_LOCALE)
  const enEventTitle = content.text(appEvent.title)

  const plainDescription = toPlainText(appEvent.description)

  const period = `${formatEventYmdText(appEvent.startAt)}〜${formatEventYmdText(appEvent.endAt)}`

  const statusText =
    appEvent.status === "ONGOING"
      ? "開催中"
      : appEvent.status === "UPCOMING"
        ? "開催予定"
        : "終了"

  const tagText = appEvent.mainTag ? `参加タグ #${appEvent.mainTag}。` : ""

  const meta = createMeta(
    META.EVENTS_INDEX,
    {
      title: `${appEvent.title}（${statusText}・${period}）AIイラストイベント`,
      enTitle: enEventTitle
        ? `${enEventTitle} (${period}) - AI art event`
        : `AI art event (${period})`,
      description: `【${statusText}】${period}開催のAIイラストイベント「${appEvent.title}」。${tagText}参加作品${appEvent.worksCount.toLocaleString()}件。${plainDescription}`,
      enDescription: `AI art event${enEventTitle ? ` "${enEventTitle}"` : ""} (${period}). ${appEvent.worksCount.toLocaleString()} entries. ${content.text(plainDescription)}`,
      url: appEvent.thumbnailImageUrl || config.defaultOgpImageUrl,
    },
    params.lang,
  )

  const imageAlt =
    content.text(appEvent.title) ||
    i18n._(msg({ message: `AIイラストイベント`, context: "AI art event" }))
  // 訳のない言語版は検索に載せない（noindex, follow）
  const isIndexed = data.indexedLocales.includes(toLocaleFromLang(params.lang))
  return [
    ...withWorkRobots(meta, isIndexed),
    { property: "og:image:alt", content: imageAlt },
    { name: "twitter:image:alt", content: imageAlt },
  ]
}

/** HTML の説明を 1 行の文に（meta・構造化データ用） */
const toPlainText = (html: string) =>
  html
    .replace(/<[^>]*>?/gm, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()

/** 日本時間の壁時計を UTC として扱った秒 → ISO 8601（+09:00） */
const toJstIsoString = (time: number) =>
  new Date(time * 1000).toISOString().replace(/\.\d{3}Z$/, "+09:00")

type EventWork = {
  id: string
  title?: string | null
  enTitle?: string | null
  smallThumbnailImageURL?: string | null
  largeThumbnailImageURL?: string | null
  likesCount?: number | null
  rating?: string | null
  isSensitive?: boolean | null
  user?: {
    id: string
    name?: string | null
    login?: string | null
    iconUrl?: string | null
  } | null
}

/**
 * 構造化データ（Event・参加作品の ItemList・パンくず）
 */
const createEventJsonLd = (props: {
  event: NormalizedEvent
  lang?: string
}): Array<WithContext<Thing>> => {
  const event = props.event
  const locale = toLocaleFromPathPrefix(props.lang) ?? DEFAULT_LOCALE
  const prefix = toLocalePathPrefix(locale)
  const i18n = getLinguiI18nForLang(props.lang)
  const content = createContentText(locale !== DEFAULT_LOCALE)
  const eventTitle = content.text(event.title)
  const pageUrl = `${config.siteURL}${prefix}/events/${event.slug}`
  const works = (event.works as EventWork[]).filter(
    (work) => work.rating !== "R18" && work.rating !== "R18G",
  )
  const description = toPlainText(event.description).slice(0, 300)
  const images = [event.headerImageUrl, event.thumbnailImageUrl].filter(
    (url, index, list): url is string =>
      typeof url === "string" &&
      url.startsWith("http") &&
      list.indexOf(url) === index,
  )

  const organizer =
    event.eventSource === "USER" && !event.isOfficial && event.userId
      ? {
          "@type": "Person" as const,
          name: event.userName ?? event.userId,
          url: `${config.siteURL}${prefix}/users/${event.userId}`,
        }
      : {
          "@type": "Organization" as const,
          name: "Aipictors",
          url: `${config.siteURL}${prefix || "/"}`,
        }

  return [
    {
      "@context": "https://schema.org",
      "@type": "Event",
      name: event.title,
      ...(description.length > 0 && { description }),
      url: pageUrl,
      startDate: toJstIsoString(event.startAt),
      endDate: toJstIsoString(event.endAt),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      location: {
        "@type": "VirtualLocation",
        url: pageUrl,
      },
      ...(images.length > 0 && { image: images }),
      organizer,
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        url: pageUrl,
        price: 0,
        priceCurrency: "JPY",
        availability:
          event.status === "ENDED"
            ? "https://schema.org/SoldOut"
            : "https://schema.org/InStock",
        validFrom: toJstIsoString(event.startAt),
      },
      ...(event.mainTag && { keywords: event.tags.join(", ") }),
    },
    ...(works.length > 0
      ? [
          {
            "@context": "https://schema.org" as const,
            "@type": "ItemList" as const,
            name: eventTitle
              ? i18n._(msg`${eventTitle} の参加作品`)
              : i18n._(msg`イベントの参加作品`),
            numberOfItems: event.worksCount,
            itemListElement: works.slice(0, 20).map((work, index) => ({
              "@type": "ListItem" as const,
              position: index + 1,
              url: `${config.siteURL}${prefix}/posts/${work.id}`,
              name: work.title
                ? content.workTitle(work.title, work.enTitle, work)
                : `${content.text(event.title) || event.title} #${index + 1}`,
              ...(work.smallThumbnailImageURL && {
                image: work.smallThumbnailImageURL,
              }),
            })),
          },
        ]
      : []),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Aipictors",
          item: `${config.siteURL}${prefix || "/"}`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: getLinguiI18n(toLocaleFromLang(props.lang))._(
            msg({ message: "イベント・企画", context: "meta" }),
          ),
          item: `${config.siteURL}${prefix}/events`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: event.title,
          item: pageUrl,
        },
      ],
    },
  ]
}

export default function EventDetailPage() {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()
  const params = useParams()
  const authContext = useContext(AuthContext)
  const data = useLoaderData<typeof loader>()
  const [searchParams, setSearchParams] = useSearchParams()
  const event = data.appEvent

  // 並び順などは URL を正とする（ページを開いただけで URL を書き換えない）
  const workType =
    (searchParams.get("workType") as IntrospectionEnum<"WorkType">) || null
  const workOrderBy =
    (searchParams.get("WorkOrderby") as IntrospectionEnum<"WorkOrderBy">) ||
    DEFAULT_WORK_ORDER_BY
  const worksOrderDeskAsc =
    (searchParams.get("worksOrderDeskAsc") as SortType) || "DESC"
  const rating =
    (searchParams.get("rating") as IntrospectionEnum<"Rating">) || null

  const updateWorkParams = (next: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(next)) {
          if (value === null) {
            params.delete(key)
          } else {
            params.set(key, value)
          }
        }
        // 条件を変えたら 1 ページ目から
        params.set("page", "0")
        return params
      },
      { preventScrollReset: true },
    )
  }

  const sortBy = (orderBy: IntrospectionEnum<"WorkOrderBy">) => () => {
    updateWorkParams({
      WorkOrderby: orderBy,
      worksOrderDeskAsc:
        workOrderBy === orderBy && worksOrderDeskAsc === "DESC"
          ? "ASC"
          : "DESC",
    })
  }

  const revealSwitchId = useId()

  const isSensitivePage = data.isSensitivePage

  const [revealSensitiveThumbnails, setRevealSensitiveThumbnails] =
    usePersistentState<boolean>("event-sensitive-thumbnails-revealed", false)

  const isOwner =
    authContext.userId !== null &&
    authContext.userId !== undefined &&
    event.userId === authContext.userId

  const isEnded = event.status !== "ONGOING" && event.status !== "UPCOMING"

  const isOngoing = event.status === "ONGOING"

  const statusText =
    event.status === "ONGOING"
      ? tl`開催中`
      : event.status === "UPCOMING"
        ? tl`開催予定`
        : event.status === "HIDDEN"
          ? tl`運営により非表示`
          : tl`終了`

  const eventTypeText =
    event.eventSource === "USER" && !event.isOfficial
      ? tl({ message: `ユーザー企画`, context: "User event" })
      : tl`公式`

  const ratingBadgeText = getEventRatingBadgeText(event)

  // R18/R18G を含みうるとき（対象年齢の指定外でも付いている作品がある）だけモザイク切り替えを出す
  const canContainSensitiveWorks =
    !isSensitivePage &&
    (!event.ratings ||
      event.ratings.length === 0 ||
      event.ratings.some((r) => r === "R18" || r === "R18G") ||
      event.works.some(
        (work: { rating?: string | null; isSensitive?: boolean | null }) =>
          isR18Work(work),
      ))

  const heroImageUrl = event.headerImageUrl || event.thumbnailImageUrl

  const postUrl = `/new/image?event=${event.slug}&tag=${encodeURIComponent(event.mainTag)}`

  const works = event.works as EventWork[]

  // 参加者のアイコン（いま読み込んだ作品の投稿者。新しい問い合わせはしない）
  const participants = works.reduce<NonNullable<EventWork["user"]>[]>(
    (list, work) => {
      if (work.user && !list.some((user) => user.id === work.user?.id)) {
        list.push(work.user)
      }
      return list
    },
    [],
  )

  // 作品がこのページに全部載っているときは数えた人数が正確
  const participantCount =
    event.participantCount > 0
      ? event.participantCount
      : event.worksCount <= works.length
        ? participants.length
        : 0
  const participantCountText = participantCount.toLocaleString()
  const worksCountText = event.worksCount.toLocaleString()
  const mainTag = event.mainTag

  // 自分の参加作品（ログイン後にわかる。サーバーの描画では出さない）
  const myWorks =
    authContext.userId !== null && authContext.userId !== undefined
      ? works.filter((work) => work.user?.id === authContext.userId)
      : []

  const hasJoined = myWorks.length > 0

  const hasRanking = event.rankingEnabled && event.awardWorks.length > 0

  // 入賞がまだ無いとき、参加作品がこのページに全部あるならいいねの多い 3 作品に冠を付ける
  const topLikedWorks =
    !hasRanking && data.page === 0 && event.worksCount <= works.length
      ? [...works]
          .filter(
            (work) =>
              (work.likesCount ?? 0) > 0 &&
              work.rating !== "R18" &&
              work.rating !== "R18G",
          )
          .sort((a, b) => (b.likesCount ?? 0) - (a.likesCount ?? 0))
          .slice(0, 3)
      : []

  const pageUrl = `${config.siteURL}${toLocalePathPrefix(toLocaleFromLang(params.lang))}/events/${event.slug}`

  const eventTitle = event.title
  const joinedTagText = event.mainTag ? ` #${event.mainTag}` : ""
  const mainTagText = event.mainTag ? `#${event.mainTag}` : ""
  const shareText = hasJoined
    ? tl`「${eventTitle}」に参加しました！${joinedTagText}`
    : isEnded
      ? tl`「${eventTitle}」の参加作品を見る`
      : tl`AIイラスト企画「${eventTitle}」開催中！${mainTagText} を付けて投稿すると参加できます`

  const xShareUrl = `https://x.com/intent/tweet?${new URLSearchParams({
    text: shareText,
    url: pageUrl,
    hashtags: "Aipictors",
  }).toString()}`

  const endAtText = formatEventDateTimeText(event.endAt, i18n.locale)
  const startAtText = formatEventDateTimeText(event.startAt, i18n.locale)
  const countdown = (() => {
    if (event.status === "ONGOING") {
      return {
        label: tl`締切まで`,
        number: event.remainingDays > 0 ? event.remainingDays : null,
        today: tl`今日まで`,
        sub: tl`${endAtText} まで`,
        isUrgent: event.remainingDays <= 3,
      }
    }
    if (event.status === "UPCOMING") {
      return {
        label: tl({ message: `開始`, context: "Starts" }),
        number: null,
        today: tl({ message: `もうすぐ`, context: "Soon" }),
        sub: tl`${startAtText} から`,
        isUrgent: false,
      }
    }
    return {
      label: tl`結果`,
      number: null,
      today: tl`終了しました`,
      sub: tl`${endAtText} に終了`,
      isUrgent: false,
    }
  })()

  const workSortTabs: Array<{
    orderBy: IntrospectionEnum<"WorkOrderBy">
    label: string
  }> = [
    {
      orderBy: "DATE_CREATED",
      label: tl({ message: `新着`, context: "Newest" }),
    },
    { orderBy: "LIKES_COUNT", label: tl`人気` },
  ]

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 pb-8 md:gap-6 md:px-6 xl:px-8">
      <AppJsonLdScript
        jsonLd={createEventJsonLd({ event, lang: params.lang })}
      />
      <nav
        data-breadcrumb aria-label={tl`パンくずリスト`}
        className="flex min-w-0 items-center gap-1 text-muted-foreground text-xs"
      >
        <Link to="/" className="shrink-0 hover:text-foreground hover:underline">
          {tl`ホーム`}
        </Link>
        <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
        <Link
          to="/events"
          className="shrink-0 hover:text-foreground hover:underline"
        >
          {tl`イベント・企画`}
        </Link>
        <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
        <span aria-current="page" className="truncate text-foreground">
          {event.title}
        </span>
      </nav>

      {/* ヒーロー: 告知画像（文字入りが多いので切らない）＋ 残り日数・参加ボタン */}
      <section className="relative overflow-hidden rounded-3xl border bg-zinc-950 text-white shadow-lg">
        {heroImageUrl && (
          <img
            src={heroImageUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-3xl"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-black/10 via-black/30 to-black/70" />
        <div
          className={cn(
            // 列の幅を中身に合わせない（参加ボタンの長い 1 行で、320px で右へはみ出していた）
            "relative grid grid-cols-1",
            heroImageUrl && "lg:grid-cols-[minmax(0,1.45fr)_minmax(360px,1fr)]",
          )}
        >
          {heroImageUrl && (
            <div className="relative aspect-video lg:aspect-auto lg:min-h-[440px]">
              <img
                src={heroImageUrl}
                alt={event.title}
                className="absolute inset-0 size-full object-contain p-0 lg:p-5"
                fetchPriority="high"
              />
            </div>
          )}

          <div className="flex flex-col gap-4 p-5 md:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1 font-bold text-xs",
                  getStatusBadgeClassName(event.status),
                )}
              >
                {isOngoing && (
                  <span className="relative flex size-1.5" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-white" />
                  </span>
                )}
                {statusText}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 font-bold text-xs backdrop-blur-sm">
                {eventTypeText}
              </span>
              {ratingBadgeText && (
                <span className="rounded-full bg-rose-500/90 px-3 py-1 font-bold text-xs">
                  {ratingBadgeText}
                </span>
              )}
              {hasJoined && (
                <span className="flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 font-bold text-xs shadow-md">
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  {tl`参加済み`}
                </span>
              )}
            </div>
            <h1 className="text-pretty font-black text-2xl leading-tight tracking-tight md:text-4xl">
              {event.title}
            </h1>
            {event.eventSource === "USER" && event.userId && (
              <Link
                to={`/users/${event.userId}`}
                className="inline-flex w-fit items-center gap-2 text-sm hover:underline"
              >
                <Avatar className="size-7 border border-white/40">
                  {event.userIconUrl && (
                    <AvatarImage
                      src={toIconImageUrl(event.userIconUrl)}
                      alt=""
                    />
                  )}
                  <AvatarFallback className="text-foreground">
                    {(event.userName ?? event.userId).slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-white/70">{tl`主催`}</span>
                <span className="font-bold">
                  {event.userName ?? event.userId}
                </span>
              </Link>
            )}

            {/* 残り日数・作品数・参加者数 */}
            <div className="grid grid-cols-3 gap-2">
              <div
                className={cn(
                  "col-span-1 flex flex-col justify-center rounded-2xl px-3 py-2.5",
                  countdown.isUrgent
                    ? "bg-amber-400 text-amber-950"
                    : "bg-white/15 backdrop-blur-sm",
                )}
              >
                <span className="font-bold text-[11px] opacity-80">
                  {countdown.label}
                </span>
                {countdown.number !== null ? (
                  // 360px 未満は「日」が次の行に落ちていたので、1 行に収めて少し小さくする
                  <span className="whitespace-nowrap font-black text-3xl tabular-nums leading-tight max-[359px]:text-2xl">
                    {countdown.number}
                    <span className="ml-0.5 font-bold text-sm">{tl`日`}</span>
                  </span>
                ) : (
                  <span className="font-black text-lg leading-tight">
                    {countdown.today}
                  </span>
                )}
              </div>
              <div className="flex flex-col justify-center rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
                <span className="font-bold text-[11px] opacity-80">
                  {tl`参加作品`}
                </span>
                <span className="font-black text-3xl tabular-nums leading-tight max-[359px]:text-2xl">
                  {event.worksCount.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col justify-center rounded-2xl bg-white/15 px-3 py-2.5 backdrop-blur-sm">
                <span className="font-bold text-[11px] opacity-80">
                  {tl({ message: `参加者`, context: "Creators" })}
                </span>
                <span className="font-black text-3xl tabular-nums leading-tight max-[359px]:text-2xl">
                  {participantCount > 0
                    ? participantCount.toLocaleString()
                    : "—"}
                </span>
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-sm text-white/80">
              <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
              {startAtText} 〜 {endAtText}
            </p>

            {participants.length > 0 && (
              <a
                href="#event-works"
                className="flex w-fit items-center gap-3 rounded-full bg-white/10 py-1.5 pr-4 pl-1.5 backdrop-blur-sm transition hover:bg-white/20"
              >
                <span className="-space-x-2 flex">
                  {participants.slice(0, 7).map((user) => (
                    <Avatar
                      key={user.id}
                      className="size-8 border-2 border-zinc-900"
                    >
                      <AvatarImage src={toIconImageUrl(user.iconUrl)} alt="" />
                      <AvatarFallback className="text-[10px] text-foreground">
                        {(user.name ?? "?").slice(0, 1)}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </span>
                <span className="font-bold text-sm">
                  {participantCount > 0
                    ? isEnded
                      ? tl`${participantCountText}人が参加`
                      : tl`${participantCountText}人が参加中`
                    : tl`みんなが参加中`}
                </span>
              </a>
            )}

            {event.tags.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-white/70 text-xs">
                  {tl`参加タグ（投稿時に付けると参加できます）`}
                </div>
                <div className="flex flex-wrap gap-2">
                  {event.tags.map((tag) => (
                    <div
                      key={tag}
                      className="flex items-center rounded-full bg-white text-zinc-900"
                    >
                      <Link
                        to={`/tags/${encodeURIComponent(tag)}`}
                        className="rounded-l-full py-1.5 pr-1 pl-3.5 font-bold text-sm"
                      >
                        #{tag}
                      </Link>
                      <EventTagCopyButton tag={tag} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto flex flex-col gap-2 pt-1">
              {!isEnded && (
                <Link
                  to={postUrl}
                  className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-linear-to-r from-rose-500 via-fuchsia-500 to-violet-600 px-4 py-2 text-center font-black text-[15px] text-white leading-tight sm:text-base shadow-[0_10px_30px_-8px_rgba(217,70,239,0.7)] transition hover:brightness-110 active:scale-[0.98] motion-reduce:transition-none"
                >
                  <PenLine className="size-5 shrink-0" aria-hidden="true" />
                  {hasJoined
                    ? tl`もう1作品投稿する`
                    : tl`このイベントに参加する（投稿する）`}
                </Link>
              )}
              {isEnded && hasRanking && (
                <a
                  href="#event-ranking"
                  className="flex h-14 items-center justify-center gap-2 rounded-full bg-linear-to-r from-amber-400 to-orange-500 px-6 font-black text-base text-white shadow-md"
                >
                  <Trophy className="size-5" aria-hidden="true" />
                  {tl`結果を見る`}
                </a>
              )}
              <div className="flex flex-wrap gap-2">
                <a
                  href={xShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-black px-4 font-bold text-sm text-white ring-1 ring-white/25 transition hover:bg-zinc-800"
                >
                  <XLogo className="size-4" />
                  {hasJoined ? tl`参加をXで報告` : tl`Xでシェア`}
                </a>
                <EventActionShare
                  slug={event.slug}
                  title={event.title}
                  announcementText={event.announcementText}
                />
                {isOwner && event.eventSource === "USER" && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 gap-2 rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    <Link to={`/events/${event.slug}/edit`}>
                      <Pencil className="size-4" />
                      {tl`編集`}
                    </Link>
                  </Button>
                )}
                {!isOwner &&
                  event.eventSource === "USER" &&
                  authContext.isLoggedIn && (
                    <UserEventReportDialog eventId={String(event.id)} />
                  )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 自分の参加作品（承認欲求: 自分の絵がイベントに並んでいるのを見せる） */}
      {hasJoined && (
        <section className="space-y-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4 md:p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold text-base md:text-lg">
              <BadgeCheck
                className="size-5 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              {tl`あなたの参加作品`}
              <span className="font-normal text-muted-foreground text-sm">
                {myWorks.length}
              </span>
            </h2>
            <a
              href={xShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 items-center gap-1.5 rounded-full bg-black px-4 font-bold text-white text-xs"
            >
              <XLogo className="size-3.5" />
              {tl`参加をXで報告`}
            </a>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
            {myWorks.map((work) => (
              <Link
                key={work.id}
                to={`/posts/${work.id}`}
                className="w-28 shrink-0 space-y-1 sm:w-36"
              >
                <div className="aspect-square overflow-hidden rounded-2xl bg-muted ring-2 ring-emerald-400">
                  {work.smallThumbnailImageURL && (
                    <img
                      src={work.smallThumbnailImageURL}
                      alt={work.title ?? ""}
                      className={cn(
                        "size-full object-cover",
                        !revealSensitiveThumbnails &&
                          isR18Work(work) &&
                          "blur-xl",
                      )}
                      loading="lazy"
                    />
                  )}
                </div>
                <p className="truncate font-bold text-xs">
                  {t.workTitle(work.title ?? "", work.enTitle ?? "", work)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 概要・参加方法・ランキング: 区切って読みやすく */}
      {(event.description ||
        event.participationGuide ||
        event.rankingEnabled) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,1fr)]">
          {event.description ? (
            <section className="space-y-3 rounded-3xl border bg-card p-5 md:p-6">
              <h2 className="flex items-center gap-2 font-bold text-lg">
                <span className="flex size-8 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <BookOpen className="size-4" aria-hidden="true" />
                </span>
                {tl`イベント概要`}
              </h2>
              <CollapsibleDescription html={event.description} />
            </section>
          ) : (
            <div className="hidden lg:block" />
          )}
          <div className="flex flex-col gap-4">
            {event.participationGuide && (
              <section className="space-y-3 rounded-3xl border bg-card p-5 md:p-6">
                <h2 className="flex items-center gap-2 font-bold text-lg">
                  <span className="flex size-8 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                    <ListChecks className="size-4" aria-hidden="true" />
                  </span>
                  {tl`参加方法・ルール`}
                </h2>
                <LinkifiedTextBlock
                  text={event.participationGuide}
                  className="text-sm leading-7"
                  linkClassName="break-all font-medium text-sky-600 underline underline-offset-2 hover:text-sky-700"
                />
              </section>
            )}
            {event.rankingEnabled && (
              <section className="space-y-2 rounded-3xl border border-amber-200 bg-linear-to-br from-amber-50 to-orange-50 p-5 md:p-6 dark:border-amber-900 dark:from-amber-950/40 dark:to-orange-950/30">
                <h2 className="flex items-center gap-2 font-bold text-lg">
                  <span className="flex size-8 items-center justify-center rounded-full bg-amber-400 text-white">
                    <Trophy className="size-4" aria-hidden="true" />
                  </span>
                  {tl`ランキング・入賞`}
                </h2>
                <p className="text-sm leading-7">
                  {event.rankingType === "LIKES"
                    ? tl`いいねが多い作品が上位になります。上位の作品はこのページで王冠付きで紹介されます。`
                    : tl`上位の作品はこのページで王冠付きで紹介されます。`}
                </p>
              </section>
            )}
            {!event.participationGuide && event.mainTag && (
              <section className="space-y-2 rounded-3xl border bg-card p-5 md:p-6">
                <h2 className="flex items-center gap-2 font-bold text-lg">
                  <span className="flex size-8 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                    <ListChecks className="size-4" aria-hidden="true" />
                  </span>
                  {tl`参加方法`}
                </h2>
                <p className="text-sm leading-7">
                  {tl`投稿するときにタグ「#${mainTag}」を付けるだけで参加できます。`}
                </p>
              </section>
            )}
          </div>
        </div>
      )}

      {hasRanking && (
        <div
          id="event-ranking"
          className="scroll-mt-20 rounded-3xl border border-amber-200 bg-linear-to-b from-amber-50/80 to-card p-4 md:p-6 dark:border-amber-900/60 dark:from-amber-950/30"
        >
          <EventAwardWorkList
            works={event.awardWorks}
            slug={event.slug}
            eventSource={event.eventSource}
            revealSensitiveThumbnails={
              isSensitivePage || revealSensitiveThumbnails
            }
          />
        </div>
      )}

      {topLikedWorks.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-amber-200 bg-linear-to-b from-amber-50/80 to-card p-4 md:p-6 dark:border-amber-900/60 dark:from-amber-950/30">
          <h2 className="flex items-center gap-2 font-bold text-lg md:text-xl">
            <Crown
              className="size-5 fill-[#F5C542] text-[#C98A0C]"
              aria-hidden="true"
            />
            {tl`いいねが多い参加作品`}
          </h2>
          <ol className="grid grid-cols-3 items-end gap-2 md:gap-4">
            {[1, 0, 2].map((index) => {
              const work = topLikedWorks[index]
              if (!work) return <li key={index} />
              const rank = index + 1
              return (
                <li
                  key={work.id}
                  className={cn(
                    "flex min-w-0 flex-col items-center gap-1.5",
                    rank === 1 ? "order-2" : rank === 2 ? "order-1" : "order-3",
                  )}
                >
                  <RankCrown
                    rank={rank}
                    className={rank === 1 ? "size-8" : "size-6"}
                  />
                  <Link
                    to={`/posts/${work.id}`}
                    className={cn(
                      "relative block w-full overflow-hidden rounded-2xl bg-muted ring-4",
                      isMedalRank(rank) && RANK_MEDAL_STYLES[rank].ring,
                      isMedalRank(rank) && RANK_MEDAL_STYLES[rank].glow,
                      rank === 1 ? "aspect-[3/4]" : "aspect-square",
                    )}
                  >
                    {work.smallThumbnailImageURL && (
                      <img
                        src={
                          work.largeThumbnailImageURL ??
                          work.smallThumbnailImageURL
                        }
                        alt={t.workTitle(
                          work.title ?? "",
                          work.enTitle ?? "",
                          work,
                        )}
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    )}
                    <RankMedalBadge
                      rank={rank}
                      className="absolute top-1.5 left-1.5"
                    />
                  </Link>
                  <p className="w-full truncate text-center font-bold text-xs md:text-sm">
                    {t.workTitle(work.title ?? "", work.enTitle ?? "", work)}
                  </p>
                  {work.user && (
                    <Link
                      to={`/users/${work.user.login ?? work.user.id}`}
                      className="flex min-h-6 max-w-full items-center gap-1 text-muted-foreground text-xs"
                    >
                      <Avatar className="size-5">
                        <AvatarImage
                          src={toIconImageUrl(work.user.iconUrl)}
                          alt=""
                        />
                        <AvatarFallback className="text-[9px]">
                          {(work.user.name ?? "?").slice(0, 1)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate">{work.user.name}</span>
                    </Link>
                  )}
                  <span className="flex items-center gap-1 font-bold text-rose-600 text-xs dark:text-rose-400">
                    <Heart
                      className="size-3.5 fill-current"
                      aria-hidden="true"
                    />
                    {(work.likesCount ?? 0).toLocaleString()}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <section
        id="event-works"
        className="scroll-mt-20 space-y-4 rounded-3xl border bg-card p-4 md:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-xl md:text-2xl">
            {tl`参加作品`}
            <span className="ml-2 font-normal text-base text-muted-foreground">
              {tl`${worksCountText}件`}
            </span>
          </h2>
        </div>

        {event.works.length === 0 && data.page === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
            <p className="text-muted-foreground text-sm">
              {isEnded
                ? tl`参加作品はありませんでした`
                : tl`まだ参加作品がありません。最初の1作品を投稿して一番乗りしよう！`}
            </p>
            {!isEnded && (
              <Link to={postUrl} className={appPillTabClassName(true)}>
                <PenLine className="mr-1.5 size-4" aria-hidden="true" />
                {tl`このイベントに参加する`}
              </Link>
            )}
          </div>
        ) : (
          <EventWorkList
            works={event.works}
            basePath={isSensitivePage ? "/r/events" : "/events"}
            isSensitivePage={isSensitivePage}
            defaultRatings={
              isSensitivePage
                ? SENSITIVE_EVENT_WORK_RATINGS
                : DEFAULT_EVENT_WORK_RATINGS
            }
            maxCount={event.worksCount}
            page={data.page}
            slug={event.slug}
            eventSource={event.eventSource}
            sort={worksOrderDeskAsc}
            orderBy={workOrderBy}
            workType={workType}
            rating={rating}
            sumWorksCount={event.worksCount}
            sortVariant="chips"
            chipSortTypes={workSortTabs}
            onChangeOrderBy={(orderBy) =>
              updateWorkParams({
                WorkOrderby: orderBy,
                worksOrderDeskAsc: "DESC",
              })
            }
            toolbarStart={
              event.slug ? (
                <SensitiveToggle
                  targetUrl={
                    isSensitivePage
                      ? `/events/${event.slug}`
                      : `/r/events/${event.slug}`
                  }
                  renderTrigger={({ isR18Mode, onToggle }) => (
                    <EventRatingSegment
                      isR18Mode={isR18Mode}
                      onToggle={onToggle}
                    />
                  )}
                />
              ) : undefined
            }
            toolbarEnd={
              canContainSensitiveWorks ? (
                <div className="flex shrink-0 items-center gap-2">
                  <Switch
                    id={revealSwitchId}
                    checked={revealSensitiveThumbnails}
                    onCheckedChange={setRevealSensitiveThumbnails}
                  />
                  <Label
                    htmlFor={revealSwitchId}
                    className="cursor-pointer font-normal text-muted-foreground"
                  >
                    {tl`R18のモザイクを外す`}
                  </Label>
                </div>
              ) : undefined
            }
            setWorkType={(value) => updateWorkParams({ workType: value })}
            setRating={(value) => updateWorkParams({ rating: value })}
            setSort={(value) => updateWorkParams({ worksOrderDeskAsc: value })}
            onClickTitleSortButton={sortBy("NAME")}
            onClickLikeSortButton={sortBy("LIKES_COUNT")}
            onClickBookmarkSortButton={sortBy("BOOKMARKS_COUNT")}
            onClickCommentSortButton={sortBy("COMMENTS_COUNT")}
            onClickViewSortButton={sortBy("VIEWS_COUNT")}
            onClickAccessTypeSortButton={sortBy("ACCESS_TYPE")}
            onClickDateSortButton={sortBy("DATE_CREATED")}
            onClickWorkTypeSortButton={sortBy("WORK_TYPE")}
            onClickIsPromotionSortButton={sortBy("IS_PROMOTION")}
            revealSensitiveThumbnails={
              isSensitivePage || revealSensitiveThumbnails
            }
          />
        )}
      </section>

      {/* 一覧を見終わったあとにも参加ボタン */}
      {!isEnded && event.works.length > 0 && (
        <section className="relative flex flex-col items-center gap-3 overflow-hidden rounded-3xl bg-linear-to-br from-rose-500 via-fuchsia-500 to-violet-600 px-5 py-9 text-center text-white">
          <Sparkles className="size-7" aria-hidden="true" />
          <h2 className="font-black text-xl">
            {hasJoined
              ? tl`もう1作品、参加してみよう`
              : tl`あなたの作品もここに並べよう`}
          </h2>
          {event.mainTag && (
            <p className="text-sm text-white/90">
              {tl`投稿時にタグ「#${mainTag}」を付けると参加できます`}
            </p>
          )}
          <Link
            to={postUrl}
            className="flex h-12 items-center gap-2 rounded-full bg-white px-7 font-black text-fuchsia-700 shadow-md transition hover:bg-white/90"
          >
            <PenLine className="size-4" aria-hidden="true" />
            {tl`このイベントに参加する（投稿する）`}
          </Link>
        </section>
      )}
    </div>
  )
}

function XLogo(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={props.className}
      fill="currentColor"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

const eventDetailQuery = graphql(
  `query EventDetail($slug: String!, $offset: Int!, $limit: Int!, $where: WorksWhereInput!, $isSensitive: Boolean!, $indexLocales: [String!], $locale: String!) {
    appEvent(slug: $slug) {
      id
      description
      title
      sourceLocale
      titleTranslations {
        locale
        text
      }
      descriptionTranslations {
        locale
        text
      }
      indexTitleTranslations: titleTranslations(locales: $indexLocales) {
        locale
        text
      }
      slug
      thumbnailImageUrl: localizedThumbnailImageUrl(locale: $locale)
      headerImageUrl: localizedHeaderImageUrl(locale: $locale)
      startAt
      endAt
      tag
      worksCount
      wayToJoin
      status
      remainingDays
      works(offset: $offset, limit: $limit, where: $where) {
        ...EventWorkListItem
      }
      awardWorks(offset: 0, limit: 20, isSensitive: $isSensitive) {
        ...EventAwardWorkListItem
      }
    }
    userEvent(slug: $slug) {
      id
      title
      slug
      description
      sourceLocale
      titleTranslations {
        locale
        text
      }
      descriptionTranslations {
        locale
        text
      }
      indexTitleTranslations: titleTranslations(locales: $indexLocales) {
        locale
        text
      }
      thumbnailImageUrl
      headerImageUrl
      startAt
      endAt
      mainTag
      tags
      status
      remainingDays
      entryCount
      participantCount
      rankingEnabled
      rankingType
      participationGuide
      announcementText
      ratings
      isSensitive
      isOfficial
      userId
      userName
      userIconUrl
      works(offset: $offset, limit: $limit, where: $where) {
        ...EventWorkListItem
      }
      awardWorks(offset: 0, limit: 20, isSensitive: $isSensitive) {
        ...EventAwardWorkListItem
      }
    }
  }`,
  [EventWorkListItemFragment, EventAwardWorkListItemFragment],
)
