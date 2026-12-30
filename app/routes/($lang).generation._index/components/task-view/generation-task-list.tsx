import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { type FragmentOf, graphql } from "gql.tada"
import { Suspense, useEffect, useMemo, useState } from "react"
import { ErrorBoundary } from "react-error-boundary"
import { toast } from "sonner"
import { GenerationContinueNotice } from "~/components/generation/generation-continue-notice"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { ScrollArea } from "~/components/ui/scroll-area"
import { useContentText } from "~/hooks/use-content-text"
import { useLayoutVariant } from "~/hooks/use-layout-variant"
import { cn } from "~/lib/utils"
import { ErrorResultCard } from "~/routes/($lang).generation._index/components/error-result-card"
import { FallbackTaskCard } from "~/routes/($lang).generation._index/components/fallback-task-card"
import {
  GenerationResultCardFragment,
  GenerationResultCardTaskFragment,
  GenerationTaskCard,
} from "~/routes/($lang).generation._index/components/generation-task-card"
import { PendingGenerationCard } from "~/routes/($lang).generation._index/components/pending-generation-card"
import { PlanUpgradePrompt } from "~/routes/($lang).generation._index/components/plan-upgrade-prompt"
import { MobilePullToRefresh } from "~/routes/($lang).generation._index/components/task-view/mobile-pull-to-refresh"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"
import { useFinishingGenerationTasks } from "~/routes/($lang).generation._index/hooks/use-finishing-generation-tasks"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { usePendingGenerationRequests } from "~/routes/($lang).generation._index/hooks/use-pending-generation-requests"
import { useRestoreGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-restore-generation-noise"
import { toTaskSizeType } from "~/routes/($lang).generation._index/types/generation-size"
import type { TaskContentPositionType } from "~/routes/($lang).generation._index/types/task-content-position-type"
import { isInfoOnlyHistory } from "~/routes/($lang).generation._index/utils/generation-retention"
import { getMaxPagesByPlan } from "~/routes/($lang).generation._index/utils/get-max-pages-by-plan"
import {
  toPostedWorkMap,
  toSearchableSeeds,
} from "~/routes/($lang).generation._index/utils/posted-generations"
import { StudioTaskSceneBadge } from "~/routes/($lang).generation_.studio/components/studio-task-scene-badge"

type Props = {
  rating: number
  protect: number
  isEditMode: boolean
  selectedTaskIds: string[]
  thumbnailSize: number
  taskContentPositionType: TaskContentPositionType
  hidedTaskIds: string[]
  viewCount?: number
  currentPage: number
  results: FragmentOf<typeof GenerationTaskListItemFragment>[]
  tasks: FragmentOf<typeof GenerationTaskListItemTaskFragment>[]
  userToken: string
  setCurrentPage: (currentPage: number) => void
  setSelectedTaskIds: (selectedTaskIds: string[]) => void
  onCancel?(): void
  setHidedTaskIds: (hidedTaskIds: string[]) => void
  onRefresh?: () => Promise<void> | void
}

/**
 * 画像生成履歴の一覧
 */
export function GenerationTaskList(props: Props) {
  const context = useGenerationContext()

  const [, setScheduler] = useGenerationScheduler()
  const restoreNoise = useRestoreGenerationNoise()

  const queryData = useGenerationQuery()

  const t = useContentText()
  const { t: tl } = useLingui()

  const state = GenerationConfigContext.useSelector((snap) => {
    return snap.value
  })

  const tasks = props.tasks

  /**
   * 生成ボタンを押した直後の「送信中」の仮カード（1ページ目だけに出す）
   */
  const pendingRequests = usePendingGenerationRequests(
    (tasks ?? []).filter((task) => {
      return (
        !task.imageUrl &&
        (task.status === "PENDING" || task.status === "IN_PROGRESS")
      )
    }).length,
  )

  // 生成が終わって生成中の一覧から抜けたが、できあがりの一覧にまだ届いていないもの（そのまま出し続ける）
  const finishingTasks = useFinishingGenerationTasks(
    tasks,
    props.results.flatMap((result) => (result.nanoid ? [result.nanoid] : [])),
    props.onRefresh,
  )

  const pendingCards =
    props.currentPage === 0
      ? pendingRequests.flatMap((request) => {
          return Array.from({ length: request.count }, (_, index) => ({
            key: `${request.key}-${index}`,
            isSent: request.isSent,
          }))
        })
      : []

  if (tasks === undefined) {
    return null
  }

  const imageGenerationTasks = tasks ?? []

  /**
   * 非表示指定のタスクを除外
   */
  const currentTasks = imageGenerationTasks.filter((task) => {
    return (
      task.status === "RESERVED" ||
      (task.nanoid && !props.hidedTaskIds.includes(task.nanoid))
    )
  })

  const currentResults =
    props.results.filter((task) => {
      return task.nanoid && !props.hidedTaskIds.includes(task.nanoid)
    }) ?? []

  const onDelete = (taskId: string) => {
    props.setHidedTaskIds([...props.hidedTaskIds, ...taskId.split(",")])
  }

  const onRestore = (taskId: string) => {
    const task = tasks.find((task) => task.nanoid === taskId)
    if (typeof task === "undefined") return
    context.updateSettings(
      task.model.id,
      task.steps,
      task.model.type,
      task.sampler,
      task.scale,
      task.vae ?? "",
      task.prompt,
      task.negativePrompt,
      task.seed,
      toTaskSizeType(task),
      task.clipSkip,
      null,
      null,
      null,
      null,
    )
    setScheduler(task.scheduler ?? null)
    restoreNoise(task)
    toast(tl`設定を復元しました`)
  }

  // 保存期間を過ぎて画像だけ消えた履歴は、生成情報のカードとして出す
  const currentPlan = queryData.currentPass?.type
  const nowSeconds = Math.floor(Date.now() / 1000)

  const activeTasks = currentTasks.filter((task) => {
    if (task.isDeleted) return false
    if (!task.imageUrl && task.status === "DONE")
      return isInfoOnlyHistory(task, currentPlan, nowSeconds)
    return (
      task.status === "PENDING" ||
      task.status === "IN_PROGRESS" ||
      task.status === "DONE" ||
      task.status === "RESERVED" ||
      task.status === "ERROR"
    )
  })

  const activeResults = currentResults.filter((result) => {
    if (!result.imageUrl && result.status === "DONE")
      return isInfoOnlyHistory(result, currentPlan, nowSeconds)
    return (
      result.status === "PENDING" ||
      result.status === "IN_PROGRESS" ||
      result.status === "DONE" ||
      result.status === "RESERVED" ||
      result.status === "ERROR"
    )
  })

  const onSelectTask = (taskId: string | null, status?: string) => {
    if (status !== "DONE") {
      toast(tl`選択できない履歴です`)
      return
    }

    if (!taskId) {
      toast(tl`存在しない履歴です`)
      return
    }

    const isAlreadySelected = props.selectedTaskIds.includes(taskId)

    if (isAlreadySelected) {
      props.setSelectedTaskIds(
        props.selectedTaskIds.filter((id) => {
          return id !== taskId
        }),
      )
      return
    }

    props.setSelectedTaskIds([...props.selectedTaskIds, taskId])
  }

  const componentTasks = activeTasks

  const { showDesktop, showMobile } = useLayoutVariant()

  const perPage = props.rating === 0 || props.rating === -1 ? 56 : 800
  const maxPagesByPlan = getMaxPagesByPlan(queryData.currentPass?.type)

  const maxCountForPagination =
    (props.protect === 0 || props.protect === -1) &&
    (props.rating === 0 || props.rating === -1)
      ? (queryData.userStatus?.remainingImageGenerationTasksTotalCount ?? 0)
      : componentTasks.length

  const pageCount = Math.ceil(
    Math.min(maxCountForPagination, perPage * maxPagesByPlan) / perPage,
  )
  const lastPageIndex = Math.max(0, pageCount - 1)

  // いま存在するページ数の約1/3をジャンプ幅にする（最低1ページ）
  const jumpPages = Math.max(1, Math.floor(pageCount / 3))

  // ページが少ないうちは Prev / Next と番号で足りるので、大きく移動するボタンは出さない
  const isJumpVisible = pageCount > 10
  const isPageInputVisible = pageCount > 4

  const canJumpBack = props.currentPage > 0
  const canJumpForward = props.currentPage < lastPageIndex

  const [pageInput, setPageInput] = useState(String(props.currentPage + 1))

  useEffect(() => {
    setPageInput(String(props.currentPage + 1))
  }, [props.currentPage])

  const pageInputHint = useMemo(() => {
    return tl`ページ`
  }, [t])

  const goToPageByInput = () => {
    const raw = pageInput.trim()
    if (raw.length === 0) {
      setPageInput(String(props.currentPage + 1))
      return
    }
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) {
      setPageInput(String(props.currentPage + 1))
      return
    }
    const clampedOneBased = Math.min(
      Math.max(1, Math.floor(parsed)),
      Math.max(1, pageCount),
    )
    setPageInput(String(clampedOneBased))
    props.setCurrentPage(
      Math.min(lastPageIndex, Math.max(0, clampedOneBased - 1)),
    )
  }

  const combinedTasks = [
    ...componentTasks,
    ...(props.currentPage === 0
      ? finishingTasks.filter(
          (task) =>
            task.nanoid &&
            !props.hidedTaskIds.includes(task.nanoid) &&
            !activeResults.some((result) => result.nanoid === task.nanoid) &&
            !componentTasks.some((current) => current.nanoid === task.nanoid),
        )
      : []),
    ...activeResults,
  ]

  // 左右の作品へ遷移するときに使用するnanoidのリスト
  const taskIdList = combinedTasks
    .filter((task) => task.status === "DONE" && task.nanoid)
    .map((task) => task.id)

  // 投稿済みの印（印が出なくても生成には関係ないので、エラーは出さない）
  const postedTargets = combinedTasks as readonly {
    nanoid?: string | null
    seed?: number | null
    prompt?: string | null
    status?: string | null
    completedAt?: number | null
  }[]
  const postedNanoids = postedTargets.flatMap((task) =>
    task.nanoid ? [task.nanoid] : [],
  )
  const { data: postedData } = useQuery(PostedGenerationsQuery, {
    skip: postedNanoids.length === 0,
    errorPolicy: "ignore",
    // 投稿済みの印は同じ履歴なら変わらないので、表示のたびに取り直さない
    fetchPolicy: "cache-first",
    variables: {
      nanoids: postedNanoids,
      seeds: toSearchableSeeds(postedTargets),
    },
  })
  const postedWorks = toPostedWorkMap(
    postedTargets,
    postedData?.postedGenerations ?? null,
  )

  const Grid = (
    <div
      className={cn("grid gap-2 pt-0 md:max-h-[calc(72vh-128px)]", {
        "grid-cols-0": props.thumbnailSize === 10,
        "grid-cols-1": props.thumbnailSize === 9,
        "grid-cols-2": props.thumbnailSize === 8,
        "grid-cols-3": props.thumbnailSize === 7,
        "grid-cols-4": props.thumbnailSize === 6,
        "grid-cols-5": props.thumbnailSize === 5,
        "grid-cols-6": props.thumbnailSize === 4,
        "grid-cols-7": props.thumbnailSize === 3,
        "grid-cols-8": props.thumbnailSize === 2,
        "grid-cols-9": props.thumbnailSize === 1,
        "grid-cols-10": props.thumbnailSize === 10,
      })}
    >
      {pendingCards.map((card) => (
        <PendingGenerationCard key={card.key} isSent={card.isSent} />
      ))}
      {combinedTasks.map((task) => (
        <div key={task.id} className="relative">
          <StudioTaskSceneBadge nanoid={task.nanoid} />
          <ErrorBoundary fallback={<ErrorResultCard />}>
            <Suspense fallback={<FallbackTaskCard />}>
              <GenerationTaskCard
                task={task}
                taskIds={taskIdList}
                taskContentPositionType={props.taskContentPositionType}
                isEditMode={props.isEditMode}
                isSelected={props.selectedTaskIds.includes(task.nanoid ?? "")}
                sizeType={props.thumbnailSize}
                isDialog={state === "HISTORY_LIST_FULL"}
                rating={props.rating}
                selectedTaskIds={props.selectedTaskIds}
                userToken={props.userToken}
                onClick={() => onSelectTask(task.nanoid, task.status)}
                onCancel={props.onCancel}
                onRestore={onRestore}
                onSelectTask={onSelectTask}
                onDelete={onDelete}
                postedWorkId={postedWorks.get(task.nanoid ?? "")}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      ))}
    </div>
  )

  // 生成中（送信中・順番待ち・予約を含む）の間だけ、画面を閉じても続くことと完了通知の案内を出す
  const isGeneratingNow =
    pendingCards.length > 0 ||
    activeTasks.some(
      (task) =>
        !task.imageUrl &&
        (task.status === "PENDING" ||
          task.status === "IN_PROGRESS" ||
          task.status === "RESERVED"),
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isGeneratingNow && (
        <GenerationContinueNotice className="shrink-0 px-2 pb-1 md:px-4" />
      )}
      {/* モバイル: プル・トゥ・リフレッシュ付きスクロール */}
      {showMobile && (
        <div className="md:hidden">
          <MobilePullToRefresh
            onRefresh={props.onRefresh}
            scrollContainerClassName="max-h-96 px-2"
          >
            {Grid}
          </MobilePullToRefresh>
        </div>
      )}

      {/* デスクトップ: グリッドだけをスクロールし、ページングは常に表示 */}
      {showDesktop && (
        <div className="hidden min-h-0 flex-1 flex-col md:flex">
          <ScrollArea type="always" className="min-h-0 flex-1 md:px-4">
            {/* <Suspense fallback={<AppLoadingPage />}> */}
            {Grid}
            {/* </Suspense> */}
          </ScrollArea>
        </div>
      )}

      <div className="shrink-0 space-y-2 p-2 pb-3 md:px-4 md:pt-2 md:pb-3">
        {props.protect !== 1 && (
          <>
            {isPageInputVisible && (
              <div
                className={cn(
                  "flex items-center gap-2",
                  isJumpVisible ? "justify-between" : "justify-center",
                )}
              >
                {isJumpVisible && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canJumpBack}
                    title={tl`履歴を大きく戻す（全ページの約1/3）`}
                    onClick={() => {
                      props.setCurrentPage(
                        Math.max(0, props.currentPage - jumpPages),
                      )
                    }}
                  >
                    {tl`-${jumpPages}ページ`}
                  </Button>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-xs">
                    {pageInputHint}
                  </span>
                  <Input
                    className="h-9 w-20 text-center"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={pageInput}
                    onChange={(event) => {
                      setPageInput(event.target.value)
                    }}
                    onBlur={goToPageByInput}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        ;(event.currentTarget as HTMLInputElement).blur()
                      }
                    }}
                    aria-label={tl`ページ番号`}
                    title={tl`ページ番号を入力して移動（フォーカスを外すと移動）`}
                  />
                  <span className="text-muted-foreground text-xs">
                    / {Math.max(1, pageCount)}
                  </span>
                </div>

                {isJumpVisible && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canJumpForward}
                    title={tl`履歴を大きく進める（全ページの約1/3）`}
                    onClick={() => {
                      props.setCurrentPage(
                        Math.min(lastPageIndex, props.currentPage + jumpPages),
                      )
                    }}
                  >
                    {tl`+${jumpPages}ページ`}
                  </Button>
                )}
              </div>
            )}
            <ResponsivePagination
              perPage={perPage}
              maxCount={
                (props.protect === 0 || props.protect === -1) &&
                (props.rating === 0 || props.rating === -1)
                  ? (queryData.userStatus
                      ?.remainingImageGenerationTasksTotalCount ?? 0)
                  : componentTasks.length
              }
              currentPage={props.currentPage}
              onPageChange={(page: number) => {
                props.setCurrentPage(page)
              }}
              isActiveButtonStyle={true}
              allowExtendedPagination={true}
              maxPages={maxPagesByPlan}
              disableScrollToTop={true}
            />
            <p className="mt-2 px-2 text-muted-foreground text-xs">
              {tl`2027年1月1日から、生成画像の保存期間は無料3か月・ライト6か月・スタンダード1年・プレミアム2年になります（保護した画像は消えません）。期限を過ぎた画像は30日間グレーで残り、保存期間の足りるプランに入ると戻せます（例: 生成から7か月の画像はスタンダード以上）。そのあと画像は消えますが、生成情報（プロンプト・設定）は履歴に残ります。`}
            </p>
            <PlanUpgradePrompt currentPlan={queryData.currentPass?.type} />
          </>
        )}
      </div>
    </div>
  )
}

export const GenerationTaskListItemFragment = graphql(
  `fragment GenerationTaskListItem on ImageGenerationResultNode @_unmask {
    id
    model {
      id
      type
    }
    ...GenerationResultCard
  }`,
  [GenerationResultCardFragment],
)

export const GenerationTaskListItemTaskFragment = graphql(
  `fragment GenerationTaskListItemTask on ImageGenerationTaskNode @_unmask {
    id
    isDeleted
    model {
      id
      type
    }
    ...GenerationResultCardTask
  }`,
  [GenerationResultCardTaskFragment],
)

const PostedGenerationsQuery = graphql(
  `query PostedGenerations($nanoids: [String!]!, $seeds: [String!]!) {
    postedGenerations(nanoids: $nanoids, seeds: $seeds) {
      links {
        nanoid
        workId
      }
      works {
        workId
        seed
        prompt
        createdAt
      }
    }
  }`,
)
