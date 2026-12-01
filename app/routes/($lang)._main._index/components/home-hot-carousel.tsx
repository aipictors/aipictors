import { useLingui } from "@lingui/react/macro"
import { useRouteLoaderData } from "@remix-run/react"
import { type FragmentOf, graphql } from "gql.tada"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  HeartIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { LikeButton } from "~/components/like-button"
import { OptimizedImage } from "~/components/optimized-image"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import type { LayoutHint } from "~/utils/layout-hint"
import {
  toResizedImageSrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

export const HomeHotWorkFragment = graphql(
  `fragment HomeHotWork on WorkNode @_unmask {
    id
    tagNames
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    rating
    likesCount
    largeThumbnailImageURL
    largeThumbnailImageWidth
    largeThumbnailImageHeight
    smallThumbnailImageURL
    smallThumbnailImageWidth
    smallThumbnailImageHeight
    user {
      id
      name
      iconUrl
    }
  }`,
)

/** カルーセルに出す件数（アプリと同じ） */
export const HOME_HOT_WORKS_COUNT = 10

/** いいね数（日本語は「1.2万」、ほかの言語は「12K」のように画面の言語の短い書き方） */
const formatCount = (value: number, locale: string) => {
  if (locale !== DEFAULT_LOCALE) {
    return new Intl.NumberFormat(locale, {
      notation: value >= 10000 ? "compact" : "standard",
      maximumFractionDigits: 1,
    }).format(value)
  }
  return value >= 10000
    ? `${(value / 10000).toFixed(1)}万`
    : value.toLocaleString("ja-JP")
}

/**
 * いま人気（アプリのホームと同じ大きなカルーセル）
 *
 * 横にスワイプ（スクロールのスナップ）。自動で送らない（サーバーとブラウザの最初の描画を同じにするため、動きは操作したときだけ）
 */
export function HomeHotCarousel(props: {
  works: FragmentOf<typeof HomeHotWorkFragment>[]
}) {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()
  const scrollerRef = useRef<HTMLDivElement>(null)
  const rootData = useRouteLoaderData("root") as
    | { layoutHint?: LayoutHint }
    | undefined
  // 最初の画面に入る枚数だけ画像を出す（横スクロールの中の lazy は画面の外でも読まれてしまい、
  // スマホで見えない 3 枚分 200KB ほどを最初に読んでいた）。残りは表示後、近づいたら出す
  const [revealedCount, setRevealedCount] = useState(
    rootData?.layoutHint === "mobile" ? 2 : 5,
  )

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller || revealedCount >= props.works.length) return
    if (!("IntersectionObserver" in window)) {
      setRevealedCount(props.works.length)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const index = Number((entry.target as HTMLElement).dataset.hotIndex)
          // 見えた（近づいた）カードまで出す
          setRevealedCount((count) => Math.max(count, index + 1))
        }
      },
      { root: scroller, rootMargin: "0px 20% 0px 20%" },
    )
    for (const card of scroller.querySelectorAll("[data-hot-card]")) {
      observer.observe(card)
    }
    return () => observer.disconnect()
  }, [revealedCount, props.works.length])

  if (props.works.length === 0) return null

  const scrollByCard = (direction: 1 | -1) => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const card = scroller.querySelector<HTMLElement>("[data-hot-card]")
    const step = (card?.offsetWidth ?? scroller.clientWidth * 0.8) + 12
    scroller.scrollBy({ left: step * direction, behavior: "smooth" })
  }

  return (
    <section aria-label={tl`いま人気`} className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 font-extrabold text-lg">
          <FlameIcon className="size-5 fill-[#FF6A3D]/20 text-[#FF6A3D]" />
          {tl`いま人気`}
        </h2>
        <div className="hidden items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label={tl({ message: `前へ`, context: "Previous" })}
            className="flex size-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-muted/70"
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label={tl`次へ`}
            className="flex size-9 items-center justify-center rounded-full bg-muted transition-colors hover:bg-muted/70"
          >
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      </div>
      <div
        ref={scrollerRef}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {props.works.map((work, index) => {
          const title = t.workTitle(work.title, work.enTitle, work)
          const isTop = index < 3
          return (
            <div
              key={work.id}
              data-hot-card
              data-hot-index={index}
              className="relative aspect-[4/5] w-[82%] shrink-0 snap-center sm:w-[46%] md:snap-start lg:w-[31%] xl:w-[23.5%]"
            >
              <Link
                to={`/posts/${work.id}`}
                className="group relative block size-full overflow-hidden rounded-3xl bg-muted active:scale-[0.98] motion-reduce:transform-none"
              >
                {index < revealedCount && (
                  <OptimizedImage
                    src={work.largeThumbnailImageURL}
                    alt={title}
                    loading={index < 2 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : "low"}
                    srcSet={toResizedImageSrcSet(work.largeThumbnailImageURL, {
                      minWidth: 320,
                      maxWidth: work.largeThumbnailImageWidth ?? undefined,
                    })}
                    sizes="(min-width: 1280px) 260px, (min-width: 1024px) 280px, (min-width: 640px) 46vw, 82vw"
                    width={work.largeThumbnailImageWidth ?? undefined}
                    height={work.largeThumbnailImageHeight ?? undefined}
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-55% to-black/80" />
                <span
                  className={cn(
                    "absolute top-3 left-3 rounded-full px-2.5 py-1 font-black text-white text-xs tabular-nums backdrop-blur-sm",
                    isTop ? "bg-[#E2A21B]/90" : "bg-black/50",
                  )}
                >
                  #{index + 1}
                </span>
                {work.rating === "R15" && (
                  <span className="absolute top-3.5 left-16 rounded-full bg-amber-500/90 px-2 py-0.5 font-bold text-[10px] text-white">
                    R15
                  </span>
                )}
                <div className="absolute inset-x-4 bottom-3.5 space-y-1.5 text-white">
                  <p className="line-clamp-1 font-extrabold text-lg leading-tight drop-shadow">
                    {title}
                  </p>
                  <div className="flex items-center gap-1.5 text-[13px]">
                    {work.user && (
                      <>
                        <img
                          src={
                            toResizedImageUrl(
                              withIconUrlFallback(work.user.iconUrl),
                              96,
                            ) ?? withIconUrlFallback(work.user.iconUrl)
                          }
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-[22px] shrink-0 rounded-full bg-white/20 object-cover"
                        />
                        <span className="min-w-0 flex-1 truncate text-white/80">
                          {work.user.name}
                        </span>
                      </>
                    )}
                    <HeartIcon className="ml-auto size-4 shrink-0 fill-pink-500 text-pink-500" />
                    <span className="font-bold tabular-nums">
                      {formatCount(work.likesCount, i18n.locale)}
                    </span>
                  </div>
                </div>
              </Link>
              {/* 一覧からそのままいいね（他の欄と同じ部品。リンクの外に置いて作品ページへ移らないように） */}
              <div className="absolute top-1.5 right-1.5">
                <LikeButton
                  size={48}
                  targetWorkId={work.id}
                  targetWorkOwnerUserId={work.user?.id ?? ""}
                  defaultLikedCount={work.likesCount}
                  isBackgroundNone={true}
                  strokeWidth={2}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
