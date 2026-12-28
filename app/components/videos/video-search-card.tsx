import { useLingui } from "@lingui/react/macro"
import { Eye, Heart, PlayIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { OptimizedImage } from "~/components/optimized-image"
import { TextWorkRatingChip } from "~/components/work/text-work-rating-chip"
import {
  formatVideoDuration,
  toPreviewVideoUrl,
} from "~/components/videos/video-search-config"
import type { VideoSearchWork } from "~/components/videos/video-search-query"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  scaleCoverImageSizes,
  toResizedImageSrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type Props = {
  work: VideoSearchWork
  to: string
  userTo: string
  isPriority?: boolean
  /** プレビューを流すか（一覧の上のスイッチ） */
  isPreviewEnabled: boolean
}

/** 1 回のプレビューの長さ。長い動画も最初の数秒だけ流して止める */
const PREVIEW_MAX_SECONDS = 12

/** マウスを乗せてから流すまで（通り過ぎただけのカードの動画を読み込まない） */
const HOVER_DELAY_MS = 180

/** スマホで真ん中に来てから流すまで（スクロール中に次々読み込まない） */
const CENTER_DWELL_MS = 450

/**
 * スマホで流すカードは 1 枚だけ（画面の真ん中にいちばん近いもの）。
 * 2 列の一覧で 2 本同時に読み込むと、通信と電池を倍使う
 */
const centerCards = new Map<symbol, HTMLElement>()
const centerListeners = new Set<() => void>()
let centerActive: symbol | null = null
const pickCenterCard = () => {
  const middle = window.innerHeight / 2
  let best: symbol | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  for (const [id, element] of centerCards) {
    const rect = element.getBoundingClientRect()
    const distance =
      Math.abs(rect.top + rect.height / 2 - middle) +
      // 同じ行なら左のカード
      rect.left / 10000
    if (distance < bestDistance) {
      best = id
      bestDistance = distance
    }
  }
  if (best !== centerActive) {
    centerActive = best
    for (const listener of centerListeners) listener()
  }
}

/**
 * 動画を探すページのカード
 * - PC: マウスを乗せる・キーボードで選ぶと、その場で音なしのプレビューが流れる
 * - スマホ: スクロールして画面の真ん中に来たカードだけ流れる（通信を使いすぎないように、それ以外は画像のまま）
 * 動画は流すときに初めて読み込む（preload しない）
 */
export function VideoSearchCard(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const { work } = props
  const cardRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isHovered, setIsHovered] = useState(false)
  const [isInCenter, setIsInCenter] = useState(false)
  const [isHoverReady, setIsHoverReady] = useState(false)
  const [isVideoReady, setIsVideoReady] = useState(false)
  const [hasVideoError, setHasVideoError] = useState(false)

  const previewUrl = toPreviewVideoUrl(work.url)
  const canPreview =
    props.isPreviewEnabled && previewUrl !== null && !hasVideoError
  const isPlaying = canPreview && ((isHovered && isHoverReady) || isInCenter)
  const duration = formatVideoDuration(work.videoDurationSeconds)
  const title = t.workTitle(work.title, work.enTitle, work)

  // マウスを少し止めたときだけ流す
  useEffect(() => {
    if (!isHovered) {
      setIsHoverReady(false)
      return
    }
    const timer = setTimeout(() => setIsHoverReady(true), HOVER_DELAY_MS)
    return () => clearTimeout(timer)
  }, [isHovered])

  // スマホ（マウスのない端末）だけ、画面の真ん中の帯に入ったカードのうち、いちばん真ん中の 1 枚を少し止まってから流す
  useEffect(() => {
    const element = cardRef.current
    if (!element || !canPreview) return
    if (window.matchMedia?.("(hover: hover)").matches) return
    const id = Symbol("video-card")
    let dwellTimer: ReturnType<typeof setTimeout> | undefined
    const onActiveChange = () => {
      clearTimeout(dwellTimer)
      if (centerActive === id) {
        dwellTimer = setTimeout(() => setIsInCenter(true), CENTER_DWELL_MS)
      } else {
        setIsInCenter(false)
      }
    }
    centerListeners.add(onActiveChange)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) centerCards.set(id, element)
        else centerCards.delete(id)
        pickCenterCard()
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: 0 },
    )
    observer.observe(element)
    const onScroll = () => {
      if (centerCards.size > 1) pickCenterCard()
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      clearTimeout(dwellTimer)
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
      centerListeners.delete(onActiveChange)
      centerCards.delete(id)
      if (centerActive === id) pickCenterCard()
    }
  }, [canPreview])

  // 流し終えたら動画を外す（読み込みとメモリを止める。もう一度流すときはブラウザのキャッシュから読む）
  useEffect(() => {
    if (!isPlaying) setIsVideoReady(false)
  }, [isPlaying])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (isPlaying) {
      video.play().catch(() => undefined)
    } else {
      video.pause()
    }
  }, [isPlaying])

  const imageUrl = work.largeThumbnailImageURL || work.smallThumbnailImageURL
  const imageWidth =
    (work.largeThumbnailImageURL
      ? work.largeThumbnailImageWidth
      : work.smallThumbnailImageWidth) || undefined

  const imageAspectRatio =
    work.smallThumbnailImageWidth && work.smallThumbnailImageHeight
      ? work.smallThumbnailImageWidth / work.smallThumbnailImageHeight
      : undefined

  return (
    <article
      ref={cardRef}
      className="group min-w-0"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setIsHovered(true)
      }}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
    >
      <Link
        to={props.to}
        aria-label={duration ? tl`${title}（動画 ${duration}）` : title}
        className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-muted outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-[#0170C8]"
      >
        <TextWorkRatingChip rating={work.rating} className="top-2 left-2" />
        {imageUrl ? (
          <OptimizedImage
            src={toResizedImageUrl(imageUrl, 480) ?? imageUrl}
            srcSet={toResizedImageSrcSet(imageUrl, {
              minWidth: 240,
              maxWidth: imageWidth,
            })}
            // 縦長の枠に切り抜くので、横長の動画は枠より横に広く描かれる
            sizes={scaleCoverImageSizes(
              "(min-width: 1280px) 19vw, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw",
              imageAspectRatio,
              3 / 4,
            )}
            alt=""
            loading={props.isPriority ? "eager" : "lazy"}
            fetchPriority={props.isPriority ? "high" : undefined}
            className={cn(
              "absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]",
              isPlaying && isVideoReady && "opacity-0",
            )}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-muted-foreground">
            <PlayIcon className="size-8" />
          </span>
        )}
        {isPlaying && (
          <video
            ref={videoRef}
            src={previewUrl ?? undefined}
            muted={true}
            loop={true}
            playsInline={true}
            autoPlay={isPlaying}
            preload="none"
            aria-hidden={true}
            tabIndex={-1}
            disablePictureInPicture={true}
            onLoadedData={() => setIsVideoReady(true)}
            onTimeUpdate={(event) => {
              const video = event.currentTarget
              if (video.currentTime > PREVIEW_MAX_SECONDS) video.currentTime = 0
            }}
            onError={() => setHasVideoError(true)}
            className={cn(
              "pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-300",
              isPlaying && isVideoReady ? "opacity-100" : "opacity-0",
            )}
          />
        )}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/60 to-transparent" />
        {work.model && !/custommodel|その他/i.test(work.model) && (
          <span className="pointer-events-none absolute top-2 right-2 max-w-[70%] truncate rounded-full bg-black/55 px-2 py-0.5 font-bold text-[10px] text-white backdrop-blur-sm">
            {work.model}
          </span>
        )}
        <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 font-bold text-[11px] text-white tabular-nums backdrop-blur-sm">
          <PlayIcon
            aria-hidden={true}
            className={cn("size-3 fill-current", isPlaying && "animate-pulse")}
          />
          {duration ?? tl`動画`}
        </span>
        <span className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-2 font-bold text-[11px] text-white drop-shadow">
          <span className="flex items-center gap-0.5">
            <Heart aria-hidden={true} className="size-3 fill-current" />
            {work.likesCount.toLocaleString()}
          </span>
          {work.viewsCount > 0 && (
            <span className="hidden items-center gap-0.5 sm:flex">
              <Eye aria-hidden={true} className="size-3" />
              {work.viewsCount.toLocaleString()}
            </span>
          )}
        </span>
      </Link>
      <div className="mt-1.5 space-y-1 px-0.5">
        <h3 className="font-bold text-sm leading-snug">
          <Link
            to={props.to}
            tabIndex={-1}
            className="line-clamp-1 hover:underline"
          >
            {title}
          </Link>
        </h3>
        {work.user && (
          <Link
            to={props.userTo}
            className="flex min-h-6 min-w-0 items-center gap-1.5 text-muted-foreground text-xs hover:text-foreground"
          >
            <img
              src={toResizedImageUrl(
                withIconUrlFallback(work.user.iconUrl),
                96,
              )}
              alt=""
              width={20}
              height={20}
              loading="lazy"
              decoding="async"
              className="size-5 shrink-0 rounded-full object-cover"
            />
            <span className="truncate">{work.user.name}</span>
          </Link>
        )}
      </div>
    </article>
  )
}
