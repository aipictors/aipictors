import { type FragmentOf, graphql } from "gql.tada"
import { RowsPhotoAlbum } from "react-photo-album"
import SSR from "react-photo-album/ssr"
import { useContentText } from "~/hooks/use-content-text"
import { useViewerHiddenUserIds } from "~/hooks/use-viewer-hidden-user-ids"
import { filterWorksByHiddenUsers } from "~/utils/hidden-user-works"
import { toResizedImageUrl, toThumbnailSrcSet } from "~/utils/resized-image-url"
import "react-photo-album/rows.css"
import { HeartGlyph } from "~/components/heart-glyph"
import { LikeButton } from "~/components/like-button"
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Badge } from "~/components/ui/badge"
import { Link } from "~/lib/app/locale-router"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  works: FragmentOf<typeof PhotoAlbumVideoWorkFragment>[]
  targetRowHeight?: number
  isAutoPlay?: boolean
  /**
   * ブロックした人・ミュートした人の作品も出す（その人のプロフィールの一覧など、作者を決めて見る一覧）。
   * 省略時はログイン中の人の設定で外す
   */
  isShowingHiddenUsersWorks?: boolean
}

const toVideoThumbnailSrcSet = (
  work: FragmentOf<typeof PhotoAlbumVideoWorkFragment>,
) =>
  toThumbnailSrcSet(
    { url: work.smallThumbnailImageURL, width: work.smallThumbnailImageWidth },
    { url: work.largeThumbnailImageURL, width: work.largeThumbnailImageWidth },
    { minWidth: 240 },
  )

/**
 * レスポンシブ対応の作品一覧
 */
export function ResponsivePhotoVideoWorksAlbum(props: Props): React.ReactNode {
  const hiddenUserIds = useViewerHiddenUserIds()
  const works = props.isShowingHiddenUsersWorks
    ? props.works
    : filterWorksByHiddenUsers(props.works, hiddenUserIds)
  const t = useContentText()
  if (works.length === 1) {
    return (
      <div className="relative transition-all" style={{ position: "relative" }}>
        <div className="relative inline-block h-full w-full">
          <Link
            to={`/posts/${works[0].id}`}
            className="max-h-32 overflow-hidden rounded"
          >
            <img
              src={toResizedImageUrl(works[0].smallThumbnailImageURL, 480)}
              srcSet={toVideoThumbnailSrcSet(works[0])}
              // 高さ 288px（max-h-72）までに全体を収める
              sizes={`${Math.round((288 * works[0].smallThumbnailImageWidth) / (works[0].smallThumbnailImageHeight || 1)) || 288}px`}
              alt={works[0].title}
              className="max-h-72 w-full overflow-hidden rounded object-contain"
            />

            <div className="absolute top-1 left-1 opacity-50">
              <Badge variant={"secondary"} className="text-xs">
                {"video"}
              </Badge>
            </div>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <SSR breakpoints={[300, 600, 900, 1200]}>
      <RowsPhotoAlbum
        photos={works.map((work, _index) => ({
          key: work.id,
          src: work.smallThumbnailImageURL,
          alt: t.workTitle(work.title, work.enTitle, work),
          url: work.url,
          streamUid: work.streamUid,
          width: work.smallThumbnailImageWidth,
          height: work.smallThumbnailImageHeight,
          context: work,
        }))}
        targetRowHeight={
          props.targetRowHeight !== undefined ? props.targetRowHeight : 240
        }
        // 1 段しかないとき（動画が数本の人のページ）は幅いっぱいに広げず、この高さまでにする。
        // 縦長 2 本が高さ 940px に引き伸ばされてぼけていた
        rowConstraints={{ singleRowMaxHeight: 400 }}
        sizes={{
          size: "calc(100vw - 240px)",
          sizes: [{ viewport: "(max-width: 960px)", size: "100vw" }],
        }}
        render={{
          extras: (_, { photo, index }) => (
            <div key={index}>
              <div className="absolute right-1 bottom-12 z-10">
                <LikeButton
                  size={56}
                  targetWorkId={photo.context.id}
                  targetWorkOwnerUserId={photo.context.user?.id ?? ""}
                  defaultLiked={photo.context.isLiked}
                  defaultLikedCount={0}
                  isBackgroundNone={true}
                  strokeWidth={2}
                  likedCount={photo.context.likesCount}
                />
              </div>
              <div className="mt-2 flex flex-col space-y-2 overflow-hidden text-ellipsis">
                <Link
                  className="w-48 font-bold"
                  to={`/posts/${photo.context.id}`}
                >
                  <p className="overflow-hidden text-ellipsis text-nowrap text-xs">
                    {photo.context.title}
                  </p>
                </Link>
                <Link to={`/users/${photo.context.user?.id}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Avatar className="size-4">
                        <AvatarImage
                          className="size-4 rounded-full"
                          src={toIconImageUrl(photo.context.user?.iconUrl)}
                          alt={photo.context.user?.name}
                        />
                        <AvatarFallback />
                      </Avatar>
                      <span className="block text-nowrap font-bold text-sm ">
                        {photo.context.user?.name}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <div
                        data-list-like-count
                        className="flex items-center space-x-1"
                      >
                        <HeartGlyph className="size-3 fill-gray-400 text-gray-400" />
                        <span className="text-xs">
                          {photo.context.likesCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          ),
          link(props) {
            return (
              <div
                style={props.style}
                className={props.className}
                role={props.role}
                title={props["aria-label"]}
              >
                {props.children}
              </div>
            )
          },
          image(props, context) {
            return (
              <div
                className="relative transition-all"
                style={{ position: "relative" }}
              >
                <div className="relative inline-block h-full w-full">
                  <Link
                    to={`/posts/${context.photo.context.id}`}
                    className="overflow-hidden rounded"
                  >
                    <img
                      {...props}
                      src={
                        toResizedImageUrl(
                          context.photo.context.smallThumbnailImageURL,
                          480,
                        ) ?? props.src
                      }
                      srcSet={toVideoThumbnailSrcSet(context.photo.context)}
                      // 作品が少ない行は幅いっぱいに広がるので、並べ方を計算した結果の幅で選ばせる
                      sizes={`${Math.round(context.width)}px`}
                      alt={props.alt}
                      className="h-full w-full overflow-hidden rounded"
                    />

                    <div className="absolute top-1 left-1 opacity-50">
                      <Badge variant={"secondary"} className="text-xs">
                        {"video"}
                      </Badge>
                    </div>
                  </Link>
                </div>
              </div>
            )
          },
        }}
      />
    </SSR>
  )
}

export const PhotoAlbumVideoWorkFragment = graphql(
  `fragment PhotoAlbumVideoWork on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    url
    streamUid
    smallThumbnailImageHeight
    smallThumbnailImageWidth
    smallThumbnailImageURL
    largeThumbnailImageURL
    largeThumbnailImageWidth
    likesCount
    isLiked
    user {
      id
      name
      iconUrl
    }
  }`,
)
