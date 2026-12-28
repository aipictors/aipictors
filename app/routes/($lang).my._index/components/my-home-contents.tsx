import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  BanknoteIcon,
  BookmarkIcon,
  BoxIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  CoinsIcon,
  CrownIcon,
  EyeIcon,
  HeartIcon,
  ImageIcon,
  MessageCircleIcon,
  PenLineIcon,
  PlusIcon,
  SettingsIcon,
  SparklesIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { DailyPostBonusCard } from "~/components/daily-post-bonus/daily-post-bonus-card"
import { Skeleton } from "~/components/ui/skeleton"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { useCreatorRewardSummary } from "~/hooks/use-creator-reward-earnings"
import { useHideCoinSupport } from "~/hooks/use-hide-coin-support"
import { useLocale } from "~/hooks/use-locale"
import { formatYen, isPayoutAccountRequired } from "~/lib/creator-rewards"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { Link } from "~/lib/app/locale-router"
import { fetchMyUserModels } from "~/lib/user-models/client"
import {
  formatModelQuotaBytes,
  type MyUserModelsResult,
  monthlyLimitOf,
  monthlyUsedOf,
  type UserModel,
} from "~/lib/user-models/types"
import { cn } from "~/lib/utils"
import { MyStatsTimeline } from "~/routes/($lang).my._index/components/my-stats-timeline"
import { SupportRankingSection } from "~/routes/($lang).settings.points/components/support-ranking-section"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type MyEventsPreviewQueryData = {
  userEvents: Array<{
    id: string
    slug: string
    title: string
    mainTag: string
    status: string
    visibilityType: string
    startAt: number
    endAt: number
    entryCount: number
    participantCount: number
  }>
}

const PASS_NAMES: Record<string, MessageDescriptor> = {
  LITE: msg({ message: `ライト`, context: "Lite" }),
  STANDARD: msg`スタンダード`,
  PREMIUM: msg`プレミアム`,
  TWO_DAYS: msg`2日プラン`,
  FIVE_DAYS: msg`5日プラン`,
}

const formatNumber = (value: number | null | undefined) =>
  (value ?? 0).toLocaleString()

/**
 * 日付（日本時間、YYYY.MM.DD）。サーバーとブラウザで同じ文字にする
 */
const formatDate = (unixSeconds: number) => {
  const date = new Date((unixSeconds + 9 * 60 * 60) * 1000)
  return `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.${String(date.getUTCDate()).padStart(2, "0")}`
}

/**
 * マイページのホーム
 * - いまの状態（プラン・コイン・モデル枠・フォロワー）を最初に一覧できるようにする
 * - 取得はすべて並行（以前は 1 つずつ待っていた）。届くまでは枠だけ出して、ページ全体は待たせない
 */
