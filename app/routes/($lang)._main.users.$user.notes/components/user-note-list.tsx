import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { useContext } from "react"
import { TextWorkCard } from "~/components/user-works/text-work-card"
import {
  type UserWorksSort,
  UserWorksTabLayout,
} from "~/components/user-works/user-works-tab-layout"
import { AuthContext } from "~/contexts/auth-context"
import { useContentText } from "~/hooks/use-content-text"

type Props = {
  works: FragmentOf<typeof UserNotesItemFragment>[]
  page: number
  maxCount: number
  sort: UserWorksSort
  login: string
  /** R18 のページ（/r/users/:user）。R18・R18G の作品だけを出す */
  isSensitive?: boolean
}

/**
 * ユーザーページの「コラム」タブ
 */
export function UserNoteList(props: Props) {
  const authContext = useContext(AuthContext)
  const t = useContentText()
  const { t: tl } = useLingui()
  const userId = props.works[0]?.user?.id ?? ""

  // いいね済みかどうかは見ている人で変わるので、ログイン中だけ取り直す
  const { data } = useQuery(UserNotesQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn || userId === "",
    variables: {
      offset: props.page * 32,
      limit: 32,
      where: {
        userId,
        ratings: props.isSensitive ? ["R18", "R18G"] : ["G", "R15"],
        workType: "COLUMN",
        isNowCreatedAt: true,
        ...(props.sort === "popular"
          ? { orderBy: "LIKES_COUNT" as const, sort: "DESC" as const }
          : {}),
      },
    },
  })

  const works = data?.works ?? props.works

  return (
    <UserWorksTabLayout
      title={tl`コラム`}
      count={props.maxCount}
      basePath={`${props.isSensitive ? "/r" : ""}/users/${encodeURIComponent(props.login)}/notes`}
      page={props.page}
      perPage={32}
      sort={props.sort}
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {works.map((work) => (
          <TextWorkCard
            key={work.id}
            id={work.id}
            title={t.workTitle(work.title, work.enTitle, work)}
            description={work.description ?? null}
            thumbnailUrl={work.smallThumbnailImageURL}
            likesCount={work.likesCount}
            rating={work.rating}
          />
        ))}
      </div>
    </UserWorksTabLayout>
  )
}

export const UserNotesItemFragment = graphql(
  `fragment UserNotesItem on WorkNode @_unmask {
    id
    smallThumbnailImageURL
    rating
    isLiked
    title
    enTitle
    titleTranslations { locale text }
    sourceLocale
    likesCount
    description
    user {
      id
      name
      iconUrl
      login
    }
  }`,
)

const UserNotesQuery = graphql(
  `query UserNotes($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...UserNotesItem
    }
    worksCount(where: $where)
  }`,
  [UserNotesItemFragment],
)
