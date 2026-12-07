import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { isFeaturableSensitiveTag } from "~/utils/sensitive-tag-filter"

export type RecommendTag = {
  name: string
  /** ログイン中の人のいいねの傾向から選んだタグ（見出しを「あなたにおすすめ」にする） */
  isPersonal: boolean
}

/**
 * シリーズ・小説・コラムの一覧の、おすすめの棚に使うタグ
 * - viewerTags: ログイン中の人がよくいいねする作品のタグ（ログインしていなければ空）
 * - shelfTags: 棚にするタグ。その種類の作品でよく使われるタグのうち、いいねの傾向に合うものを先に、足りなければ人気のタグ
 * - chipTags: 「タグでさがす」に並べるタグ
 * R18 の一覧では、ガイドラインに触れそうな・未成年を連想させるタグを出さない（R18 の入口の見出しと同じ基準）
 */
export function useRecommendTags(props: {
  isSensitive: boolean
  workType: IntrospectionEnum<"WorkType">
  shelfCount: number
}) {
  const authContext = useContext(AuthContext)
  const viewer = useQuery(viewerFavoriteTagsQuery, {
    skip: !authContext.isLoggedIn,
    variables: { limit: 20, isSensitive: props.isSensitive },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const popular = useQuery(workTypeTagsQuery, {
    variables: {
      workType: props.workType,
      limit: 24,
      isSensitive: props.isSensitive,
    },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const isAllowed = (tag: string) =>
    !props.isSensitive || isFeaturableSensitiveTag(tag)
  const viewerTags = (viewer.data?.viewerFavoriteTags ?? []).filter(isAllowed)
  const popularTags = (popular.data?.workTypeTags ?? []).filter(isAllowed)
  const popularSet = new Set(popularTags)
  // いいねの傾向のタグは、その種類の作品にも使われているものだけ棚にする（棚が空にならないように）
  const personal = viewerTags.filter((tag) => popularSet.has(tag))
  const personalSet = new Set(personal)
  const shelfTags: RecommendTag[] = [
    ...personal.map((name) => ({ name, isPersonal: true })),
    ...popularTags
      .filter((tag) => !personalSet.has(tag))
      .map((name) => ({ name, isPersonal: false })),
  ].slice(0, props.shelfCount)
  const chipTags = [...new Set([...personal, ...popularTags])].slice(0, 16)
  return {
    viewerTags,
    shelfTags,
    chipTags,
    isLoading: popular.loading || (authContext.isLoggedIn && viewer.loading),
  }
}

const viewerFavoriteTagsQuery = graphql(
  `query ViewerFavoriteTags($limit: Int!, $isSensitive: Boolean) {
    viewerFavoriteTags(limit: $limit, isSensitive: $isSensitive)
  }`,
)

const workTypeTagsQuery = graphql(
  `query WorkTypeTags($workType: WorkType!, $limit: Int!, $isSensitive: Boolean) {
    workTypeTags(workType: $workType, limit: $limit, isSensitive: $isSensitive)
  }`,
)
