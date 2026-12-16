import { type FragmentOf, graphql } from "gql.tada"
import { Heart } from "lucide-react"
import { OptimizedImage } from "~/components/optimized-image"
import { WorkMediaBadge } from "~/components/work-media-badge"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  scaleCoverImageSizes,
  toResizedImageUrl,
  toThumbnailSrcSet,
} from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type Props = {
  work: FragmentOf<typeof GenreWorkCardFragment>
  to: string
  userTo: string
  /** 縦横比（Tailwind のクラス） */
  aspectClassName: string
  /** sizes の書式の表示幅 */
  sizes: string
  /** 順位（1 始まり）。あれば画像の左上に出す */
  rank?: number
}

/** aspect-square・aspect-[3/4] などのクラスの縦横比（幅 / 高さ） */
const toFrameAspectRatio = (aspectClassName: string): number => {
  const match = aspectClassName.match(
    /aspect-\[(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\]/,
  )
  if (match) return Number(match[1]) / Number(match[2])
  if (aspectClassName.includes("aspect-video")) return 16 / 9
  return 1
}

const RANK_CLASS_NAMES: Record<number, string> = {
  1: "bg-amber-400 text-amber-950",
  2: "bg-slate-300 text-slate-900",
  3: "bg-orange-400 text-orange-950",
}

/**
 * ジャンルの入口の作品カード
 * 枠の縦横比を CSS で先に決めるので、画像が読み終わっても並びがずれない
 */
export function GenreWorkCard(props: Props) {
  const t = useContentText()
  const { work } = props

  const imageUrl = work.smallThumbnailImageURL

  return (
    <article className="min-w-0 space-y-1.5">
      <Link
        to={props.to}
        className={cn(
          "group relative block overflow-hidden rounded-xl bg-muted",
          props.aspectClassName,
        )}
      >
        <OptimizedImage
          src={toResizedImageUrl(imageUrl, 320) ?? imageUrl}
          srcSet={toThumbnailSrcSet(
            { url: imageUrl, width: work.smallThumbnailImageWidth },
            {
              url: work.largeThumbnailImageURL,
              width: work.largeThumbnailImageWidth,
            },
            { minWidth: 160 },
          )}
          // 枠に切り抜くので、枠より横長の絵は横に広く描かれる（その分大きい版を選ばせる）
          sizes={scaleCoverImageSizes(
            props.sizes,
            work.smallThumbnailImageWidth && work.smallThumbnailImageHeight
              ? work.smallThumbnailImageWidth / work.smallThumbnailImageHeight
              : undefined,
            toFrameAspectRatio(props.aspectClassName),
          )}
          alt={t.workTitle(work.title, work.enTitle, work)}
          width={work.smallThumbnailImageWidth}
          height={work.smallThumbnailImageHeight}
          className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {props.rank !== undefined && (
          <span
            className={cn(
              "absolute top-1.5 left-1.5 flex size-7 items-center justify-center rounded-full font-bold text-sm shadow",
              RANK_CLASS_NAMES[props.rank] ?? "bg-black/65 text-white",
            )}
          >
            {props.rank}
          </span>
        )}
        <span className="pointer-events-none absolute bottom-1.5 left-1">
          <WorkMediaBadge
            isPromptPublic={work.promptAccessType === "PUBLIC"}
            hasVideoUrl={Boolean(work.url)}
            isGeneration={work.isGeneration}
            hasReferenceButton={false}
            size="md"
          />
        </span>
      </Link>
      <Link to={props.to} className="block min-h-6 truncate font-bold text-sm">
        {t.workTitle(work.title, work.enTitle, work)}
      </Link>
      <div className="flex items-center justify-between gap-2">
        {work.user ? (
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
        ) : (
          <span />
        )}
        <span
          data-list-like-count
          className="flex shrink-0 items-center gap-0.5 text-muted-foreground text-xs"
        >
          <Heart className="size-3 fill-current" />
          {work.likesCount.toLocaleString()}
        </span>
      </div>
    </article>
  )
}

export const GenreWorkCardFragment = graphql(
  `fragment GenreWorkCard on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    likesCount
    url
    isGeneration
    promptAccessType
    smallThumbnailImageURL
    smallThumbnailImageWidth
    smallThumbnailImageHeight
    largeThumbnailImageURL
    largeThumbnailImageWidth
    largeThumbnailImageHeight
    user {
      id
      name
      iconUrl
    }
  }`,
)

/**
 * サーバーで描く新着一覧（ResponsivePhotoWorksAlbum）が読む項目だけ
 * PhotoAlbumWork は作品ページ用の項目（いいねした人 64 人・プロンプトなど）まで含み、
 * 24 件で HTML が数十 KB 増えるので分けている
 */
export const GenreNewWorkFragment = graphql(
  `fragment GenreNewWork on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    likesCount
    commentsCount
    isLiked
    isSensitive
    rating
    isGeneration
    promptAccessType
    url
    streamUid
    subWorksCount
    thumbnailImagePosition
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
      avatarFrame {
        id
        frameType
        backgroundStyle
        overlayImageUrl
        borderPadding
      }
    }
  }`,
)