export function DashboardHomeContents() {
  const { t: tl, i18n } = useLingui()
  const auth = useContext(AuthContext)
  const skip = auth.isLoading || auth.isNotLoggedIn || !auth.userId

  const viewer = useQuery(viewerUserQuery, { skip })
  const user = viewer.data?.viewer?.user
  const pass = viewer.data?.viewer?.currentPass

  const latestWorks = useQuery(latestWorksQuery, {
    skip,
    variables: {
      offset: 0,
      limit: 8,
      where: {
        userId: auth.userId ?? "",
        orderBy: "DATE_CREATED",
        sort: "DESC",
      },
    },
  })

  const topWorks = useQuery(topWorksQuery, {
    skip,
    variables: {
      offset: 0,
      limit: 3,
      where: {
        userId: auth.userId ?? "",
        orderBy: "LIKES_COUNT",
        sort: "DESC",
      },
    },
  })

  const myEvents = useQuery<MyEventsPreviewQueryData>(
    // biome-ignore lint/suspicious/noExplicitAny: gql.tada の型が UserEventsWhereInput を持たないため
    myEventsPreviewQuery as any,
    {
      skip,
      variables: {
        offset: 0,
        limit: 3,
        where: { onlyMine: true, sort: "NEWEST" },
      },
    },
  )

  const coins = useCoinBalance()
  const models = useMyUserModels(!skip)
  const rewards = useCreatorRewardSummary(!skip)

  // 動くヘッダーは Aipictors+ に入っている間だけ動かす（ユーザーページと同じ）
  const headerImageUrl = user?.headerImageUrl
    ? pass
      ? user.headerImageUrl
      : (toResizedImageUrl(user.headerImageUrl, 1280, { still: true }) ??
        user.headerImageUrl)
    : null

  const passName = pass?.type ? PASS_NAMES[pass.type] : undefined
  const planName = pass?.type
    ? passName
      ? i18n._(passName)
      : pass.type
    : tl`フリー`

  return (
    <div className="space-y-8 pb-12">
      {/* プロフィール */}
      <section className="overflow-hidden rounded-2xl border bg-card">
        {/* ヘッダー画像はユーザーページと同じ 3:1（設定画面の切り抜き 1200×400 と同じ比率）。
            以前は高さを決め打ちにしていて、画像の上下が大きく切れていた */}
        <div className="relative aspect-[3/1] w-full overflow-hidden bg-gradient-to-r from-sky-400/40 via-violet-400/40 to-pink-400/40">
          {headerImageUrl && (
            <img
              src={headerImageUrl}
              alt=""
              className="absolute inset-0 size-full object-cover"
              width={1200}
              height={400}
              decoding="async"
            />
          )}
        </div>
        <div className="flex flex-col gap-4 px-4 pb-4 md:flex-row md:items-end md:justify-between md:px-6">
          {/* アイコンだけをヘッダー画像に重ね、名前は必ず画像の下に置く（スマホで名前が画像と重なって読みにくかった）。
              ヘッダー画像は relative / absolute で描かれるので、アイコンにも relative z-10 を付けないと画像の下に隠れる */}
          <div className="flex items-end gap-3">
            <div className="relative z-10 -mt-10 size-20 shrink-0 overflow-hidden rounded-full border-4 border-card bg-muted md:-mt-12 md:size-24">
              {user ? (
                <img
                  src={toResizedImageUrl(withIconUrlFallback(user.iconUrl), 96)}
                  srcSet={toResizedImageDensitySrcSet(
                    withIconUrlFallback(user.iconUrl),
                    96,
                  )}
                  alt={user.name}
                  className="size-full object-cover"
                  width={96}
                  height={96}
                />
              ) : null}
            </div>
            <div className="min-w-0 pb-1">
              {user ? (
                <>
                  <p className="truncate font-bold text-lg md:text-xl">
                    {user.name}
                  </p>
                  <p className="truncate text-muted-foreground text-sm">
                    @{user.login}
                  </p>
                </>
              ) : (
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-20" />
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <QuickAction to="/new/image" icon={PlusIcon} primary>
              {tl`投稿する`}
            </QuickAction>
            <QuickAction to="/generation" icon={SparklesIcon}>
              {tl`生成する`}
            </QuickAction>
            {user && (
              <QuickAction to={`/users/${user.login}`} icon={UserIcon}>
                {tl`プロフィール`}
              </QuickAction>
            )}
            <QuickAction to="/settings/profile" icon={SettingsIcon}>
              {tl`設定`}
            </QuickAction>
          </div>
        </div>
      </section>

      {/* 今日の投稿ボーナス */}
      <DailyPostBonusCard />

      {/* いまの状態 */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatusCard
          to="/plus"
          icon={CrownIcon}
          label={tl`プラン`}
          isLoading={viewer.loading}
          value={planName}
          sub={
            pass?.periodEnd
              ? tl`${formatDate(pass.periodEnd)} まで`
              : tl`プランを見る`
          }
        />
        <StatusCard
          to="/settings/points"
          icon={CoinsIcon}
          label={tl`コイン`}
          isLoading={coins.isLoading}
          value={formatNumber(
            (coins.balance?.freeCoinsBalance ?? 0) +
              (coins.balance?.premiumCoinsBalance ?? 0),
          )}
          sub={tl`無料 ${formatNumber(coins.balance?.freeCoinsBalance)}・プレミアム ${formatNumber(coins.balance?.premiumCoinsBalance)}`}
        />
        <StatusCard
          to="/settings/models"
          icon={BoxIcon}
          label={tl`今月のモデル枠`}
          isLoading={models.isLoading}
          value={
            models.data
              ? `${formatModelQuotaBytes(monthlyUsedOf(models.data))} / ${formatModelQuotaBytes(monthlyLimitOf(models.data))}`
              : "-"
          }
          progress={
            models.data && monthlyLimitOf(models.data) > 0
              ? monthlyUsedOf(models.data) / monthlyLimitOf(models.data)
              : undefined
          }
        />
        <StatusCard
          to={user ? `/users/${user.login}` : "/my"}
          icon={UsersIcon}
          label={tl`フォロワー`}
          isLoading={viewer.loading}
          value={formatNumber(user?.followersCount)}
          sub={tl`フォロー ${formatNumber(user?.followCount)}`}
        />
      </section>

      {/* 収益の受け取り（推しの報酬）。参加・口座の登録・金額をここから */}
      <CreatorRewardsCard {...rewards} />

      {/* 実績 */}
      <Section title={tl({ message: `実績`, context: "Stats" })}>
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-6">
          <StatTile
            icon={ImageIcon}
            label={tl({ message: `投稿`, context: "Posts" })}
            value={user?.worksCount}
            isLoading={viewer.loading}
          />
          <StatTile
            icon={HeartIcon}
            label={tl`もらったいいね`}
            value={user?.receivedLikesCount}
            isLoading={viewer.loading}
          />
          <StatTile
            icon={EyeIcon}
            label={tl`見られた数`}
            value={user?.receivedViewsCount}
            isLoading={viewer.loading}
          />
          <StatTile
            icon={HeartIcon}
            label={tl`いいねした`}
            value={user?.createdLikesCount}
            isLoading={viewer.loading}
          />
          <StatTile
            icon={BookmarkIcon}
            label={tl`ブックマーク`}
            value={user?.createdBookmarksCount}
            isLoading={viewer.loading}
          />
          <StatTile
            icon={MessageCircleIcon}
            label={tl`コメント`}
            value={user?.createdCommentsCount}
            isLoading={viewer.loading}
          />
        </div>
      </Section>

      {/* 推移（閲覧・いいね・コメント・支援を日別/月別で） */}
      <Section title={tl`推移`}>
        <MyStatsTimeline skip={skip} />
      </Section>

      {/* 作品 */}
      <Section
        title={tl`最近の作品`}
        action={{ to: "/my/posts", label: tl`すべて管理` }}
      >
        {latestWorks.loading ? (
          <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
            {Array.from({ length: 8 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
        ) : (latestWorks.data?.works.length ?? 0) === 0 ? (
          <EmptyState
            text={tl`まだ作品がありません`}
            action={{
              to: "/new/image",
              label: tl`最初の作品を投稿`,
            }}
          />
        ) : (
          <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
            {latestWorks.data?.works.map((work) => (
              <Link
                key={work.id}
                to={`/posts/${work.id}`}
                className="group relative aspect-square overflow-hidden rounded-xl bg-muted"
              >
                <img
                  src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                  alt={work.title}
                  className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  width={200}
                  height={200}
                  loading="lazy"
                  decoding="async"
                />
                <span className="absolute right-1 bottom-1 inline-flex items-center gap-0.5 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] text-white">
                  <HeartIcon className="size-2.5 fill-current" />
                  {formatNumber(work.likesCount)}
                </span>
              </Link>
            ))}
          </div>
        )}

        {(topWorks.data?.works.length ?? 0) > 0 && (
          <div className="mt-4 space-y-2">
            <p className="font-medium text-muted-foreground text-xs">
              {tl`いいねが多い作品`}
            </p>
            <ol className="grid gap-2 md:grid-cols-3">
              {topWorks.data?.works.map((work, index) => (
                <li key={work.id}>
                  <Link
                    to={`/posts/${work.id}`}
                    className="flex items-center gap-3 rounded-xl border bg-card p-2 transition-colors hover:bg-muted/50"
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full font-bold text-white text-xs",
                        index === 0
                          ? "bg-amber-400"
                          : index === 1
                            ? "bg-slate-400"
                            : "bg-orange-400",
                      )}
                    >
                      {index + 1}
                    </span>
                    <img
                      src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                      alt={work.title}
                      className="size-11 shrink-0 rounded-lg object-cover"
                      width={44}
                      height={44}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">
                        {work.title}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {formatNumber(work.likesCount)}{" "}
                        {tl({ message: `いいね`, context: "likes" })}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Section>

      {/* 登録したモデル */}
      <Section
        title={tl`登録したモデル`}
        action={{ to: "/settings/models", label: tl`管理` }}
      >
        {models.isLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
              <Skeleton key={i} className="h-40 rounded-2xl" />
            ))}
          </div>
        ) : (models.data?.models.length ?? 0) === 0 ? (
          <EmptyState
            text={tl`自分のモデルや LoRA を登録すると、生成で使えるようになります`}
            action={{
              to: "/models/upload",
              label: tl`モデルを登録`,
            }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {models.data?.models.slice(0, 8).map((model) => (
              <ModelCard key={model.id} model={model} />
            ))}
            <Link
              to="/models/upload"
              className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed text-muted-foreground text-sm transition-colors hover:bg-muted/50 hover:text-foreground"
            >
              <PlusIcon className="size-5" />
              {tl`モデルを登録`}
            </Link>
          </div>
        )}
      </Section>

      {/* イベント */}
      <Section
        title={tl`マイイベント`}
        action={{ to: "/my/events", label: tl`すべて` }}
      >
        {myEvents.loading ? (
          <Skeleton className="h-24 rounded-2xl" />
        ) : (myEvents.data?.userEvents.length ?? 0) === 0 ? (
          <EmptyState
            text={tl`まだイベントを作成していません。企画を作るとここで管理できます`}
            action={{
              to: "/events/new",
              label: tl`イベントを作成`,
            }}
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {myEvents.data?.userEvents.map((event) => (
              <Link
                key={event.id}
                to={
                  event.visibilityType === "DRAFT"
                    ? `/events/${event.slug}/edit`
                    : `/events/${event.slug}`
                }
                className="space-y-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-muted/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 font-medium text-sm">
                    {event.title}
                  </p>
                  <EventStatus
                    status={event.status}
                    visibilityType={event.visibilityType}
                  />
                </div>
                <p className="text-muted-foreground text-xs">
                  #{event.mainTag}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDaysIcon className="size-3.5" />
                    {formatDate(event.startAt)} - {formatDate(event.endAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <TrophyIcon className="size-3.5" />
                    {event.entryCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UsersIcon className="size-3.5" />
                    {event.participantCount}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Section>

      <SupportRankingSection />
    </div>
  )
}

/**
 * 自分が登録したモデル（/api/user-models/mine）
 */
function useMyUserModels(enabled: boolean) {
  const [data, setData] = useState<MyUserModelsResult | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    setIsLoading(true)
    fetchMyUserModels()
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setData(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return { data, isLoading }
}

function Section(props: {
  title: string
  action?: { to: string; label: string }
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-base">{props.title}</h2>
        {props.action && (
          <Link
            to={props.action.to}
            className="inline-flex min-h-6 items-center gap-0.5 text-muted-foreground text-sm transition-colors hover:text-foreground"
          >
            {props.action.label}
            <ChevronRightIcon className="size-4" />
          </Link>
        )}
      </div>
      {props.children}
    </section>
  )
}

function QuickAction(props: {
  to: string
  icon: React.ComponentType<{ className?: string }>
  primary?: boolean
  children: React.ReactNode
}) {
  const Icon = props.icon
  return (
    <Link
      to={props.to}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-4 font-medium text-sm transition-colors",
        props.primary
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "border bg-background hover:bg-muted",
      )}
    >
      <Icon className="size-4" />
      {props.children}
    </Link>
  )
}

function CreatorRewardsCard(props: ReturnType<typeof useCreatorRewardSummary>) {
  const { t: tl } = useLingui()
  const locale = useLocale()
  const isHideCoinSupport = useHideCoinSupport()
  const summary = props.summary
  if (!props.isLoading && (!summary || !summary.config.enabled)) return null
  // 推しを表示しない設定の人には、参加していない報酬（推しの換金）の案内は出さない。参加済みなら残高があるので出す
  if (isHideCoinSupport && !summary?.joined) return null
  const b = summary?.balances
  const pendingYen = b ? b.holdingYen + b.availableYen + b.inPayoutYen : 0
  const closeDays = summary
    ? (summary.config.closeDays ?? [summary.config.closeDay]).join(
        locale === DEFAULT_LOCALE ? "日・" : " and ",
      )
    : ""
  const minYenText = summary ? formatYen(summary.config.minYen, locale) : ""
  const step = !summary?.joined
    ? {
        title: tl`推しの応援を、円で受け取れます`,
        body: tl`ファンが買ったコインであなたを推してもらうと、1,000 コインにつき 500 円があなたの口座に振り込まれます。参加は無料です。`,
        action: tl`参加する`,
      }
    : !summary.profile?.payoutReady && !isPayoutAccountRequired(summary)
      ? {
          // 振込の最低額に届くまでは口座の登録は任意
          title: tl`推しの報酬を記録しています`,
          body: tl`${minYenText} たまったら口座の登録をご案内します。いつでも先に登録しておけます。`,
          action: tl`明細を見る`,
        }
      : !summary.profile?.payoutReady
        ? {
            title: tl`口座を登録すると受け取れます`,
            body: tl`お金を受け取る銀行口座を登録すると、毎月決まった日に自動で振り込まれます。`,
            action: tl({
              message: `口座を登録する`,
              context: "Register account",
            }),
          }
        : {
            title: tl`口座の登録は完了しています`,
            body: tl`毎月 ${closeDays}日に締めて振り込みます。`,
            action: tl`明細を見る`,
          }
  return (
    <section>
      <Link
        to="/settings/creator-rewards"
        className="group flex flex-col gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 transition-colors hover:bg-emerald-500/10 md:flex-row md:items-center md:justify-between"
      >
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 text-xs dark:text-emerald-300">
            <BanknoteIcon className="size-4" />
            {tl`収益の受け取り`}
          </p>
          {props.isLoading ? (
            <Skeleton className="h-5 w-48" />
          ) : (
            <>
              <p className="font-bold">{step.title}</p>
              <p className="text-muted-foreground text-xs leading-5">
                {step.body}
              </p>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-4 md:justify-end">
          {summary?.joined && (
            <div className="text-right">
              <p className="font-bold text-xl tabular-nums">
                {pendingYen.toLocaleString()}
                <span className="ml-0.5 text-sm">{tl`円`}</span>
              </p>
              <p className="text-muted-foreground text-xs">
                {tl`受け取り予定・振込済み ${(b?.paidYen ?? 0).toLocaleString()}円`}
              </p>
            </div>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 font-semibold text-sm text-white">
            {props.isLoading ? tl`読み込み中` : step.action}
            <ChevronRightIcon className="size-4" />
          </span>
        </div>
      </Link>
    </section>
  )
}

function StatusCard(props: {
  to: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  progress?: number
  isLoading: boolean
}) {
  const Icon = props.icon
  return (
    <Link
      to={props.to}
      className="group flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-muted/50"
    >
      <div className="flex items-center justify-between text-muted-foreground text-xs">
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-4" />
          {props.label}
        </span>
        <ChevronRightIcon className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      {props.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      ) : (
        <div className="space-y-1.5">
          <p className="truncate font-bold text-xl tabular-nums">
            {props.value}
          </p>
          {props.progress !== undefined && (
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full",
                  props.progress >= 1 ? "bg-red-500" : "bg-primary",
                )}
                style={{ width: `${Math.min(props.progress, 1) * 100}%` }}
              />
            </div>
          )}
          {props.sub && (
            <p className="truncate text-muted-foreground text-xs">
              {props.sub}
            </p>
          )}
        </div>
      )}
    </Link>
  )
}

function StatTile(props: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: number | null | undefined
  isLoading: boolean
}) {
  const Icon = props.icon
  return (
    <div className="flex flex-col gap-1 bg-card p-3 md:p-4">
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground md:text-xs">
        <Icon className="size-3.5 shrink-0" />
        <span className="truncate">{props.label}</span>
      </span>
      {props.isLoading ? (
        <Skeleton className="h-5 w-12" />
      ) : (
        <span className="font-bold text-base tabular-nums md:text-lg">
          {formatNumber(props.value)}
        </span>
      )}
    </div>
  )
}

const MODEL_STATUS: Record<
  UserModel["status"],
  { label: MessageDescriptor; className: string }
> = {
  READY: {
    label: msg`使えます`,
    className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  UPLOADING: {
    label: msg({ message: `準備中`, context: "Preparing" }),
    className: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  DISABLED: {
    label: msg({ message: `停止中`, context: "Disabled" }),
    className: "bg-red-500/15 text-red-600 dark:text-red-400",
  },
  DELETED: {
    label: msg`削除済み`,
    className: "bg-muted text-muted-foreground",
  },
}

function ModelCard(props: { model: UserModel }) {
  const { i18n } = useLingui()
  const status = MODEL_STATUS[props.model.status] ?? MODEL_STATUS.READY
  const image = props.model.thumbnailUrl ?? props.model.sampleImageUrls[0]
  return (
    <Link
      to={`/models/u/${props.model.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:bg-muted/50"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {image ? (
          <img
            src={image}
            alt={props.model.name}
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
            width={240}
            height={180}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <BoxIcon className="size-8" />
          </div>
        )}
        <span
          className={cn(
            "absolute top-2 left-2 rounded-full px-2 py-0.5 font-medium text-[10px] backdrop-blur",
            status.className,
          )}
        >
          {i18n._(status.label)}
        </span>
      </div>
      <div className="space-y-1 p-3">
        <p className="truncate font-medium text-sm">{props.model.name}</p>
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="rounded bg-muted px-1.5 py-0.5">
            {props.model.kind === "LORA" ? "LoRA" : "Checkpoint"}
          </span>
          <span className="truncate">{props.model.baseModel}</span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-0.5">
            <PenLineIcon className="size-3" />
            {formatNumber(props.model.useCount)}
          </span>
        </p>
      </div>
    </Link>
  )
}

function EventStatus(props: { status: string; visibilityType: string }) {
  const { t } = useLingui()
  const [label, className] =
    props.visibilityType === "DRAFT"
      ? [t`下書き`, "bg-amber-500/15 text-amber-700 dark:text-amber-300"]
      : props.status === "ONGOING"
        ? [t`開催中`, "bg-red-500/15 text-red-600 dark:text-red-400"]
        : props.status === "UPCOMING"
          ? [t`開催予定`, "bg-sky-500/15 text-sky-600 dark:text-sky-400"]
          : [t`終了`, "bg-muted text-muted-foreground"]
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 font-medium text-[10px]",
        className,
      )}
    >
      {label}
    </span>
  )
}

function EmptyState(props: {
  text: string
  action?: { to: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-8 text-center text-muted-foreground text-sm">
      <p>{props.text}</p>
      {props.action && (
        <Link
          to={props.action.to}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 font-medium text-primary-foreground text-sm transition-colors hover:bg-primary/90"
        >
          <PlusIcon className="size-4" />
          {props.action.label}
        </Link>
      )}
    </div>
  )
}

const viewerUserQuery = graphql(
  `query MyHomeViewer {
    viewer {
      id
      currentPass {
        id
        type
        periodEnd
      }
      user {
        id
        login
        name
        iconUrl
        headerImageUrl
        followersCount
        followCount
        receivedLikesCount
        receivedViewsCount
        createdLikesCount
        createdCommentsCount
        createdBookmarksCount
        worksCount
      }
    }
  }`,
)

const MyWorkFragment = graphql(
  `fragment MyWork on WorkNode @_unmask {
    id
    title
    smallThumbnailImageURL
    likesCount
  }`,
)

const topWorksQuery = graphql(
  `query MyHomeTopWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...MyWork
    }
  }`,
  [MyWorkFragment],
)

const latestWorksQuery = graphql(
  `query MyHomeLatestWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...MyWork
    }
  }`,
  [MyWorkFragment],
)

const myEventsPreviewQuery = graphql(
  `query MyEventsPreview($offset: Int!, $limit: Int!, $where: UserEventsWhereInput) {
    userEvents(offset: $offset, limit: $limit, where: $where) {
      id
      slug
      title
      mainTag
      status
      visibilityType
      startAt
      endAt
      entryCount
      participantCount
    }
  }`,
)
