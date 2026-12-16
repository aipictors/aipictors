import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Loader2,
  MessageSquare,
  NotebookPen,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { AutoTranslationToggle } from "~/components/auto-translated-text"
import { Button } from "~/components/ui/button"
import { useAutoTranslation } from "~/hooks/use-auto-translation"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { AiEvaluationHistorySheet } from "~/components/ai-evaluation/ai-evaluation-history-sheet"
import {
  AI_EVALUATOR_AVATARS,
  AI_EVALUATOR_META,
  isAiEvaluatorPersonality,
  toScoreBand,
} from "~/components/ai-evaluation/ai-evaluation-personas"
import { AiEvaluationRadarChart } from "~/routes/($lang)._main.posts.$post._index/components/ai-evaluation-radar-chart"

type BotEvaluation = {
  cutenessScore: number | null
  coolnessScore: number | null
  beautyScore: number | null
  originalityScore: number | null
  compositionScore: number | null
  colorScore: number | null
  detailScore: number | null
  consistencyScore: number | null
  overallScore: number | null
  comment: string | null
  personality: string | null
}

type Props = {
  evaluation: BotEvaluation | null
  personality?: string | null
  isVisible: boolean
  isBotGradingEnabled: boolean
  isBotGradingPublic: boolean
  isOwner?: boolean
  workId: string
  /** 評価がないときの状況（FAILED: 何度か試してもできなかった / REFUSED: 内容を理由に評価しなかった） */
  status?: string | null
  /** この作品が R18 か（評価ノートを R18 の一覧から始める） */
  isSensitive?: boolean
}

/** 作成中のあいだ、結果が出たか見に行く間隔 */
const POLL_INTERVAL_MS = 15_000

/** これより長いコメントは途中まで出す */
const COMMENT_FOLD_LENGTH = 120
const COMMENT_PREVIEW_LENGTH = 100

const getAiEvaluationHiddenKey = (workId: string) =>
  `ai-evaluation-hidden-${workId}`

const loadAiEvaluationHidden = (workId: string): boolean => {
  try {
    return localStorage.getItem(getAiEvaluationHiddenKey(workId)) === "true"
  } catch {
    return false
  }
}

const saveAiEvaluationHidden = (workId: string, hidden: boolean): void => {
  try {
    localStorage.setItem(getAiEvaluationHiddenKey(workId), hidden.toString())
  } catch {
    // LocalStorage書き込みに失敗した場合は無視
  }
}

const AVATARS = AI_EVALUATOR_AVATARS

function ScoreRing(props: { score: number }) {
  const band = toScoreBand(props.score)
  const radius = 26
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative size-16 shrink-0">
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="-rotate-90 size-full"
      >
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth="6"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={band.ring}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={
            circumference * (1 - Math.min(100, props.score) / 100)
          }
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-black text-xl tabular-nums">
        {props.score}
      </span>
    </div>
  )
}

function ScoreBar(props: { label: string; score: number }) {
  return (
    <div className="grid grid-cols-[5rem_1fr_2rem] items-center gap-2 text-xs">
      <span className="truncate text-muted-foreground">{props.label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-primary/70"
          style={{ width: `${Math.min(100, props.score)}%` }}
        />
      </span>
      <span className="text-right font-medium tabular-nums">{props.score}</span>
    </div>
  )
}

/** できなかったAI評価のやり直し（作者のみ） */
function AiEvaluationRetryButton(props: {
  workId: string
  onRetried: () => void
}) {
  const { t } = useLingui()
  const [retry, { loading: isRetrying }] = useMutation(
    retryWorkBotGradingMutation,
  )
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={isRetrying}
      onClick={async () => {
        try {
          await retry({ variables: { workId: props.workId } })
          props.onRetried()
        } catch {
          toast(t`やり直しに失敗しました。時間をおいてお試しください`)
        }
      }}
    >
      {isRetrying ? (
        <Loader2 className="mr-1.5 size-4 animate-spin" />
      ) : (
        <RotateCcw className="mr-1.5 size-4" />
      )}
      {t({ message: `やり直す`, context: "Retry" })}
    </Button>
  )
}

/**
 * AI評価（総合点・作品へのコメント・項目ごとの点）
 */
/**
 * AI評価のコメント。英語の画面では日本語のコメントを自動で英語にする
 */
