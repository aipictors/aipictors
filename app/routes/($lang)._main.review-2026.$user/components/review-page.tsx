import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  BookmarkIcon,
  CheckIcon,
  EyeIcon,
  HeartIcon,
  Loader2Icon,
  LinkIcon,
  MessageCircleIcon,
  UserPlusIcon,
} from "lucide-react"
import { useContext, useState } from "react"
import { Button } from "~/components/ui/button"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { AuthContext } from "~/contexts/auth-context"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import {
  toShareIntentUrls,
} from "~/lib/achievements/achievement-share"
import {
  toYearReviewCardUrl,
  toYearReviewPageUrl,
  toYearReviewShareText,
} from "~/lib/year-review-share"

/** いいねが多かった作品の 1〜3 位の印（金・銀・銅） */
const MEDAL_CLASS_NAMES = ["bg-amber-300", "bg-slate-200", "bg-amber-600"]

/**
 * 2026年の振り返り。その年に投稿した公開作品だけで数える
 */
export function ReviewPage() {
  const { t, i18n } = useLingui()
  const params = useParams()
  const locale = useLocale()
  const auth = useContext(AuthContext)
  const userId = params.user ?? ""
  const [isCopied, setIsCopied] = useState(false)

  const { data, loading } = useQuery(reviewPageQuery, {
    variables: { userId },
    skip: !/^\d+$/.test(userId),
    fetchPolicy: "cache-and-network",
  })

  const review = data?.yearReview ?? null
  const user = data?.user ?? null

  if ((loading || data === undefined) && review === null) {
    return (
      <div className="flex min-h-[462px] items-center justify-center">
        <Loader2Icon className="size-8 animate-spin text-border" />
      </div>
    )
  }

  if (review === null || user === null) {
    return (
      <div className="mx-auto max-w-xl space-y-3 py-24 text-center">
        <p className="font-bold text-lg">
          {t`この人の振り返りは見られません`}
        </p>
        <Link to="/review-2026" className="text-sm underline">
          {t`自分の振り返りを見る`}
        </Link>
      </div>
    )
  }

  const isOwn = auth.userId !== null && auth.userId === userId
  const maxMonthly = Math.max(1, ...review.monthlyWorks)
  const cardUrl = toYearReviewCardUrl({
    userId,
    worksCount: review.worksCount,
    lang: locale,
  })
  const pageUrl = toYearReviewPageUrl({ userId, lang: locale })
  const shareText = toYearReviewShareText(i18n, {
    worksCount: review.worksCount,
    likesCount: review.likesCount,
  })
  const urls = toShareIntentUrls({ text: shareText, url: pageUrl })

  const stats = [
    { icon: HeartIcon, label: t`もらったいいね`, value: review.likesCount },
    { icon: EyeIcon, label: t`閲覧数`, value: review.viewsCount },
    {
      icon: MessageCircleIcon,
      label: t`コメント`,
      value: review.commentsCount,
    },
    { icon: BookmarkIcon, label: t`ブックマーク`, value: review.bookmarksCount },
    {
      icon: UserPlusIcon,
      label: t`増えたフォロワー`,
      value: review.followersGained,
    },
  ]

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // コピーできない環境では何もしない
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 pb-16">
      <header className="space-y-3 rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-sky-500 p-6 text-center text-white shadow">
        <Link
          to={`/users/${user.login}`}
          className="mx-auto flex w-fit flex-col items-center gap-2"
        >
          <UserAvatarWithFrame
            src={user.iconUrl}
            alt={user.name}
            frame={user.avatarFrame}
            isDecorationAnimated={true}
            sizeClassName="size-20 md:size-24"
          />
          <span className="font-bold text-base leading-tight">
            {user.name}
            <span className="block font-normal text-white/80 text-xs">
              @{user.login}
            </span>
          </span>
        </Link>
        <p className="font-black text-sm tracking-widest">2026</p>
        <h1 className="font-black text-2xl md:text-3xl">
          {isOwn
            ? t`あなたの2026年の振り返り`
            : t`${user.name}さんの2026年の振り返り`}
        </h1>
        {review.worksCount > 0 && (
          <p className="text-sm">
            {t`2026年に ${review.worksCount} 作品を投稿しました`}
          </p>
        )}
      </header>

      {review.worksCount === 0 ? (
        <div className="space-y-3 rounded-xl border p-8 text-center">
          <p className="font-bold">{t`2026年の投稿はまだありません`}</p>
          <p className="text-muted-foreground text-sm">
            {t`作品を投稿すると、ここに1年のまとめが出ます`}
          </p>
          {isOwn && (
            <Button asChild={true}>
              <Link to="/new/image">{t`作品を投稿する`}</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          {review.topSafeWorks.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold">{t`いいねが多かった作品`}</h2>
              <div className="grid grid-cols-3 gap-2 md:gap-3">
                {review.topSafeWorks.slice(0, 3).map((work, index) => (
                  <Link
                    key={work.id}
                    to={`/posts/${work.id}`}
                    className="group block space-y-1"
                  >
                    <span className="relative block overflow-hidden rounded-xl border">
                      <img
                        src={work.largeThumbnailImageURL}
                        alt={work.title}
                        className="aspect-square w-full object-cover transition-transform group-hover:scale-105"
                        loading="lazy"
                      />
                      <span
                        className={`absolute top-1.5 left-1.5 flex size-7 items-center justify-center rounded-full font-black text-slate-900 text-sm shadow ${MEDAL_CLASS_NAMES[index] ?? "bg-white"}`}
                      >
                        {index + 1}
                      </span>
                    </span>
                    <span className="line-clamp-1 text-center text-xs md:text-sm">
                      {work.title}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(review.worksTopPercent !== null ||
            review.likesTopPercent !== null) && (
            <section className="grid gap-3 sm:grid-cols-2">
              {review.worksTopPercent !== null && (
                <div className="rounded-xl border p-4 text-center">
                  <p className="text-muted-foreground text-xs">
                    {t`投稿数`}
                  </p>
                  <p className="font-black text-3xl text-pink-500">
                    {t`上位 ${review.worksTopPercent}%`}
                  </p>
                </div>
              )}
              {review.likesTopPercent !== null && (
                <div className="rounded-xl border p-4 text-center">
                  <p className="text-muted-foreground text-xs">
                    {t`もらったいいね`}
                  </p>
                  <p className="font-black text-3xl text-pink-500">
                    {t`上位 ${review.likesTopPercent}%`}
                  </p>
                </div>
              )}
            </section>
          )}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border p-4">
                <p className="flex items-center gap-1 text-muted-foreground text-xs">
                  <stat.icon className="size-3.5" />
                  {stat.label}
                </p>
                <p className="font-black text-2xl tabular-nums">
                  {stat.value.toLocaleString()}
                </p>
              </div>
            ))}
          </section>

          <section className="space-y-2">
            <h2 className="font-bold">{t`月ごとの投稿数`}</h2>
            <div className="flex h-36 items-end gap-1.5 rounded-xl border p-3">
              {review.monthlyWorks.map((count, index) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: 月の順番が固定の 12 個
                  key={index}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  {/* 高さの % はバーの枠だけを基準にする（列全体だと数字と月の分が足りず、多い月のバーが同じ高さに縮む） */}
                  <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] tabular-nums">{count}</span>
                    <div
                      className="w-full shrink-0 rounded-t bg-gradient-to-t from-pink-500 to-fuchsia-400"
                      style={{
                        height: `${Math.max(2, (count / maxMonthly) * 80)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {index + 1}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {review.topTags.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold">{t`よく使ったタグ`}</h2>
              <div className="flex flex-wrap gap-2">
                {review.topTags.map((tag) => (
                  <Link
                    key={tag.name}
                    to={`/tags/${encodeURIComponent(tag.name)}`}
                    className="rounded-full border px-3 py-1 text-sm hover:bg-accent"
                  >
                    #{tag.name}
                    <span className="ml-1 text-muted-foreground text-xs">
                      {tag.count}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

        </>
      )}

      <section className="space-y-3">
        <h2 className="font-bold">{t`シェア`}</h2>
        <img
          src={cardUrl}
          alt={t`2026年の振り返りカード`}
          className="aspect-[1200/630] w-full rounded-xl border bg-muted object-cover"
          width={1200}
          height={630}
        />
        <div className="flex flex-wrap gap-2">
          <Button asChild={true} variant="outline">
            <a href={urls.x} target="_blank" rel="noreferrer">
              X
            </a>
          </Button>
          <Button asChild={true} variant="outline">
            <a href={urls.bluesky} target="_blank" rel="noreferrer">
              Bluesky
            </a>
          </Button>
          <Button asChild={true} variant="outline">
            <a href={urls.line} target="_blank" rel="noreferrer">
              LINE
            </a>
          </Button>
          <Button variant="outline" onClick={copy}>
            {isCopied ? (
              <CheckIcon className="mr-1 size-4" />
            ) : (
              <LinkIcon className="mr-1 size-4" />
            )}
            {isCopied ? t`コピーしました` : t`リンクをコピー`}
          </Button>
        </div>
      </section>

      {!isOwn && (
        <div className="text-center">
          <Button asChild={true}>
            <Link to="/review-2026">{t`自分の2026年も振り返る`}</Link>
          </Button>
        </div>
      )}
      <p className="text-center text-muted-foreground text-xs">
        {t`公開している作品だけで数えています`}
      </p>
    </div>
  )
}

const reviewPageQuery = graphql(
  `query YearReviewPage($userId: ID!) {
    user(id: $userId) {
      id
      login
      name
      iconUrl
      avatarFrame {
        id
        frameType
        backgroundStyle
        overlayImageUrl
        borderPadding
      }
    }
    yearReview(userId: $userId, year: 2026) {
      year
      worksCount
      likesCount
      viewsCount
      commentsCount
      bookmarksCount
      followersGained
      monthlyWorks
      worksTopPercent
      likesTopPercent
      topTags {
        name
        count
      }
      topSafeWorks {
        id
        title
        largeThumbnailImageURL
      }
    }
  }`,
)
