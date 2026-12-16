import { NetworkStatus, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql, type ResultOf } from "gql.tada"
import { Loader2Icon, NotebookPenIcon, SparklesIcon } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useMediaQuery } from "usehooks-ts"
import {
  AI_EVALUATOR_AVATARS,
  AI_EVALUATOR_META,
  AI_EVALUATOR_PERSONALITIES,
  type AiEvaluatorPersonality,
  toScoreBand,
} from "~/components/ai-evaluation/ai-evaluation-personas"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const PAGE_SIZE = 20

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 開いたときに選ぶ評価者 */
  personality: AiEvaluatorPersonality
  /** 今見ている作品（一覧で印を付ける） */
  currentWorkId?: string
  /** 今見ている作品が R18 か（R18 の作品から開いたら R18 の一覧から始める） */
  isCurrentSensitive?: boolean
}

/**
 * 評価ノート: AI 評価者（ぴくたーちゃんなど）が最近評価した作品を新しい順に並べる。
 * 作品ページの AI 評価のアイコンから開く。評価者は上の丸いアイコンで切り替えられる。
 * PC は右から、スマホは下から出す
 */
export function AiEvaluationHistorySheet(props: Props) {
  const { t, i18n } = useLingui()
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const isR18Allowed = useR18Allowed()
  const [personality, setPersonality] = useState(props.personality)
  const [isSensitive, setIsSensitive] = useState(
    props.isCurrentSensitive === true && isR18Allowed,
  )

  // 開き直したら、押したアイコンの評価者から始める
  useEffect(() => {
    if (props.open) {
      setPersonality(props.personality)
      setIsSensitive(props.isCurrentSensitive === true && isR18Allowed)
    }
  }, [props.open, props.personality, props.isCurrentSensitive, isR18Allowed])

  const meta = AI_EVALUATOR_META[personality]

  return (
    <Sheet open={props.open} onOpenChange={props.onOpenChange}>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className={cn(
          "flex flex-col gap-0 p-0",
          isDesktop ? "w-full sm:max-w-md" : "h-[88dvh] rounded-t-2xl",
        )}
        data-testid="ai-evaluation-history-sheet"
      >
        <SheetHeader
          className={cn(
            "space-y-0 border-b bg-gradient-to-br px-4 pt-4 pb-3 text-left",
            meta.accent,
          )}
        >
          <div className="flex items-center gap-3 pr-8">
            <img
              src={AI_EVALUATOR_AVATARS[personality]}
              alt=""
              className="size-14 shrink-0 rounded-full border-2 border-background object-cover shadow-md"
              width={56}
              height={56}
            />
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-muted-foreground text-xs">
                <NotebookPenIcon className="size-3.5" />
                {t`評価ノート`}
              </p>
              <SheetTitle className="truncate text-lg">
                {i18n._(meta.name)}
              </SheetTitle>
            </div>
          </div>
          <SheetDescription className="mt-2 text-foreground/80 text-xs leading-relaxed">
            {i18n._(meta.tagline)}
          </SheetDescription>

          {/* 評価者の切り替え */}
          <div
            className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label={t`評価者を選ぶ`}
          >
            {AI_EVALUATOR_PERSONALITIES.map((value) => {
              const isSelected = value === personality
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setPersonality(value)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs transition-colors",
                    isSelected
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background/80 hover:bg-muted",
                  )}
                  data-testid={`ai-evaluator-${value}`}
                >
                  <img
                    src={AI_EVALUATOR_AVATARS[value]}
                    alt=""
                    className="size-6 rounded-full object-cover"
                    width={24}
                    height={24}
                  />
                  {i18n._(AI_EVALUATOR_META[value].name)}
                </button>
              )
            })}
          </div>

          {isR18Allowed && (
            <div className="mt-2 inline-flex w-fit rounded-full bg-background/80 p-0.5 text-xs">
              {[
                { value: false, label: t`全年齢` },
                { value: true, label: t`R18` },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={isSensitive === item.value}
                  onClick={() => setIsSensitive(item.value)}
                  className={cn(
                    "min-h-6 rounded-full px-3 transition-colors",
                    isSensitive === item.value
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </SheetHeader>

        {props.open && (
          <AiEvaluationHistoryList
            key={`${personality}:${isSensitive}`}
            personality={personality}
            isSensitive={isSensitive}
            currentWorkId={props.currentWorkId}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

type Item = ResultOf<
  typeof botEvaluationsQuery
>["botEvaluations"]["items"][number]

const dayKey = (seconds: number) => {
  const date = new Date(seconds * 1000)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function AiEvaluationHistoryList(props: {
  personality: AiEvaluatorPersonality
  isSensitive: boolean
  currentWorkId?: string
}) {
  const { t, i18n } = useLingui()
  const { data, loading, error, fetchMore, networkStatus, refetch } = useQuery(
    botEvaluationsQuery,
    {
      variables: {
        personality: props.personality,
        isSensitive: props.isSensitive,
        limit: PAGE_SIZE,
        before: null,
      },
      notifyOnNetworkStatusChange: true,
    },
  )
  const page = data?.botEvaluations
  const items = page?.items ?? []
  const nextBefore = page?.nextBefore ?? null
  const isFetchingMore = networkStatus === NetworkStatus.fetchMore

  const loadMore = () => {
    if (nextBefore === null || isFetchingMore) return
    void fetchMore({
      variables: { before: nextBefore },
      updateQuery: (previous, { fetchMoreResult }) => {
        if (!fetchMoreResult) return previous
        const seen = new Set(previous.botEvaluations.items.map((i) => i.id))
        return {
          botEvaluations: {
            ...fetchMoreResult.botEvaluations,
            items: [
              ...previous.botEvaluations.items,
              ...fetchMoreResult.botEvaluations.items.filter(
                (i) => !seen.has(i.id),
              ),
            ],
          },
        }
      },
    })
  }

  // 下まで来たら続きを読む（少ない評価者は 1 回で数件しか見つからないので、見えている間は読み続ける）
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const element = sentinelRef.current
    if (!element || nextBefore === null) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore()
      },
      { rootMargin: "300px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  })

  const average = useMemo(() => {
    const scores = items.flatMap((i) =>
      typeof i.overallScore === "number" ? [i.overallScore] : [],
    )
    if (scores.length === 0) return null
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  }, [items])
  const best = useMemo(
    () =>
      items.reduce<Item | null>(
        (top, item) =>
          (item.overallScore ?? -1) > (top?.overallScore ?? -1) ? item : top,
        null,
      ),
    [items],
  )

  const today = dayKey(Date.now() / 1000)
  const yesterday = dayKey(Date.now() / 1000 - 86400)
  const dayLabel = (seconds: number) => {
    const key = dayKey(seconds)
    if (key === today) return t`今日`
    if (key === yesterday) return t`昨日`
    return i18n.date(new Date(seconds * 1000), {
      month: "short",
      day: "numeric",
      weekday: "short",
    })
  }
  let lastDay = ""

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
      {items.length > 0 && average !== null && (
        <div className="sticky top-0 z-10 -mx-4 flex items-center gap-3 border-b bg-background/95 px-4 py-2 text-xs backdrop-blur">
          <SparklesIcon className="size-3.5 shrink-0 text-amber-500" />
          <span className="text-muted-foreground">
            {t`直近 ${items.length} 件の平均`}{" "}
            <span className={cn("font-bold", toScoreBand(average).text)}>
              {average}
            </span>
          </span>
          {best?.overallScore != null && (
            <span className="ml-auto text-muted-foreground">
              {t`最高`}{" "}
              <span
                className={cn("font-bold", toScoreBand(best.overallScore).text)}
              >
                {best.overallScore}
              </span>
            </span>
          )}
        </div>
      )}

      {loading && items.length === 0 && (
        <div
          role="status"
          aria-label={t`読み込み中`}
          className="mt-4 space-y-3"
        >
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex animate-pulse gap-3">
              <div className="size-20 shrink-0 rounded-xl bg-muted" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3 w-2/3 rounded bg-muted" />
                <div className="h-3 w-full rounded bg-muted" />
                <div className="h-3 w-4/5 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && items.length === 0 && (
        <div className="mt-8 space-y-2 text-center text-muted-foreground text-sm">
          <p>{t`読み込めませんでした`}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-6 rounded-full border px-3 text-xs hover:bg-muted"
          >
            {t`もう一度読み込む`}
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && nextBefore === null && (
        <p className="mt-8 text-center text-muted-foreground text-sm">
          {t`まだ公開されている評価がありません`}
        </p>
      )}

      <ol className="mt-1">
        {items.map((item) => {
          const work = item.work
          if (!work) return null
          const label = dayLabel(item.createdAt)
          const header = label !== lastDay ? label : null
          lastDay = label
          const score = item.overallScore
          const band = score === null ? null : toScoreBand(score)
          const isCurrent = work.id === props.currentWorkId
          const comment = item.comment?.trim() ?? ""
          return (
            <li key={item.id}>
              {header && (
                <p className="pt-4 pb-1.5 font-semibold text-muted-foreground text-xs">
                  {header}
                </p>
              )}
              <Link
                to={`${work.isSensitive ? "/r" : ""}/posts/${work.id}`}
                className={cn(
                  "group mb-2 flex gap-3 rounded-2xl border bg-card p-2 transition-colors hover:border-foreground/30 hover:bg-muted/40",
                  isCurrent && "border-primary ring-1 ring-primary",
                )}
                data-testid="ai-evaluation-history-item"
              >
                <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <img
                    src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                    alt={work.title}
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  {band && score !== null && (
                    <span
                      className="absolute right-1 bottom-1 flex size-8 items-center justify-center rounded-full bg-background font-black text-xs tabular-nums shadow"
                      style={{ boxShadow: `inset 0 0 0 2.5px ${band.ring}` }}
                    >
                      {score}
                    </span>
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate font-semibold text-sm">
                      {work.title || t`無題`}
                    </span>
                    {isCurrent && (
                      <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
                        {t`この作品`}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    {work.user && (
                      <>
                        <img
                          src={toResizedImageUrl(work.user.iconUrl, 96)}
                          alt=""
                          className="size-4 rounded-full object-cover"
                          loading="lazy"
                        />
                        <span className="min-w-0 truncate">
                          {work.user.name}
                        </span>
                      </>
                    )}
                    {band && (
                      <span
                        className={cn(
                          "ml-auto shrink-0 font-medium",
                          band.text,
                        )}
                      >
                        {i18n._(band.label)}
                      </span>
                    )}
                  </span>
                  {comment && (
                    <span className="mt-0.5 line-clamp-2 text-foreground/80 text-xs leading-relaxed">
                      {comment}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      {nextBefore !== null && items.length > 0 && (
        <div ref={sentinelRef} className="flex justify-center py-3">
          {isFetchingMore ? (
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          ) : (
            <button
              type="button"
              onClick={loadMore}
              className="min-h-8 rounded-full border px-4 text-muted-foreground text-xs hover:bg-muted"
            >
              {t`もっと前の評価を見る`}
            </button>
          )}
        </div>
      )}
      {nextBefore !== null && items.length === 0 && !loading && (
        // 少ない評価者で最初の範囲に見つからなかったとき
        <div ref={sentinelRef} className="flex justify-center py-6">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      )}
      {nextBefore === null && items.length > 0 && (
        <p className="py-4 text-center text-muted-foreground text-xs">
          {t`ここまでです`}
        </p>
      )}
    </div>
  )
}

const botEvaluationsQuery = graphql(
  `query BotEvaluations($personality: BotPersonality!, $isSensitive: Boolean, $before: ID, $limit: Int) {
    botEvaluations(personality: $personality, isSensitive: $isSensitive, before: $before, limit: $limit) {
      nextBefore
      items {
        id
        createdAt
        overallScore
        comment
        work {
          id
          title
          isSensitive
          smallThumbnailImageURL
          user {
            id
            name
            iconUrl
          }
        }
      }
    }
  }`,
)
