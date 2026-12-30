import { type FragmentOf, graphql } from "gql.tada"
import { Heart, Images, MessageCircle } from "lucide-react"
import { Fragment } from "react"
import { CroppedWorkSquare } from "~/components/cropped-work-square"
import { HiddenWorkPlaceholder } from "~/components/hidden-work-placeholder"
import { HoverVideoImage } from "~/components/hover-video-image"
import { LikeButton } from "~/components/like-button"
import { Badge } from "~/components/ui/badge"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { WorkPromotionMark } from "~/components/work/work-promotion"
import { WorkMediaBadge } from "~/components/work-media-badge"
import { useGridLayout } from "~/hooks/use-grid-layout"
import { useLayoutVariant } from "~/hooks/use-layout-variant"
import { useContentText } from "~/hooks/use-content-text"
import { useViewerHiddenUserIds } from "~/hooks/use-viewer-hidden-user-ids"
import { Link } from "~/lib/app/locale-router"
import { isPlainLeftClick } from "~/lib/is-plain-left-click"
import { isR18Work } from "~/lib/is-r18-work"
import { cn } from "~/lib/utils"
import { HomeCroppedWorks } from "~/routes/($lang)._main._index/components/home-cropped-works"
import {
  type GridLayout,
  paddedRowClassNames,
  SQUARE_GRID_BREAKPOINTS,
} from "~/utils/grid-layout"
import { filterWorksByHiddenUsers } from "~/utils/hidden-user-works"
import {
  toResizedImageSrcSet,
  toThumbnailSrcSet,
} from "~/utils/resized-image-url"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  works: FragmentOf<typeof PhotoAlbumListWorkFragment>[]
  targetRowHeight?: number
  direction?: "rows" | "columns"
  priorityCount?: number
  size?: "small" | "medium" | "large"
  isShowProfile?: boolean
  compactWhenFew?: boolean
  autoPlayVideoPreview?: boolean
  /** 作品クリック時に index を返す。未指定なら従来通りリンク遷移 */
  onSelect?: (index: string) => void
  /**
   * リンク（作品ページ）は残したまま、修飾キーなしの左クリックだけ受け取る（ダイアログで開くなど）。
   * onSelect と違い、新しいタブで開く・直リンク・検索エンジンはこれまでどおり作品ページへ行く
   */
  onLinkClick?: (workId: string) => void
  /** ユーザリンクのプレフィックス（例: "/users" または "/posts/gallery/users"） */
  userLinkPrefix?: string
  shouldMaskSensitiveWorks?: boolean
  /**
   * 並べ方を固定する。省略時は利用者の設定（正方形／元の比率、app/hooks/use-grid-layout.ts）
   */
  layout?: GridLayout
  /** 正方形のとき、最後の行の半端な作品を隠して行をぴったり埋める（ホームの一覧など、続きを読まない一覧で使う） */
  fillRows?: boolean
  /**
   * fillRows のとき、最後の行の穴を埋めるのに使う作品（推薦が少ないときのおすすめなど）。
   * 画面幅ごとに足りない分だけ後ろに出す
   */
  padWorks?: FragmentOf<typeof PhotoAlbumListWorkFragment>[]
  /** 作品の画像の上に重ねるもの（おすすめの「興味なし」など） */
  renderItemOverlay?: (workId: string) => React.ReactNode
  /**
   * 正方形のとき、index 番目の作品の後ろに横幅いっぱいの欄を差し込む（おすすめの途中の棚など）。
   * 差し込んだ欄の手前の行が埋まらないときは、後ろの作品を詰めて穴を空けない
   */
  renderAfterItem?: (index: number) => React.ReactNode
  /**
   * ブロックした人・ミュートした人の作品も出す（その人のプロフィールの一覧など、作者を決めて見る一覧）。
   * 省略時はログイン中の人の設定で外す。一覧の多くはサーバーで未ログインとして取ってキャッシュしているので、API の絞り込みが効かない
   */
  isShowingHiddenUsersWorks?: boolean
  /**
   * ブロックした人・ミュートした人の作品を一覧から外さず、「ミュート・ブロック中のユーザーの作品」の枠にする（ランキングと同じ。イベントの一覧など、並びを崩したくない一覧で使う）。
   * isShowingHiddenUsersWorks が優先
   */
  isShowingHiddenWorkPlaceholder?: boolean
}

