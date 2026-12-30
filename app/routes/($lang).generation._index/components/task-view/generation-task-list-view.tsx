import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  ArrowUpNarrowWideIcon,
  ImagesIcon,
  LockKeyholeIcon,
} from "lucide-react"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { GenerationViewCard } from "~/routes/($lang).generation._index/components/generation-view-card"
import { GenerationPlanUpgradeDialog } from "~/routes/($lang).generation._index/components/submission-view/generation-plan-upgrade-dialog"
import {
  GenerationTaskList,
  GenerationTaskListItemFragment,
  GenerationTaskListItemTaskFragment,
} from "~/routes/($lang).generation._index/components/task-view/generation-task-list"
import { GenerationTaskListActions } from "~/routes/($lang).generation._index/components/task-view/generation-task-list-actions"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"
import { useProtectedGenerationResults } from "~/routes/($lang).generation._index/hooks/use-protected-generation-results"
import type { TaskContentPositionType } from "~/routes/($lang).generation._index/types/task-content-position-type"
import type { TaskListThumbnailType } from "~/routes/($lang).generation._index/types/task-list-thumbnail-type"
import {
  readHistoryOldestFirst,
  writeHistoryOldestFirst,
} from "~/routes/($lang).generation._index/utils/generation-history-order"
import { toRetentionLockedTaskIds } from "~/routes/($lang).generation._index/utils/generation-retention"

type Props = {
  rating: number
  protect: number
  isEditMode: boolean
  currentUserToken: string
  setRating: (rating: number) => void
  setProtect: (protect: number) => void
  toggleEditMode: (value: boolean) => void
}

/**
 * タスク関連
 */
