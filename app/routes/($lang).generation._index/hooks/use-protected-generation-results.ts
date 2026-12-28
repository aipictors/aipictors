import { useLoyaltyStatus } from "~/lib/loyalty-perks"
import { useQuery, type WatchQueryFetchPolicy } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext } from "react"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"

/**
 * 保護している生成履歴（nanoid とメモ）。保護だけの一覧はサーバーが継続特典を足した上限（500 枚）まで 1 回で返す
 * （aipictors-system の PROTECTED_IMAGE_GENERATION_RESULTS_LIMIT_MAX）。
 * 以前は 128 枚ずつ 2 回取っていたが、aipictors-api が 1 回 100 件で切っていて 101〜128 枚目が抜け、
 * 150 枚保護している人に 122 枚と出て、上限に届いているのに保護できない理由が分からなかった
 */
export const viewerProtectedImageGenerationResultsQuery = graphql(
  `query ViewerProtectedImageGenerationResults {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: 500, where: { isProtected: true }) {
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
      fetchPolicy: props.fetchPolicy ?? "cache-and-network",
    },
  )
  const results: ProtectedResult[] = (
    data?.viewer?.imageGenerationResults ?? []
  ).flatMap((result) =>
    typeof result.nanoid === "string"
      ? [{ nanoid: result.nanoid, memo: result.memo ?? null }]
      : [],
  )
  return { results, refetch, maxProtectedCount }
}
