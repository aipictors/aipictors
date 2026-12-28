import { type FragmentOf, graphql } from "gql.tada"

export const CalendarWorkFragment = graphql(
  `fragment CalendarWork on WorkNode @_unmask {
    id
    title
    imageURL
    imageWidth
    imageHeight
    largeThumbnailImageURL
    smallThumbnailImageURL
    likesCount
  }`,
)

export type CalendarWork = FragmentOf<typeof CalendarWorkFragment>

export const calendarWorksQuery = graphql(
  `query CalendarWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...CalendarWork
    }
  }`,
  [CalendarWorkFragment],
)

export const calendarWorksCountQuery = graphql(
  `query CalendarWorksCount($where: WorksWhereInput) {
    worksCount(where: $where)
  }`,
)