/** 正方形で並べるときの列数（スマホ 2・PC は画面幅に合わせて 4〜6） */
const SQUARE_GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"

/** 上の列数に合わせた画像の表示幅（sizes） */
const SQUARE_GRID_SIZES =
  "(min-width: 1536px) 15vw, (min-width: 1280px) 18vw, (min-width: 768px) 23vw, (min-width: 640px) 31vw, 48vw"

const isSensitiveWork = (work: FragmentOf<typeof PhotoAlbumListWorkFragment>) =>
  isR18Work(work)

/**
 * レスポンシブ対応の作品一覧
 */
export function ResponsivePhotoWorksAlbum(props: Props): React.ReactNode {
  const hiddenUserIds = useViewerHiddenUserIds()
  const usePlaceholder =
    props.isShowingHiddenWorkPlaceholder === true &&
    !props.isShowingHiddenUsersWorks
  const works =
    props.isShowingHiddenUsersWorks || usePlaceholder
      ? props.works
      : filterWorksByHiddenUsers(props.works, hiddenUserIds)
  const isHiddenWork = (work: { user?: { id?: string | null } | null }) =>
    usePlaceholder && work.user?.id != null && hiddenUserIds.has(work.user.id)
  const padWorksSource =
    props.isShowingHiddenUsersWorks || props.padWorks === undefined
      ? props.padWorks
      : filterWorksByHiddenUsers(props.padWorks, hiddenUserIds)
  const t = useContentText()
  const { showDesktop, showMobile } = useLayoutVariant()
  const { gridLayout } = useGridLayout()
  const onClickWorkLink = (
    event: React.MouseEvent<HTMLAnchorElement>,
    workId: string,
  ) => {
    if (!props.onLinkClick || !isPlainLeftClick(event)) return
    event.preventDefault()
    props.onLinkClick(workId)
  }
  const chipClassName =
    "gap-x-1 border-border/40 bg-background/70 text-foreground backdrop-blur-sm"

  const isSquare = (props.layout ?? gridLayout) === "square"
  const workIds = new Set(works.map((work) => work.id))
  const padWorks =
    props.fillRows && isSquare
      ? (padWorksSource ?? []).filter((work) => !workIds.has(work.id))
      : []
  const isFew =
    props.compactWhenFew === true && works.length + padWorks.length <= 4
  const rowClassNames = paddedRowClassNames(
    works.length,
    padWorks.length,
    SQUARE_GRID_BREAKPOINTS,
  )

  if (isFew || isSquare) {
    return (
      <div
        className={cn(
          isFew
            ? "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
            : SQUARE_GRID_CLASS,
          // 差し込んだ欄の手前に空いたマスを、後ろの作品で埋める
          props.renderAfterItem && "grid-flow-row-dense",
        )}
      >
        {[...works, ...padWorks].map((workItem, index) => {
          const after = props.renderAfterItem?.(index)
          if (isHiddenWork(workItem)) {
            return (
              <Fragment key={workItem.id.toString()}>
                <div
                  className={cn(
                    "min-w-0",
                    props.fillRows &&
                      !isFew &&
                      (index < works.length
                        ? rowClassNames.item(index)
                        : rowClassNames.pad(index - works.length)),
                  )}
                >
                  <HiddenWorkPlaceholder />
                </div>
                {after !== undefined && after !== null && after !== false && (
                  <div className="col-span-full min-w-0 space-y-4 empty:hidden">
                    {after}
                  </div>
                )}
              </Fragment>
            )
          }
          return (
            <Fragment key={workItem.id.toString()}>
              <div
                data-work-id={workItem.id}
                className={cn(
                  "group/item relative flex min-w-0 flex-col gap-1.5",
                  props.fillRows &&
                    !isFew &&
                    (index < works.length
                      ? rowClassNames.item(index)
                      : rowClassNames.pad(index - works.length)),
                )}
              >
                <div className="relative">
                  <CroppedWorkSquare
                    isPriority={index < (props.priorityCount ?? 0)}
                    isLowPriority={
                      props.priorityCount !== undefined &&
                      index >= props.priorityCount
                    }
                    title={t.workTitle(
                      workItem.title,
                      workItem.enTitle,
                      workItem,
                    )}
                    workId={workItem.id}
                    subWorksCount={workItem.subWorksCount}
                    commentsCount={workItem.commentsCount}
                    imageUrl={workItem.smallThumbnailImageURL}
                    largeImageUrl={workItem.largeThumbnailImageURL}
                    largeImageWidth={workItem.largeThumbnailImageWidth}
                    videoUrl={workItem.url}
                    streamUid={workItem.streamUid}
                    isAutoPlay={props.autoPlayVideoPreview}
                    thumbnailImagePosition={
                      workItem.thumbnailImagePosition ?? 0
                    }
                    size="auto"
                    displayWidth={isFew ? undefined : SQUARE_GRID_SIZES}
                    onSelect={props.onSelect}
                    onLinkClick={props.onLinkClick}
                    imageWidth={workItem.smallThumbnailImageWidth}
                    imageHeight={workItem.smallThumbnailImageHeight}
                    isPromptPublic={
                      workItem.promptAccessType === "PUBLIC" ||
                      workItem.isGeneration
                    }
                    hasVideoUrl={Boolean(workItem.url || workItem.streamUid)}
                    shouldMaskSensitive={
                      props.shouldMaskSensitiveWorks === true &&
                      isSensitiveWork(workItem)
                    }
                  />
                  {workItem.isPromotion && (
                    <WorkPromotionMark className="absolute top-1.5 left-1.5" />
                  )}
                  {props.renderItemOverlay?.(workItem.id.toString())}
                  <div className="absolute right-0 bottom-0">
                    <LikeButton
                      size={56}
                      targetWorkId={workItem.id}
                      targetWorkOwnerUserId={workItem.user?.id ?? ""}
                      defaultLiked={workItem.isLiked}
                      defaultLikedCount={0}
                      isBackgroundNone={true}
                      strokeWidth={2}
                    />
                  </div>
                </div>
                {props.isShowProfile && (
                  <div className="flex min-w-0 flex-col gap-1">
                    {props.onSelect ? (
                      <button
                        type="button"
                        className="min-w-0 cursor-pointer text-left font-bold"
                        onClick={() => props.onSelect?.(workItem.id.toString())}
                        aria-label={`Open ${t.workTitle(workItem.title, workItem.enTitle, workItem)}`}
                      >
                        <p className="truncate text-sm">
                          {t.workTitle(
                            workItem.title,
                            workItem.enTitle,
                            workItem,
                          )}
                        </p>
                      </button>
                    ) : (
                      <Link
                        className="flex min-h-6 min-w-0 items-center font-bold hover:underline"
                        to={`/posts/${workItem.id}`}
                        onClick={(event) => onClickWorkLink(event, workItem.id)}
                      >
                        <p className="truncate text-sm">
                          {t.workTitle(
                            workItem.title,
                            workItem.enTitle,
                            workItem,
                          )}
                        </p>
                      </Link>
                    )}
                    {workItem.user && (
                      <div className="flex min-w-0 items-center justify-between gap-2">
                        <Link
                          className="flex min-h-6 min-w-0 items-center"
                          to={`${props.userLinkPrefix || "/users"}/${workItem.user.id}`}
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <UserAvatarWithFrame
                              alt={workItem.user.name}
                              frame={workItem.user.avatarFrame}
                              isAnimated={false}
                              sizeClassName="size-5"
                              src={toIconImageUrl(workItem.user.iconUrl)}
                            />
                            <span className="truncate text-muted-foreground text-xs">
                              {workItem.user.name}
                            </span>
                          </div>
                        </Link>
                        <div
                          data-list-like-count
                          className="flex shrink-0 items-center gap-1 text-muted-foreground"
                        >
                          <Heart className="size-3 fill-current" />
                          <span className="text-xs tabular-nums">
                            {workItem.likesCount}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {after !== undefined && after !== null && after !== false && (
                // 中身が無いとき（棚に作品が無いなど）は行ごと消す
                <div className="col-span-full min-w-0 space-y-4 empty:hidden">
                  {after}
                </div>
              )}
            </Fragment>
          )
        })}
      </div>
    )
  }

  const targetRowHeight =
    props.targetRowHeight !== undefined
      ? props.targetRowHeight
      : props.direction === "rows"
        ? 160
        : 220

  return (
    <>
      {showDesktop && (
        <div className="hidden md:block">
          {/*
          行の高さを揃えて並べる（justified）レイアウトを CSS だけで行う。
          各作品の flex-grow / flex-basis を縦横比に比例させると、同じ行の作品は同じ高さになる。
          以前は react-photo-album の SSR で画面幅ごとに 4 回分の一覧を HTML に出力していたため、
          HTML が大きく（タグページで約 1MB）、ハイドレーションも重くなっていた。
        */}
          <div className="flex flex-wrap gap-x-2 gap-y-4 after:block after:grow-[1000000] after:content-['']">
            {works.map((work, index) => {
              const isLarge = props.size === "large"
              const imageUrl = isLarge
                ? work.largeThumbnailImageURL
                : work.smallThumbnailImageURL
              const width =
                (isLarge
                  ? work.largeThumbnailImageWidth
                  : work.smallThumbnailImageWidth) || 1
              const height =
                (isLarge
                  ? work.largeThumbnailImageHeight
                  : work.smallThumbnailImageHeight) || 1
              // 極端に縦長・横長の画像で行が崩れないよう縦横比を制限する
              const ratio = Math.min(Math.max(width / height, 0.5), 2.4)
              const isPriority =
                props.priorityCount !== undefined && index < props.priorityCount
              // 表示幅は flex-basis から少し伸びる程度なので、それに合う縮小版を読む
              // （元のサムネイルは 600px 前後で、PC の一覧では倍近く大きかった）
              const srcSet = isLarge
                ? toResizedImageSrcSet(imageUrl, {
                    minWidth: 160,
                    maxWidth: width > 1 ? width : undefined,
                  })
                : // Retina などで小さいサムネイルの幅を超えるときは、大きいサムネイルの版を選ばせる
                  toThumbnailSrcSet(
                    { url: imageUrl, width: width > 1 ? width : undefined },
                    {
                      url: work.largeThumbnailImageURL,
                      width: work.largeThumbnailImageWidth,
                    },
                    { minWidth: 160 },
                  )
              const sizes = `${Math.round(ratio * targetRowHeight * 1.4)}px`
              if (isHiddenWork(work)) {
                return (
                  <div
                    key={work.id}
                    className="min-w-0"
                    style={{
                      flexGrow: ratio * 100,
                      flexBasis: `${Math.round(ratio * targetRowHeight)}px`,
                    }}
                  >
                    <HiddenWorkPlaceholder aspectRatio={ratio} />
                  </div>
                )
              }
              return (
                <div
                  key={work.id}
                  data-work-id={work.id}
                  className="group/item relative min-w-0"
                  style={{
                    flexGrow: ratio * 100,
                    flexBasis: `${Math.round(ratio * targetRowHeight)}px`,
                  }}
                >
                  <div
                    className="relative w-full overflow-hidden rounded-xl bg-muted transition-shadow duration-200 hover:shadow-lg"
                    style={{ aspectRatio: `${ratio}` }}
                  >
                    {work.isPromotion && (
                      <WorkPromotionMark className="absolute top-1.5 left-1.5 z-10" />
                    )}
                    {props.renderItemOverlay?.(work.id.toString())}
                    {props.onSelect ? (
                      <button
                        type="button"
                        className="absolute inset-0 block h-full w-full cursor-pointer overflow-hidden"
                        onClick={() => props.onSelect?.(work.id.toString())}
                        aria-label={`Open ${t.workTitle(work.title, work.enTitle, work)}`}
                      >
                        <HoverVideoImage
                          workId={work.id}
                          imageUrl={imageUrl}
                          videoUrl={work.url}
                          streamUid={work.streamUid}
                          isAutoPlay={props.autoPlayVideoPreview}
                          alt={t.workTitle(work.title, work.enTitle, work)}
                          width={width}
                          height={height}
                          fetchPriority={
                            isPriority
                              ? "high"
                              : props.priorityCount !== undefined
                                ? "low"
                                : undefined
                          }
                          // PC 用の一覧はスマホでは非表示（display: none）。media でスマホでは読み込まないので、
                          // 先頭の作品は PC で優先して読み込める
                          loading={isPriority ? "eager" : "lazy"}
                          media="(min-width: 768px)"
                          srcSet={srcSet}
                          sizes={sizes}
                          className="h-full w-full"
                          shouldMaskSensitive={
                            props.shouldMaskSensitiveWorks === true &&
                            isSensitiveWork(work)
                          }
                        />
                      </button>
                    ) : (
                      <HoverVideoImage
                        workId={work.id}
                        imageUrl={imageUrl}
                        videoUrl={work.url}
                        streamUid={work.streamUid}
                        isAutoPlay={props.autoPlayVideoPreview}
                        alt={t.workTitle(work.title, work.enTitle, work)}
                        to={`/posts/${work.id}`}
                        onLinkClick={props.onLinkClick}
                        width={width}
                        height={height}
                        fetchPriority={
                          isPriority
                            ? "high"
                            : props.priorityCount !== undefined
                              ? "low"
                              : undefined
                        }
                        loading={isPriority ? "eager" : "lazy"}
                        media="(min-width: 768px)"
                        srcSet={srcSet}
                        sizes={sizes}
                        className="absolute inset-0 block h-full w-full overflow-hidden"
                        shouldMaskSensitive={
                          props.shouldMaskSensitiveWorks === true &&
                          isSensitiveWork(work)
                        }
                      />
                    )}
                    {/* biome-ignore lint/a11y/useKeyWithClickEvents: overlay is not an actionable control; LikeButton handles keyboard/mouse interaction */}
                    <div
                      className="absolute right-0 bottom-0 z-10"
                      onClick={(e) => {
                        e.stopPropagation()
                        e.preventDefault()
                      }}
                    >
                      <LikeButton
                        size={56}
                        targetWorkId={work.id}
                        targetWorkOwnerUserId={work.user?.id ?? ""}
                        defaultLiked={work.isLiked}
                        defaultLikedCount={0}
                        isBackgroundNone={true}
                        strokeWidth={2}
                        likedCount={work.likesCount}
                      />
                    </div>
                    {work.subWorksCount > 0 && (
                      <Badge
                        variant="secondary"
                        className={cn(
                          "pointer-events-none absolute top-1 right-1 z-10 flex items-center",
                          chipClassName,
                        )}
                      >
                        <Images className="size-3 text-muted-foreground" />
                        <span className="font-semibold text-xs leading-none">
                          {work.subWorksCount + 1}
                        </span>
                      </Badge>
                    )}
                    {work.commentsCount > 0 && (
                      <Badge
                        variant="secondary"
                        className={cn(
                          "pointer-events-none absolute top-1 left-1 z-10 flex items-center",
                          chipClassName,
                        )}
                      >
                        <MessageCircle className="size-3 text-muted-foreground" />
                        <span className="font-semibold text-xs leading-none">
                          {work.commentsCount}
                        </span>
                      </Badge>
                    )}
                    {/* プロンプト公開・動画バッジ */}
                    <div className="pointer-events-none absolute bottom-2 left-1 z-10">
                      <WorkMediaBadge
                        isPromptPublic={work.promptAccessType === "PUBLIC"}
                        hasVideoUrl={Boolean(work.url)}
                        isGeneration={work.isGeneration}
                        hasReferenceButton={false}
                        size="md"
                      />
                    </div>
                  </div>
                  {props.isShowProfile && (
                    <div className="mt-1.5 flex min-w-0 flex-col gap-1">
                      {props.onSelect ? (
                        <button
                          type="button"
                          className="min-w-0 cursor-pointer text-left font-bold"
                          onClick={(e) => {
                            e.stopPropagation()
                            props.onSelect?.(work.id.toString())
                          }}
                          aria-label={`Open ${t.workTitle(work.title, work.enTitle, work)}`}
                        >
                          <p className="truncate text-sm">
                            {t.workTitle(work.title, work.enTitle, work)}
                          </p>
                        </button>
                      ) : (
                        <Link
                          className="flex min-h-6 min-w-0 items-center font-bold hover:underline"
                          to={`/posts/${work.id}`}
                          onClick={(event) => onClickWorkLink(event, work.id)}
                        >
                          <p className="truncate text-sm">
                            {t.workTitle(work.title, work.enTitle, work)}
                          </p>
                        </Link>
                      )}
                      {work.user && (
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <Link
                            className="flex min-h-6 min-w-0 items-center"
                            to={`${props.userLinkPrefix || "/users"}/${work.user.id}`}
                          >
                            <div className="flex min-w-0 items-center gap-1.5">
                              <UserAvatarWithFrame
                                alt={work.user.name}
                                frame={work.user.avatarFrame}
                                isAnimated={false}
                                sizeClassName="size-5"
                                src={toIconImageUrl(work.user.iconUrl)}
                              />
                              <span className="truncate text-muted-foreground text-xs">
                                {work.user.name}
                              </span>
                            </div>
                          </Link>
                          <div
                            data-list-like-count
                            className="flex shrink-0 items-center gap-1 text-muted-foreground"
                          >
                            <Heart className="size-3 fill-current" />
                            <span className="text-xs tabular-nums">
                              {work.likesCount}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
      {showMobile && (
        <div className="block md:hidden">
          <HomeCroppedWorks
            works={works}
            hiddenPlaceholderUserIds={usePlaceholder ? hiddenUserIds : undefined}
            priorityCount={props.priorityCount}
            isMobileOnly={true}
            isMasonry={true}
            isShowProfile={true}
            hasReferenceButton={false}
            onSelect={props.onSelect}
            onLinkClick={props.onLinkClick}
            shouldMaskSensitiveWorks={props.shouldMaskSensitiveWorks}
            renderItemOverlay={props.renderItemOverlay}
          />
        </div>
      )}
    </>
  )
}

// 一覧の作品 1 件ごとに DB を引くので、一覧で使う項目だけにする（詳細はダイアログを開くときに取り直す）
export const PhotoAlbumWorkFragment = graphql(
  `fragment PhotoAlbumWork on WorkNode @_unmask {
    id
    title
    mdUrl
    accessType
    type
    adminAccessType
    promptAccessType
    rating
    description
    isSensitive
    enTitle
    titleTranslations { locale text }
    sourceLocale
    enDescription
    descriptionTranslations { locale text }
    imageURL
    largeThumbnailImageURL
    largeThumbnailImageWidth
    largeThumbnailImageHeight
    smallThumbnailImageURL
    smallThumbnailImageWidth
    smallThumbnailImageHeight
    thumbnailImagePosition
    subWorksCount
    url
    streamUid
    isDeleted
    user {
      id
      login
      nanoid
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
    tagNames
    createdAt
    likesCount
    viewsCount
    commentsCount
    subWorks {
      id
      imageUrl
    }
    isCommentsEditable
    isLiked
    isPromotion
    isGeneration
    updatedAt
    nanoid
  }`,
)

/**
 * 一覧に出すだけの軽い版（説明・各国語の説明・サブ画像を持たない）。作品ページの下の一覧のように
 * 1 ページに百件以上並べるときに使う（説明の訳だけで 1 ページ 約 120KB だった）
 */
export const PhotoAlbumListWorkFragment = graphql(
  `fragment PhotoAlbumListWork on WorkNode @_unmask {
    id
    title
    mdUrl
    accessType
    type
    adminAccessType
    promptAccessType
    rating
    isSensitive
    enTitle
    titleTranslations { locale text }
    sourceLocale
    imageURL
    largeThumbnailImageURL
    largeThumbnailImageWidth
    largeThumbnailImageHeight
    smallThumbnailImageURL
    smallThumbnailImageWidth
    smallThumbnailImageHeight
    thumbnailImagePosition
    subWorksCount
    url
    streamUid
    isDeleted
    user {
      id
      login
      nanoid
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
    tagNames
    createdAt
    likesCount
    viewsCount
    commentsCount
    isCommentsEditable
    isLiked
    isPromotion
    isGeneration
    updatedAt
    nanoid
  }`,
)
