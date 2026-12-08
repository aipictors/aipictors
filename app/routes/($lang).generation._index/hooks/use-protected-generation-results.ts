import { useLoyaltyStatus } from "~/lib/loyalty-perks"
import { useQuery, type WatchQueryFetchPolicy } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext } from "react"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"

/** サーバーの 1 回の上限（aipictors-system の graphql.limitMax） */
const PAGE_SIZE = 128

/**
 * 保護している生成履歴（nanoid とメモ）。プレミアムは 200 枚まで保護できるので、2 ページ目はプレミアムのときだけ取る
 */
export const viewerProtectedImageGenerationResultsQuery = graphql(
  `query ViewerProtectedImageGenerationResults($isSecondPage: Boolean!) {
    viewer {
      id
      protectedFirst: imageGenerationResults(offset: 0, limit: 128, where: { isProtected: true }) {
        id
        nanoid
        memo
      }
      protectedSecond: imageGenerationResults(offset: 128, limit: 128, where: { isProtected: true }) @include(if: $isSecondPage) {
        id
        nanoid
        memo
      }
    }
  }`,
)

type ProtectedResult = { nanoid: string; memo: string | null }

/**
 * 保護できる枚数（aipictors-system の Pass.maxProtectedImageGenerationsCount と同じ。
 * 無料 56（1 ページ分）・ライト 100・スタンダード 150・プレミアム 200）
 */
export function useMaxProtectedCount() {
  const queryData = useGenerationQuery()
  const counts = config.passFeature.imageGenerationHistoriesCount
  const passType = queryData.currentPass?.type
  const isPaid =
    passType === "PREMIUM" || passType === "STANDARD" || passType === "LITE"
  // 継続特典: 3 か月目から +50（サーバーの上限と同じ）
  const loyalty = useLoyaltyStatus(isPaid)
  const bonus = isPaid ? (loyalty?.protectBonus ?? 0) : 0
  switch (passType) {
    case "PREMIUM":
      return counts.premium + bonus
    case "STANDARD":
      return counts.standard + bonus
    case "LITE":
      return counts.lite + bonus
    default:
      return counts.free
  }
}

/**
 * 保護している履歴の一覧を取る（一覧の画面で 1 回取り直す。カードは cache-only、メモ欄は cache-first で同じ結果を読む）
 */
export function useProtectedGenerationResults(
  props: { fetchPolicy?: WatchQueryFetchPolicy } = {},
) {
  const authContext = useContext(AuthContext)
  const maxProtectedCount = useMaxProtectedCount()
  const { data, refetch } = useQuery(
    viewerProtectedImageGenerationResultsQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
      variables: { isSecondPage: maxProtectedCount > PAGE_SIZE },
      fetchPolicy: props.fetchPolicy ?? "cache-and-network",
    },
  )
  const results: ProtectedResult[] = [
    ...(data?.viewer?.protectedFirst ?? []),
    ...(data?.viewer?.protectedSecond ?? []),
  ].flatMap((result) =>
    typeof result.nanoid === "string"
      ? [{ nanoid: result.nanoid, memo: result.memo ?? null }]
      : [],
  )
  return { results, refetch, maxProtectedCount }
}
