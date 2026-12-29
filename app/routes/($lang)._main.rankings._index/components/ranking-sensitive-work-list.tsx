import { useQuery } from "@apollo/client/index"
import type { FragmentOf } from "gql.tada"
import { graphql } from "gql.tada"
import { useContext } from "react"
import {
  RankingList,
  RankingPodium,
} from "~/components/ranking/ranking-awards-view"
import { AuthContext } from "~/contexts/auth-context"

type Props = {
  awards: FragmentOf<typeof SensitiveWorkAwardListItemFragment>[]
  year: number
  month: number
  day: number | null
  weekIndex: number | null
  /** 日間で、お題の作品を除いた集計（DAILY_NO_THEME）を出す */
  isDailyNoTheme?: boolean
  /** ルーキーランキングなど、渡した awards をそのまま出す（通常のランキングで取り直して上書きしない） */
  isFixedAwards?: boolean
}

/** ログイン中は通常のランキングを取り直して（いいね済みなどを反映して）出す。固定の一覧は取り直さない */
export const shouldRefetchSensitiveWorkAwards = (state: {
  isLoading: boolean
  isNotLoggedIn: boolean
  isFixedAwards?: boolean
}) => !state.isFixedAwards && !state.isLoading && !state.isNotLoggedIn

export function RankingSensitiveWorkList(props: Props) {
  const appContext = useContext(AuthContext)

  const works = props.awards

  const { data: awardWorks } = useQuery(workAwardsQuery, {
    skip: !shouldRefetchSensitiveWorkAwards({
      isLoading: appContext.isLoading,
      isNotLoggedIn: appContext.isNotLoggedIn,
      isFixedAwards: props.isFixedAwards,
    }),
    variables: {
      offset: 0,
      limit: 200,
      where: {
        year: props.year,
        month: props.month,
        ...(props.day && { day: props.day }),
        ...(props.weekIndex && { weekIndex: props.weekIndex }),
        isSensitive: true,
        ...(props.day && props.isDailyNoTheme
          ? { type: "DAILY_NO_THEME" as const }
          : {}),
      },
    },
  })

  const workAwards = awardWorks?.workAwards ?? works

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-8 md:space-y-6">
      <RankingPodium items={workAwards} />
      <RankingList items={workAwards.slice(3)} startRank={4} />
    </div>
  )
}

export const SensitiveWorkAwardListItemFragment = graphql(
  `fragment SensitiveWorkAwardListItem on WorkAwardNode @_unmask {
      id
      index
      dateText
      work {
        id
        title
        enTitle
        titleTranslations { locale text }
        sourceLocale
        accessType
        adminAccessType
        type
        likesCount
        commentsCount
        bookmarksCount
        viewsCount
        createdAt
        rating
        isTagEditable
        smallThumbnailImageURL
        smallThumbnailImageHeight
        smallThumbnailImageWidth
        largeThumbnailImageURL
        largeThumbnailImageHeight
        largeThumbnailImageWidth
        type
        prompt
        negativePrompt
        isLiked
        thumbnailImagePosition
        description
        url
        subWorksCount
        tags {
          name
        }
        user {
          id
          name
          iconUrl
        }
      }
  }`,
)

const workAwardsQuery = graphql(
  `query WorkAwards($offset: Int!, $limit: Int!, $where: WorkAwardsWhereInput!) {
    workAwards(offset: $offset, limit: $limit, where: $where) {
      ...SensitiveWorkAwardListItem
    }
  }`,
  [SensitiveWorkAwardListItemFragment],
)