export function GenerationTaskListView(props: Props) {
  const context = useGenerationContext()
  const authContext = useContext(AuthContext)

  const state = GenerationConfigContext.useSelector((snap) => {
    return snap.value
  })

  const showTaskPositionType: TaskContentPositionType = "right"

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])

  const [hidedTaskIds, setHidedTaskIds] = useState<string[]>([])

  // 古い順（いちばん古い履歴から、新しい順と同じページ数までさかのぼれる。サーバーは同じ索引を逆から読むだけ）。
  // 画像を開いて戻ると一覧が作り直され、ページ番号は残るのに並びだけ新しい順に戻っていたので、sessionStorage に覚える
  const [isOldestFirst, setIsOldestFirst] = useState(false)

  useEffect(() => {
    if (readHistoryOldestFirst()) {
      setIsOldestFirst(true)
    }
  }, [])

  const page = context.config.page ?? 0

  const setPage = (page: number) => {
    context.changePage(page)
  }

  const { data: tasks, refetch: taskRefetch } = useQuery(
    viewerImageGenerationTasksQuery,
    {
      // 生成中・待ちの分はいちばん新しいので、古い順では取らない
      skip: authContext.isLoading || authContext.isNotLoggedIn || isOldestFirst,
      variables: {
        limit:
          props.protect !== 1 && (props.rating === 0 || props.rating === -1)
            ? 56
            : config.query.maxLimit,
        offset: page * 56,
        where: {
          ...(props.rating !== -1 && {
            rating: props.rating,
          }),
          ...(props.protect !== -1 && {
            isProtected: props.protect === 1,
          }),
        },
      },
      fetchPolicy: "cache-and-network",
    },
  )

  const { data: results, refetch: resultRefetch } = useQuery(
    viewerImageGenerationResultsQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
      variables: {
        limit:
          props.protect !== 1 && (props.rating === 0 || props.rating === -1)
            ? 56
            : config.query.maxLimit,
        offset: isOldestFirst
          ? page * 56
          : Math.max(
              0,
              page * 56 - (tasks?.viewer?.imageGenerationTasks?.length ?? 0),
            ),
        where: {
          ...(props.rating !== -1 && {
            rating: props.rating,
          }),
          ...(props.protect !== -1 && {
            isProtected: props.protect === 1,
          }),
          ...(isOldestFirst && { isOldestFirst: true }),
        },
      },
      fetchPolicy: "cache-and-network",
    },
  )

  const queryData = useGenerationQuery()
  const { t } = useLingui()

  // 保護している履歴（数と、選んだものが保護済みか）。プレミアムの 200 枚まで取る
  const {
    results: protectedResults,
    refetch: protectedRefetch,
    maxProtectedCount,
  } = useProtectedGenerationResults()
  const protectedTaskIds = protectedResults.map((result) => result.nanoid)

  const autoRefreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  )
  const autoRefreshInitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  )
  const autoRefreshRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  )
  const autoRefreshBaselineTasksCountRef = useRef<number>(0)
  const previousResultCountRef = useRef<number | null>(null)
  const isAutoRefreshingRef = useRef(false)
  const autoRefreshRequestedAtRef = useRef<number>(0)

  // 生成中の数が変わったときだけ取り直す（開いた直後は useQuery が取るので、数が届いただけでは取り直さない）
  const inProgressCount =
    queryData.userStatus?.inProgressImageGenerationTasksCount ||
    queryData.userStatus?.inProgressImageGenerationReservedTasksCount
  const previousInProgressCountRef = useRef(inProgressCount)
  useEffect(() => {
    const previousCount = previousInProgressCountRef.current
    previousInProgressCountRef.current = inProgressCount
    if (
      previousCount === undefined ||
      previousCount === inProgressCount ||
      authContext.isLoading ||
      authContext.isNotLoggedIn
    ) {
      return
    }
    taskRefetch()
    resultRefetch()
  }, [authContext.isLoading, authContext.isNotLoggedIn, inProgressCount])

  const stopAutoRefresh = useCallback(() => {
    isAutoRefreshingRef.current = false
    if (autoRefreshInitTimerRef.current) {
      clearTimeout(autoRefreshInitTimerRef.current)
      autoRefreshInitTimerRef.current = null
    }
    if (autoRefreshRetryTimerRef.current) {
      clearTimeout(autoRefreshRetryTimerRef.current)
      autoRefreshRetryTimerRef.current = null
    }
    if (autoRefreshTimerRef.current) {
      clearInterval(autoRefreshTimerRef.current)
      autoRefreshTimerRef.current = null
    }
  }, [])

  /**
   * レーティングを変更する
   * @param rating レーティング
   */
  const onChangeRating = (rating: number) => {
    props.setRating(rating)

    // ページングもリセットする
    setPage(0)
  }

  /**
   * 保護を変更する
   * @param rating レーティング
   */
  const onChangeProtect = (protect: number) => {
    props.setProtect(protect)

    // ページングもリセットする
    setPage(0)
  }

  const onChangeOldestFirst = (value: boolean) => {
    setIsOldestFirst(value)
    writeHistoryOldestFirst(value)
    setSelectedTaskIds([])
    setPage(0)
  }

  const listTasks = isOldestFirst
    ? []
    : (tasks?.viewer?.imageGenerationTasks ?? [])

  /**
   * 編集モードを切り替える
   */
  const onToggleEditMode = () => {
    if (props.isEditMode) {
      setSelectedTaskIds([])
    }
    props.toggleEditMode(!props.isEditMode)
  }

  /**
   * サムネイルサイズ
   */
  const thumbnailSize = () => {
    if (state === "HISTORY_LIST_FULL") {
      return context.config.thumbnailSizeInHistoryListFull
    }
    return context.config.thumbnailSizeInPromptView
  }

  /**
   * サムネイルサイズを変更する
   * @param value
   * @returns
   */
  const updateThumbnailSize = (value: number) => {
    if (state === "HISTORY_LIST_FULL") {
      return context.updateThumbnailSizeInHistoryListFull(value)
    }
    return context.updateThumbnailSizeInPromptView(value)
  }

  /**
   * 全てのタスクを選択する
   */
  const onSelectAllTasks = () => {
    setSelectedTaskIds(
      (results?.viewer?.imageGenerationResults
        .filter((result) => result.nanoid !== null)
        .map((result) => result.nanoid)
        .filter((id) => id !== null) as string[]) ?? [],
    )
    if (!props.isEditMode) {
      onToggleEditMode()
    }
  }

  /**
   * 全てのタスクをキャンセルする
   */
  const onCancelAllTasks = () => {
    setSelectedTaskIds([])
  }

  const changeThumbnailType = (value: TaskListThumbnailType) => {
    context.changeTaskListThumbnailType(value)
  }

  /**
   * 履歴一覧を更新する
   */
  const onRefresh = async () => {
    await Promise.all([taskRefetch(), resultRefetch(), protectedRefetch()])
  }

  const refreshAndMaybeStop = useCallback(async () => {
    // 生成中の一覧と結果の一覧は同時に取る（順番に取ると待ち時間が倍になる）
    const [taskResult, resultResult] = await Promise.all([
      taskRefetch(),
      resultRefetch(),
    ])

    const latestTasksCount =
      taskResult.data?.viewer?.imageGenerationTasks?.length ?? 0
    const latestResultsCount =
      resultResult.data?.viewer?.imageGenerationResults?.length ?? 0
    const inProgressCount =
      queryData.userStatus?.inProgressImageGenerationTasksCount ?? 0
    const reservedCount =
      queryData.userStatus?.inProgressImageGenerationReservedTasksCount ?? 0

    const previousResultCount = previousResultCountRef.current
    if (
      previousResultCount !== null &&
      latestResultsCount > previousResultCount &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new CustomEvent("generation:result-arrived"))
    }
    previousResultCountRef.current = latestResultsCount

    if (
      latestTasksCount === 0 &&
      inProgressCount === 0 &&
      reservedCount === 0
    ) {
      // 生成要求直後はバックエンド反映が遅れることがあるため、
      // 一定時間は tasks が 0 でも停止しない。
      const elapsed = Date.now() - autoRefreshRequestedAtRef.current
      const graceMs = 15_000
      if (elapsed > graceMs) {
        stopAutoRefresh()
      }
    }
    return latestTasksCount
  }, [queryData.userStatus, resultRefetch, stopAutoRefresh, taskRefetch])

  const startAutoRefresh = useCallback(() => {
    stopAutoRefresh()
    isAutoRefreshingRef.current = true
    autoRefreshRequestedAtRef.current = Date.now()
    autoRefreshBaselineTasksCountRef.current =
      tasks?.viewer?.imageGenerationTasks?.length ?? 0

    // 1秒後くらいに更新（生成タスクが反映されるまで少し待つ）
    autoRefreshInitTimerRef.current = setTimeout(async () => {
      if (!isAutoRefreshingRef.current) return
      const firstCount = await refreshAndMaybeStop()
      if (!isAutoRefreshingRef.current) return

      // その1秒後増えてなかったらもう一回
      let secondCount = firstCount
      if (firstCount <= autoRefreshBaselineTasksCountRef.current) {
        secondCount = await refreshAndMaybeStop()
      }
      if (!isAutoRefreshingRef.current) return

      // さらに増えてなかったら2秒後に再度取得
      if (secondCount <= autoRefreshBaselineTasksCountRef.current) {
        autoRefreshRetryTimerRef.current = setTimeout(async () => {
          if (!isAutoRefreshingRef.current) return
          await refreshAndMaybeStop()
        }, 2000)
      }

      // 以降は一定間隔で最新一覧を追い続ける（生成中/予約中がなくなったら停止）。
      // 生成の完了は途中経過の確認（generation:task-completed）ですぐ分かるので、ここは保険の間隔
      // （履歴 2 種を毎回取り直すので短くしない。見ていないタブでは取らない）
      autoRefreshTimerRef.current = setInterval(() => {
        if (!isAutoRefreshingRef.current) return
        if (document.visibilityState !== "visible") return
        refreshAndMaybeStop()
      }, 8000)
    }, 300)
  }, [
    refreshAndMaybeStop,
    stopAutoRefresh,
    tasks?.viewer?.imageGenerationTasks,
  ])

  useEffect(() => {
    const onRequested = () => {
      startAutoRefresh()
    }
    if (typeof window === "undefined") return
    window.addEventListener("generation:task-requested", onRequested)
    return () => {
      window.removeEventListener("generation:task-requested", onRequested)
    }
  }, [startAutoRefresh])

  useEffect(() => {
    // GPU での生成が終わったら、保存が終わるころに一覧を取り直す
    if (typeof window === "undefined") return
    const timers: ReturnType<typeof setTimeout>[] = []
    const onCompleted = () => {
      for (const delay of [800, 2500, 5000]) {
        timers.push(
          setTimeout(() => {
            refreshAndMaybeStop()
          }, delay),
        )
      }
    }
    window.addEventListener("generation:task-completed", onCompleted)
    return () => {
      window.removeEventListener("generation:task-completed", onCompleted)
      for (const timer of timers) clearTimeout(timer)
    }
  }, [refreshAndMaybeStop])

  useEffect(() => {
    previousResultCountRef.current =
      results?.viewer?.imageGenerationResults?.length ?? 0
  }, [results?.viewer?.imageGenerationResults?.length])

  useEffect(() => {
    return () => {
      stopAutoRefresh()
    }
  }, [stopAutoRefresh])

  // 未ログインのときは操作ボタンだけの空の一覧ではなく、ここに何が出るかとログインの案内を出す
  if (authContext.isNotLoggedIn) {
    return (
      <GenerationViewCard>
        <span id="generation-history" className="block scroll-mt-24" />
        <div
          className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center"
          data-testid="generation-history-logged-out"
        >
          <span className="flex size-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
            <ImagesIcon className="size-8" strokeWidth={1.6} />
          </span>
          <p className="font-bold text-base">{t`生成した画像がここに並びます`}</p>
          <p className="max-w-xs text-muted-foreground text-sm">
            {t`ログインすると毎日10枚まで無料で生成できます。作った画像はあとから見返したり、そのまま投稿したりできます`}
          </p>
          <LoginDialogButton className="mt-1 h-10 rounded-full px-6" />
        </div>
      </GenerationViewCard>
    )
  }

  return (
    <GenerationViewCard>
      {/* 共通の左メニューの「履歴」の行き先 */}
      <span id="generation-history" className="block scroll-mt-24" />
      <GenerationTaskListActions
        showHistoryExpandButton={true}
        rating={props.rating}
        protect={props.protect}
        thumbnailSize={thumbnailSize()}
        thumbnailType={
          context.config.taskListThumbnailType as TaskListThumbnailType
        }
        selectedTaskIds={selectedTaskIds}
        hidedTaskIds={hidedTaskIds}
        isEditMode={props.isEditMode}
        onChangeThumbnailType={changeThumbnailType}
        onChangeRating={onChangeRating}
        onChangeProtect={onChangeProtect}
        isOldestFirst={isOldestFirst}
        onChangeOldestFirst={onChangeOldestFirst}
        setThumbnailSize={updateThumbnailSize}
        setSelectedTaskIds={setSelectedTaskIds}
        setHidedTaskIds={setHidedTaskIds}
        onToggleEditMode={onToggleEditMode}
        retentionLockedTaskIds={toRetentionLockedTaskIds(
          results?.viewer?.imageGenerationResults ?? [],
          queryData.currentPass?.type,
          Math.floor(Date.now() / 1000),
        )}
        generationInfoItems={[
          ...(results?.viewer?.imageGenerationResults ?? []),
          ...listTasks,
        ]}
        protectedTaskIds={protectedTaskIds}
        maxProtectedCount={maxProtectedCount}
        onProtectedChange={() => {
          void onRefresh()
        }}
        onChangeViewCount={() => {}}
        onSelectAll={onSelectAllTasks}
        onCancelAll={onCancelAllTasks}
        onRefresh={onRefresh}
      />
      {props.protect === 1 && (
        <div className="mx-2 mb-2 flex items-center gap-2 rounded-md border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs md:mx-4">
          <LockKeyholeIcon className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <p className="min-w-0 flex-1">
            {t`保護した画像だけを表示しています（${protectedTaskIds.length}/${maxProtectedCount}枚）。保護した画像は保存期間を過ぎても消えません`}
          </p>
          <button
            type="button"
            onClick={() => onChangeProtect(-1)}
            className="shrink-0 font-bold text-sky-700 underline-offset-2 hover:underline dark:text-sky-300"
          >
            {t`すべて表示`}
          </button>
        </div>
      )}
      {isOldestFirst && (
        <div className="mx-2 mb-2 flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs md:mx-4">
          <ArrowUpNarrowWideIcon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="min-w-0 flex-1">
            {t`古い順に表示しています。いちばん古い履歴から、新しい順と同じページ数までさかのぼれます`}
          </p>
          <button
            type="button"
            onClick={() => onChangeOldestFirst(false)}
            className="shrink-0 font-bold text-amber-700 underline-offset-2 hover:underline dark:text-amber-300"
          >
            {t`新しい順に戻す`}
          </button>
        </div>
      )}
      {(isOldestFirst || tasks !== undefined) && results !== undefined && (
        <GenerationTaskList
          currentPage={page}
          hidedTaskIds={hidedTaskIds}
          rating={props.rating}
          protect={props.protect}
          isEditMode={props.isEditMode}
          selectedTaskIds={selectedTaskIds}
          results={results.viewer?.imageGenerationResults ?? []}
          tasks={listTasks}
          userToken={props.currentUserToken}
          taskContentPositionType={showTaskPositionType}
          onCancel={undefined}
          setCurrentPage={setPage}
          setHidedTaskIds={setHidedTaskIds}
          setSelectedTaskIds={setSelectedTaskIds}
          thumbnailSize={thumbnailSize()}
          onRefresh={onRefresh}
        />
      )}
      {/* </Suspense> */}
      {/* 保存期限の印から開くプランの案内。履歴を全画面にすると生成ボタン（もう 1 つの置き場所）がなくなるので、ここにも置く */}
      <GenerationPlanUpgradeDialog
        passType={queryData.currentPass?.type ?? null}
      />
    </GenerationViewCard>
  )
}

export const viewerImageGenerationResultsQuery = graphql(
  `query ViewerImageGenerationResults($offset: Int!, $limit: Int!, $where: ImageGenerationResultsWhereInput) {
    viewer {
      id
      imageGenerationResults(offset: $offset, limit: $limit, where: $where) {
        ...GenerationTaskListItem
      }
    }
  }`,
  [GenerationTaskListItemFragment],
)

export const viewerImageGenerationTasksQuery = graphql(
  `query ViewerImageGenerationTasks($offset: Int!, $limit: Int!, $where: ImageGenerationTasksWhereInput) {
    viewer {
      id
      imageGenerationTasks(offset: $offset, limit: $limit, where: $where) {
        ...GenerationTaskListItemTask
      }
    }
  }`,
  [GenerationTaskListItemTaskFragment],
)
