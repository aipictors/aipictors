import { graphql, type ResultOf } from "gql.tada"
import {
  READING_CONFIGS,
  type ReadingKind,
  type ReadingSort,
} from "~/components/works-index/reading-works-config"
import {
  ReadingWorkFragment,
  type ReadingWork,
} from "~/components/works-index/reading-work-card"
import {
  toWorkExcerpt,
  WORKS_INDEX_PER_PAGE,
} from "~/components/works-index/works-index-params"
import type { ViewerRating } from "~/utils/viewer-ratings"

const JST_DATE_FORMAT = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "numeric",
  day: "numeric",
})

/**
 * サーバーで描く一覧の年齢制限（だれにでも同じ HTML を返すので、閲覧者の設定によらない）
 * 全年齢は全年齢と R-15、R18 は R18 だけ（R18G は見る人が自分で表示を選ぶものなので、画面で取り直すときだけ足す）
 */
export const toServerReadingRatings = (isSensitive: boolean): ViewerRating[] =>
  isSensitive ? ["R18"] : ["G", "R15"]

/**
 * 一覧の取得条件（サーバーの loader と画面での取り直しで同じものを使う）
 */
export const toReadingWorksVariables = (props: {
  kind: ReadingKind
  page: number
  sort: ReadingSort
  q: string
  /** タグで絞る（空なら絞らない） */
  tag?: string
  ratings: ViewerRating[]
}) => ({
  offset: props.page * WORKS_INDEX_PER_PAGE,
  limit: WORKS_INDEX_PER_PAGE,
  where: {
    workType: READING_CONFIGS[props.kind].workType,
    ratings: props.ratings,
    isNowCreatedAt: true,
    orderBy:
      props.sort === "popular"
        ? ("LIKES_COUNT" as const)
        : ("DATE_CREATED" as const),
    ...(props.q === "" ? {} : { search: props.q }),
    ...(props.tag ? { tagNames: [props.tag] } : {}),
  },
})

/**
 * 取得した作品をカードに出す形にする
 * 年齢制限を指定しても別の区分が返ることがあるので、区分でも確かめる
 */
export const toReadingWorks = (
  works: ResultOf<typeof ReadingWorksQuery>["works"],
  ratings: ViewerRating[],
): ReadingWork[] =>
  works
    .filter((work) => (ratings as string[]).includes(work.rating ?? ""))
    .map((work) => {
      const { description, createdAt, ...rest } = work
      return {
        ...rest,
        excerpt: toWorkExcerpt(description),
        dateText: JST_DATE_FORMAT.format(new Date(createdAt * 1000)),
      }
    })

export const ReadingWorksQuery = graphql(
  `query ReadingWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...ReadingWork
    }
    worksCount(where: $where)
  }`,
  [ReadingWorkFragment],
)