function AiEvaluationComment(props: {
  comment: string
  name: string
  avatar: string
  /** アイコン・名前を押したとき（評価ノートを開く） */
  onOpenHistory?: () => void
}) {
  const { t } = useLingui()
  const [isCommentExpanded, setIsCommentExpanded] = useState(false)
  const translation = useAutoTranslation(props.comment)
  const comment = translation.text
  const isCommentLong = comment.length > COMMENT_FOLD_LENGTH

  return (
    <div className="mt-3 flex items-start gap-2.5">
      <button
        type="button"
        onClick={props.onOpenHistory}
        disabled={!props.onOpenHistory}
        className="group/avatar relative shrink-0 rounded-full transition-transform enabled:hover:scale-105"
        aria-label={t`${props.name}の評価ノートを見る`}
        title={t`${props.name}の評価ノートを見る`}
        data-testid="ai-evaluation-avatar"
      >
        <img
          src={props.avatar}
          alt=""
          className="size-9 rounded-full object-cover ring-2 ring-transparent transition-shadow group-enabled/avatar:group-hover/avatar:ring-primary/50"
          width={36}
          height={36}
          loading="lazy"
          decoding="async"
        />
        {props.onOpenHistory && (
          <span className="-right-0.5 -bottom-0.5 absolute flex size-4 items-center justify-center rounded-full bg-background shadow ring-1 ring-border">
            <NotebookPen className="size-2.5 text-muted-foreground" />
          </span>
        )}
      </button>
      <div className="min-w-0 flex-1">
        {props.onOpenHistory ? (
          <button
            type="button"
            onClick={props.onOpenHistory}
            className="font-medium text-xs hover:underline"
          >
            {props.name}
          </button>
        ) : (
          <p className="font-medium text-xs">{props.name}</p>
        )}
        <p className="mt-0.5 whitespace-pre-wrap break-words text-sm leading-relaxed">
          {isCommentLong && !isCommentExpanded
            ? `${comment.substring(0, COMMENT_PREVIEW_LENGTH)}…`
            : comment}
        </p>
        <AutoTranslationToggle translation={translation} className="mt-1" />
        {isCommentLong && (
          <button
            type="button"
            onClick={() => setIsCommentExpanded((value) => !value)}
            className="mt-1 flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
          >
            {isCommentExpanded ? (
              <ChevronUp className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
            {isCommentExpanded ? t`閉じる` : t`もっと見る`}
          </button>
        )}
      </div>
    </div>
  )
}

export function AiEvaluationDisplay(props: Props) {
  const { t: tl, i18n } = useLingui()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  useEffect(() => {
    setIsHidden(loadAiEvaluationHidden(props.workId))
  }, [props.workId])

  const canView =
    props.isVisible &&
    props.isBotGradingEnabled &&
    (props.isBotGradingPublic || props.isOwner === true)

  // 作成中は結果が出るまで見に行く（再読み込みしなくても出るように）
  const isPending =
    canView &&
    props.evaluation === null &&
    props.status !== "FAILED" &&
    props.status !== "REFUSED"
  const {
    data: latest,
    refetch,
    startPolling,
    stopPolling,
  } = useQuery(aiEvaluationStatusQuery, {
    skip: !isPending || typeof window === "undefined",
    pollInterval: POLL_INTERVAL_MS,
    // 見ていないタブでは取りに行かない
    skipPollAttempt: () => document.visibilityState === "hidden",
    fetchPolicy: "network-only",
    errorPolicy: "ignore",
    variables: { id: props.workId },
  })

  // 結果が出た（または評価しないと決まった）ら止める。
  // skip は最初の props だけで決まるので、止めないと結果が出たあともページを開いている間ずっと取りに行っていた
  const latestStatus = latest?.work?.botEvaluationStatus
  const isLatestSettled =
    (latest?.work?.botEvaluation ?? null) !== null ||
    latestStatus === "FAILED" ||
    latestStatus === "REFUSED"
  useEffect(() => {
    if (isLatestSettled) stopPolling()
  }, [isLatestSettled, stopPolling])

  const [isRetried, setIsRetried] = useState(false)

  if (!canView) {
    return null
  }

  const evaluation = props.evaluation ?? latest?.work?.botEvaluation ?? null
  const status = isRetried
    ? "PENDING"
    : (latest?.work?.botEvaluationStatus ?? props.status)
  const personality = props.personality ?? evaluation?.personality ?? null

  const historyPersonality = isAiEvaluatorPersonality(personality)
    ? personality
    : null
  // 評価者の名前（ぴくたーちゃん・女性AI など。評価ノートの見出しと同じ）
  const name = historyPersonality
    ? i18n._(AI_EVALUATOR_META[historyPersonality].name)
    : "AI"
  const openHistory = historyPersonality
    ? () => setIsHistoryOpen(true)
    : undefined
  const historySheet = historyPersonality ? (
    <AiEvaluationHistorySheet
      open={isHistoryOpen}
      onOpenChange={setIsHistoryOpen}
      personality={historyPersonality}
      currentWorkId={props.workId}
      isCurrentSensitive={props.isSensitive}
    />
  ) : null
  const avatar = AVATARS[personality ?? ""] ?? AVATARS.robot

  if (isHidden) {
    return (
      <div className="w-full max-w-2xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIsHidden(false)
            saveAiEvaluationHidden(props.workId, false)
          }}
          data-testid="ai-evaluation-reopen-button"
          className="text-muted-foreground"
        >
          <MessageSquare className="mr-2 h-4 w-4" />
          {tl`AI評価を表示`}
        </Button>
      </div>
    )
  }

  if (evaluation === null) {
    // 内容を理由に評価しなかったものは、作者にも何も出さない
    if (status === "REFUSED") return null

    if (status === "FAILED") {
      // 見ている人には関係のない失敗なので、作者にだけ伝える
      if (!props.isOwner) return null
      return (
        <div className="flex w-full max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-dashed p-4">
          <TriangleAlert className="size-5 shrink-0 text-amber-500" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-sm">
              {tl`この作品はAI評価できませんでした`}
            </p>
            <p className="text-muted-foreground text-xs">
              {tl`何度か試しましたが、AIが評価を返しませんでした。内容によっては評価できないことがあります。`}
            </p>
          </div>
          <AiEvaluationRetryButton
            workId={props.workId}
            onRetried={() => {
              setIsRetried(true)
              void refetch()
              startPolling(POLL_INTERVAL_MS)
            }}
          />
        </div>
      )
    }

    if (!props.isBotGradingPublic && props.isOwner) {
      return (
        <div className="flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-dashed p-4">
          <EyeOff className="size-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium text-sm">{tl`AI評価は非公開設定です`}</p>
            <p className="text-muted-foreground text-xs">
              {tl`他のユーザーには表示されません`}
            </p>
          </div>
        </div>
      )
    }

    return (
      <div className="flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-dashed p-4">
        <Loader2 className="size-5 shrink-0 animate-spin text-primary" />
        <div>
          <p className="font-medium text-sm">{tl`AI評価を生成中です`}</p>
          <p className="text-muted-foreground text-xs">
            {tl`混み合っているときは数分かかることがあります。できあがるとここに表示します`}
          </p>
        </div>
      </div>
    )
  }

  const qualityScores = [
    {
      key: "composition",
      label: tl`構図`,
      score: evaluation.compositionScore,
    },
    { key: "color", label: tl`色彩`, score: evaluation.colorScore },
    {
      key: "detail",
      label: tl`細部`,
      score: evaluation.detailScore,
    },
    {
      key: "beauty",
      label: tl`美しさ`,
      score: evaluation.beautyScore,
    },
    {
      key: "originality",
      label: tl`独創性`,
      score: evaluation.originalityScore,
    },
    {
      key: "consistency",
      label: tl`一貫性`,
      score: evaluation.consistencyScore,
    },
  ].flatMap((item) =>
    item.score === null ? [] : [{ ...item, score: item.score }],
  )
  const styleScores = [
    {
      key: "cuteness",
      label: tl`可愛さ`,
      score: evaluation.cutenessScore,
    },
    {
      key: "coolness",
      label: tl`かっこよさ`,
      score: evaluation.coolnessScore,
    },
  ].flatMap((item) =>
    item.score === null ? [] : [{ ...item, score: item.score }],
  )

  const hasScores = qualityScores.length > 0 || styleScores.length > 0

  if (!hasScores && !evaluation.comment) {
    return null
  }

  const overallScore = evaluation.overallScore
  const band = overallScore === null ? null : toScoreBand(overallScore)
  const strengths = [...qualityScores]
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
  const comment = evaluation.comment

  return (
    <section
      aria-label={tl`AI評価`}
      className="relative w-full max-w-2xl rounded-2xl border bg-card p-4"
    >
      <button
        type="button"
        onClick={() => {
          setIsHidden(true)
          saveAiEvaluationHidden(props.workId, true)
        }}
        data-testid="ai-evaluation-close-button"
        className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={tl`AI評価を閉じる`}
      >
        <X className="size-4" />
      </button>

      <div className="flex items-center gap-3 pr-7">
        {overallScore !== null ? (
          <ScoreRing score={overallScore} />
        ) : (
          <img
            src={avatar}
            alt=""
            className="size-12 shrink-0 rounded-full object-cover"
            width={48}
            height={48}
            loading="lazy"
            decoding="async"
          />
        )}
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
            <Sparkles className="size-3.5" />
            {tl`AI評価`}
          </p>
          {band && (
            <p className={cn("font-bold text-base leading-tight", band.text)}>
              {i18n._(band.label)}
            </p>
          )}
          {strengths.length > 0 && (
            <p className="flex flex-wrap gap-1">
              {strengths.map((item) => {
                // 英語の文では小文字にする（Strong composition）
                const strengthLabel =
                  i18n.locale === DEFAULT_LOCALE
                    ? item.label
                    : item.label.toLowerCase()
                return (
                  <span
                    key={item.key}
                    className="rounded-full bg-muted px-2 py-0.5 text-[11px] leading-4"
                  >
                    {tl`${strengthLabel}が光る`}
                  </span>
                )
              })}
            </p>
          )}
        </div>
      </div>

      {comment && (
        <AiEvaluationComment
          comment={comment}
          name={name}
          avatar={avatar}
          onOpenHistory={openHistory}
        />
      )}

      {hasScores && (
        <>
          <button
            type="button"
            onClick={() => setIsExpanded((value) => !value)}
            aria-expanded={isExpanded}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-muted-foreground text-xs transition-colors hover:bg-muted hover:text-foreground"
          >
            {isExpanded ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
            {isExpanded ? tl`項目ごとの点を閉じる` : tl`項目ごとの点を見る`}
          </button>

          {isExpanded && (
            <div className="mt-2 grid items-center gap-4 border-t pt-3 sm:grid-cols-[1fr_minmax(0,240px)]">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  {qualityScores.map((item) => (
                    <ScoreBar
                      key={item.key}
                      label={item.label}
                      score={item.score}
                    />
                  ))}
                </div>
                {styleScores.length > 0 && (
                  <div className="space-y-1.5 border-t pt-3">
                    <p className="text-[11px] text-muted-foreground">
                      {tl`作風の傾向（高いほど良いわけではありません）`}
                    </p>
                    {styleScores.map((item) => (
                      <ScoreBar
                        key={item.key}
                        label={item.label}
                        score={item.score}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="mx-auto w-full max-w-[240px]">
                <AiEvaluationRadarChart
                  animate={true}
                  scores={{
                    cuteness: evaluation.cutenessScore ?? 0,
                    coolness: evaluation.coolnessScore ?? 0,
                    beauty: evaluation.beautyScore ?? 0,
                    originality: evaluation.originalityScore ?? 0,
                    composition: evaluation.compositionScore ?? 0,
                    color: evaluation.colorScore ?? 0,
                    detail: evaluation.detailScore ?? 0,
                    consistency: evaluation.consistencyScore ?? 0,
                  }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground sm:col-span-2">
                {tl`AIが画像から判断した目安で、作品の価値を決めるものではありません。`}
              </p>
            </div>
          )}
        </>
      )}

      {openHistory && (
        <button
          type="button"
          onClick={openHistory}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-muted-foreground text-xs transition-colors hover:bg-muted hover:text-foreground"
          data-testid="ai-evaluation-open-history"
        >
          <NotebookPen className="size-3.5" />
          {tl`${name}がほかに評価した作品を見る`}
        </button>
      )}
      {historySheet}
    </section>
  )
}

const aiEvaluationStatusQuery = graphql(
  `query AiEvaluationStatus($id: ID!) {
    work(id: $id) {
      id
      botEvaluationStatus
      botEvaluation {
        cutenessScore
        coolnessScore
        beautyScore
        originalityScore
        compositionScore
        colorScore
        detailScore
        consistencyScore
        overallScore
        comment
        personality
      }
    }
  }`,
)

const retryWorkBotGradingMutation = graphql(
  `mutation RetryWorkBotGrading($workId: ID!) {
    retryWorkBotGrading(workId: $workId)
  }`,
)
