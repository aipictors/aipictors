import { toResizedImageUrl } from "~/utils/resized-image-url"
import { useContentText } from "~/hooks/use-content-text"
import { FollowButton } from "~/components/button/follow-button"
import { Link } from "~/lib/app/locale-router"
import { type FragmentOf, graphql } from "gql.tada"
import { LikeButton } from "~/components/like-button"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  user: FragmentOf<typeof UserSearchListItemFragment>
  works: FragmentOf<typeof UserSearchListItemWorkFragment>[]
}

export function UserSearchItem(props: Props) {
  const t = useContentText()
  const MAX_LENGTH = 40 // Set your desired maximum length

  const truncateText = (text: string, maxLength: number) => {
    if (text.length > maxLength) {
      return `${text.substring(0, maxLength)}...`
    }
    return text
  }

  return (
    <div className="flex flex-col space-y-2 md:flex-row">
      <div className="md:mr-4 md:flex">
        <Link to={`/users/${props.user.id}`}>
          <UserAvatarWithFrame
            alt={props.user.name}
            frame={props.user.avatarFrame}
            isAnimated={false}
            frameClassName="mt-2 mr-2"
            sizeClassName="size-10"
            src={toIconImageUrl(props.user.iconUrl)}
          />
        </Link>
        <div className="w-full md:w-48">
          <p className="mb-1 font-bold text-md">{props.user.name}</p>
          <p className="mb-2 max-h-16 overflow-hidden text-sm opacity-80">
            {truncateText(props.user.biography ?? "", MAX_LENGTH)}
          </p>
          <div className="mb-2">
            <FollowButton
              targetUserId={props.user.id}
              isFollow={props.user.isFollowee}
            />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-2 gap-y-2 md:justify-start">
        {props.works.map((work) => (
          <Link
            to={`/posts/${work.id}`}
            key={work.id}
            className="relative block"
          >
            <div className="size-32 rounded-md">
              <img
                className="size-32 rounded-md object-cover"
                alt={t.workTitle(work.title, work.enTitle, work)}
                src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                width={128}
                height={128}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="absolute right-0 bottom-0">
              <LikeButton
                size={56}
                targetWorkId={work.id}
                targetWorkOwnerUserId={work.user?.id ?? ""}
                defaultLiked={work.isLiked}
                defaultLikedCount={0}
                isBackgroundNone={true}
                strokeWidth={2}
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export const UserSearchListItemFragment = graphql(
  `fragment UserSearchListItem on UserNode  @_unmask {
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
    biography
    isFollowee
  }`,
)

export const UserSearchListItemWorkFragment = graphql(
  `fragment UserSearchListItemWork on WorkNode  @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    smallThumbnailImageURL
    isLiked
    user {
      id
    }
  }`,
)
