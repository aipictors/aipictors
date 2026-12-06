import { type FragmentOf, graphql } from "gql.tada"
import { CarouselWithGradation } from "~/components/carousel-with-gradation"
import { LikeButton } from "~/components/like-button"
import { useContentText } from "~/hooks/use-content-text"
import { UserNameBadge } from "~/routes/($lang)._main._index/components/user-name-badge"
import { NovelWorkPreviewItem } from "~/routes/($lang)._main._index/components/video-work-preview-item"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type Props = {
  works: FragmentOf<typeof HomeNovelsWorkListItemFragment>[]
  title?: string
  tooltip?: string
  link?: string
  isCropped?: boolean
  onSelect?: (index: string) => void
}

/**
 * 小説作品一覧
 */
export function HomeNovelsWorksSection(props: Props) {
  const t = useContentText()
  if (!props.works) {
    return null
  }

  if (props.works.length === 0) {
    return null
  }

  return (
    <section className="relative space-y-4">
      <div className="flex items-center justify-between">
        {props.title && (
          <h2 className="items-center space-x-2 font-bold text-md">
            {props.title}
          </h2>
        )}
      </div>
      <CarouselWithGradation
        items={props.works.map((work, _index) => (
          // biome-ignore lint/correctness/useJsxKeyInIterable: Intentional
          <div className="h-full rounded border-2 border-gray border-solid">
            <div className="relative">
              <NovelWorkPreviewItem
                workId={work.id}
                imageUrl={work.smallThumbnailImageURL}
                title={t.workTitle(work.title, work.enTitle, work)}
                text={t.text(work.description, work.enDescription, {
                  translations: work.descriptionTranslations,
                  sourceLocale: work.sourceLocale,
                })}
                tags={[]}
                rating={work.rating}
              />
            </div>
            {work.user && (
              <>
                <UserNameBadge
                  userId={work.user.id}
                  userIconImageURL={withIconUrlFallback(work.user.iconUrl)}
                  name={work.user.name}
                  width={"sm"}
                  padding={"md"}
                />
                <div className="absolute right-0 bottom-0">
                  <LikeButton
                    size={56}
                    targetWorkId={work.id}
                    targetWorkOwnerUserId={work.user.id}
                    defaultLiked={work.isLiked}
                    defaultLikedCount={0}
                    isBackgroundNone={true}
                    strokeWidth={2}
                  />
                </div>
              </>
            )}
          </div>
        ))}
      />
    </section>
  )
}

export const HomeNovelsWorkListItemFragment = graphql(
  `fragment HomeNovelsWorkListItem on WorkNode @_unmask {
    id
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    description
    enDescription
    descriptionTranslations { locale text }
    smallThumbnailImageURL
    rating
    isLiked
    user {
      id
      name
      iconUrl
    }
  }`,
)
