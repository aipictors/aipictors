import { gql, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import type { FragmentOf } from "gql.tada"
import { BadgeCheck, ShieldCheck } from "lucide-react"
import { Badge } from "~/components/ui/badge"
import { Link } from "~/lib/app/locale-router"
import { extractWorkUserModels } from "~/lib/user-models/work-user-models"
import { useWorkOriginalJudgment } from "~/lib/work-original-judgment"
import type { workArticleFragment } from "~/routes/($lang)._main.posts.$post._index/components/work-article-fragments"
import { WorkArticleUserModelBadges } from "~/routes/($lang)._main.posts.$post._index/components/work-article-user-model-badges"
import {
  toAiRankingPath,
  toDateTextUrl,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article-utils"
import { toRatingText } from "~/utils/work/to-rating-text"
import { toStyleText } from "~/utils/work/to-style-text"

const workRatingDecisionQuery = gql`
  query WorkRatingDecision($id: ID!) {
    work(id: $id) {
      id
      ratingDecision
    }
  }
`

/**
 * 年齢区分を運営が決めたか（AUTO: 自動判定で上げた / MODERATOR: 運営が確認して決めた / null: 投稿者が選んだ区分）
 */
function useWorkRatingDecision(workId: string) {
  const { data } = useQuery<{
    work: { id: string; ratingDecision: "AUTO" | "MODERATOR" | null } | null
  }>(workRatingDecisionQuery, { variables: { id: workId }, ssr: false })
  return data?.work?.ratingDecision ?? null
}

/**
 * オリジナル（運営の判定）、モデル、対象年齢、スタイル、入賞のバッジ
 */
export function WorkArticleBadges(props: {
  work: FragmentOf<typeof workArticleFragment>
}) {
  const { t } = useLingui()
  const originalJudgment = useWorkOriginalJudgment(props.work.id)
  const ratingDecision = useWorkRatingDecision(props.work.id)
  // 生成に使った「みんなのモデル」（生成情報を公開している作品だけ prompt / pngInfo が届く）
  const userModels = extractWorkUserModels([
    props.work.prompt,
    props.work.pngInfo,
  ])
  const hasUserCheckpoint = userModels.some(
    (model) => model.kind === "CHECKPOINT",
  )
  // どのモデルか分からない名前は、生成モデルが分かるときは出さない
  const isVagueModel =
    /^custommodel/i.test(props.work.model ?? "") ||
    props.work.model === "その他"

  return (
    // 印のリンクは押せる高さを 24px に（印そのものは 20〜22px）
    <div className="flex flex-wrap items-center gap-2 [&>a]:inline-flex [&>a]:min-h-6 [&>a]:items-center">
      {originalJudgment === "ORIGINAL" && (
        <Link to="/fan-works-policy">
          <Badge
            className="flex items-center gap-1"
            title={t`運営がオリジナル作品と確認した作品です`}
          >
            <BadgeCheck className="size-4" />
            <span className="text-md">{t`オリジナル（運営確認）`}</span>
          </Badge>
        </Link>
      )}
      {props.work.model !== undefined &&
        props.work.model !== null &&
        props.work.model?.length !== 0 &&
        !(hasUserCheckpoint && isVagueModel) && (
          <Link to={`/models/${props.work.model}`}>
            <Badge variant="secondary" className="flex items-center space-x-2">
              <span className="text-md">
                {t`使用モデル名`}
                {":"}
              </span>
              <span className="text-md">{props.work.model}</span>
            </Badge>
          </Link>
        )}
      {userModels.length > 0 && (
        <WorkArticleUserModelBadges refs={userModels} />
      )}
      {props.work.rating !== null && (
        <Badge variant="secondary" className="flex items-center space-x-2">
          <span className="text-md">
            {t`対象年齢`}
            {":"}
          </span>
          {toRatingText(props.work.rating)}
        </Badge>
      )}
      {props.work.rating !== null && ratingDecision !== null && (
        <Link to="/terms/r18">
          <Badge
            variant="outline"
            className="flex items-center gap-1"
            title={
              ratingDecision === "AUTO"
                ? t`投稿後に運営の自動判定でこの年齢区分に変更されました。投稿者が選んだ区分ではありません`
                : t`運営が確認してこの年齢区分に設定しました`
            }
          >
            <ShieldCheck className="size-4" />
            <span className="text-md">
              {ratingDecision === "AUTO"
                ? t`運営の自動判定で区分を変更`
                : t`運営が確認して区分を設定`}
            </span>
          </Badge>
        </Link>
      )}
      <Badge variant="secondary" className="flex items-center space-x-2">
        <span className="text-md">
          {t`スタイル`}
          {":"}
        </span>
        {toStyleText(props.work.style)}
      </Badge>

      {props.work.isPromotion === true && (
        <Badge variant="secondary" className="flex items-center space-x-2">
          <span className="text-md">
            {t({ message: "宣伝作品", context: "Promoted" })}
          </span>
        </Badge>
      )}
      {props.work.dailyRanking && (
        <Link
          to={`/rankings/${toDateTextUrl(props.work.createdAt, "yyyy/MM/dd")}`}
        >
          <Badge variant="secondary" className="flex items-center space-x-2">
            {t`デイリー入賞`} {props.work.dailyRanking} {t`位`}
          </Badge>
        </Link>
      )}
      {props.work.weeklyRanking && (
        <Badge variant="secondary" className="flex items-center space-x-2">
          {t`ウィークリー入賞`} {props.work.weeklyRanking} {t`位`}
        </Badge>
      )}
      {props.work.monthlyRanking && (
        <Link
          to={`/rankings/${toDateTextUrl(props.work.createdAt, "yyyy/MM")}`}
        >
          <Badge variant="secondary" className="flex items-center space-x-2">
            {t`マンスリー入賞`} {props.work.monthlyRanking} {t`位`}
          </Badge>
        </Link>
      )}
      {props.work.aiDailyRanking && (
        <Link to={toAiRankingPath(props.work.aiDailyRanking) ?? "/ai-rankings"}>
          <Badge variant="secondary" className="flex items-center space-x-2">
            {t`AIデイリー入賞`} {props.work.aiDailyRanking.rank} {t`位`}
          </Badge>
        </Link>
      )}
      {props.work.aiWeeklyRanking && (
        <Link
          to={toAiRankingPath(props.work.aiWeeklyRanking) ?? "/ai-rankings"}
        >
          <Badge variant="secondary" className="flex items-center space-x-2">
            {t`AIウィークリー入賞`} {props.work.aiWeeklyRanking.rank} {t`位`}
          </Badge>
        </Link>
      )}
      {props.work.aiMonthlyRanking && (
        <Link
          to={toAiRankingPath(props.work.aiMonthlyRanking) ?? "/ai-rankings"}
        >
          <Badge variant="secondary" className="flex items-center space-x-2">
            {t`AIマンスリー入賞`} {props.work.aiMonthlyRanking.rank} {t`位`}
          </Badge>
        </Link>
      )}
    </div>
  )
}
