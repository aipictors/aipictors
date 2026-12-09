import { useQuery, useSuspenseQuery } from "@apollo/client/index"
import { graphql, type ResultOf, readFragment } from "gql.tada"
import { startTransition, useContext, useEffect, useMemo, useRef } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { useFocusTimeout } from "~/hooks/use-focus-timeout"
import { useIsWaitingForViewer } from "~/hooks/use-is-waiting-for-viewer"
import { toStableViewerValue } from "~/routes/($lang).generation._index/components/stable-viewer-value"
import {
  ControlNetCategoryContextFragment,
  CurrentPassContextFragment,
  GenerationQueryContext,
  ImageGenerationEngineStatusContextFragment,
  ImageGenerationUserContextFragment,
  ImageGenerationUserStatusContextFragment,
  ImageLoraModelContextFragment,
  ImageModelContextFragment,
  LiteDayTrialContextFragment,
  NegativePromptCategoryContextFragment,
  PromptCategoryContextFragment,
} from "~/routes/($lang).generation._index/contexts/generation-query-context"

type Props = {
  children: React.ReactNode
  generationQueryContext: ResultOf<typeof GenerationQueryContextQuery>
}

const getMsUntilNextJstMidnight = () => {
  const now = new Date()
  const jstNow = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Tokyo" }),
  )
  const nextJstMidnight = new Date(jstNow)
  nextJstMidnight.setDate(nextJstMidnight.getDate() + 1)
  nextJstMidnight.setHours(0, 0, 5, 0)
  return Math.max(0, nextJstMidnight.getTime() - jstNow.getTime())
}

/**
 * エディタに必要なデータを提供する
 * @param props
 */
export function GenerationQueryProvider(props: Props) {
  const authContext = useContext(AuthContext)

  const { data: currentPassQueryResult } = useSuspenseQuery(CurrentPassQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  // ログイン中の人はログインの確認を待ってから読む（待たないと未ログインとして 1 回読んだあとに読み直していた）
  const isWaitingForViewer = useIsWaitingForViewer()

  const { data: statusQueryResult, refetch } = useQuery(StatusQuery, {
    skip: isWaitingForViewer,
    errorPolicy: "all",
    fetchPolicy: "cache-and-network",
  })

  // 別の問い合わせのエラーで viewer が一瞬 null になっても、プランを「無料」に戻さない
  const isViewerPresent =
    !authContext.isNotLoggedIn && currentPassQueryResult?.viewer != null
  const stableViewerRef = useRef<{
    currentPass: ResultOf<typeof CurrentPassContextFragment> | null
    user: ResultOf<typeof ImageGenerationUserContextFragment> | null
    liteDayTrial: ResultOf<typeof LiteDayTrialContextFragment> | null
  }>({ currentPass: null, user: null, liteDayTrial: null })
  if (authContext.isNotLoggedIn) {
    stableViewerRef.current = {
      currentPass: null,
      user: null,
      liteDayTrial: null,
    }
  }

  const currentPass = toStableViewerValue({
    latest: readFragment(
      CurrentPassContextFragment,
      currentPassQueryResult?.viewer?.currentPass,
    ),
    isViewerPresent,
    previous: stableViewerRef.current.currentPass,
  })

  const engineStatus = readFragment(
    ImageGenerationEngineStatusContextFragment,
    statusQueryResult?.imageGenerationEngineStatus,
  )

  const user = toStableViewerValue({
    latest: readFragment(
      ImageGenerationUserContextFragment,
      currentPassQueryResult?.viewer?.user,
    ),
    isViewerPresent,
    previous: stableViewerRef.current.user,
  })

  const liteDayTrial = toStableViewerValue({
    latest: readFragment(
      LiteDayTrialContextFragment,
      currentPassQueryResult?.viewer?.liteDayTrial,
    ),
    isViewerPresent,
    previous: stableViewerRef.current.liteDayTrial,
  })

  stableViewerRef.current = { currentPass, user, liteDayTrial }

  const userStatus = readFragment(
    ImageGenerationUserStatusContextFragment,
    statusQueryResult?.viewer,
  )

  const isTimeout = useFocusTimeout()

  const inProgressImageGenerationTasksCount =
    userStatus?.inProgressImageGenerationTasksCount ?? 0

  const inProgressImageGenerationReservedTasksCount =
    userStatus?.inProgressImageGenerationReservedTasksCount ?? 0

  const requestedStatusRefetchTimeoutsRef = useRef<
    Array<ReturnType<typeof setTimeout>>
  >([])

  const scheduleStatusRefetchBurst = () => {
    // 直前のバーストをクリア（連打時の無駄なrefetchを抑える）
    for (const timeoutId of requestedStatusRefetchTimeoutsRef.current) {
      clearTimeout(timeoutId)
    }
    requestedStatusRefetchTimeoutsRef.current = []

    // すぐの refetch はバックエンド反映前で古い値が返ることがあるため、
    // 数回バーストで再取得してUIを追従させる。
    const delays = [0, 1500, 4000, 8000]
    for (const delay of delays) {
      const timeoutId = setTimeout(() => {
        if (isTimeout) return
        startTransition(() => {
          refetch()
        })
      }, delay)
      requestedStatusRefetchTimeoutsRef.current.push(timeoutId)
    }
  }

  useEffect(() => {
    // 生成開始時に明示的に更新をかけるためのイベント
    const onRequested = () => {
      scheduleStatusRefetchBurst()
    }
    if (typeof window !== "undefined") {
      window.addEventListener("generation:task-requested", onRequested)
      return () => {
        window.removeEventListener("generation:task-requested", onRequested)
      }
    }
    return
  }, [isTimeout, refetch])

  useEffect(() => {
    // 生成結果が増えたときにも、残り枚数や進行中数を再取得する
    const onResultArrived = () => {
      scheduleStatusRefetchBurst()
    }
    if (typeof window !== "undefined") {
      window.addEventListener("generation:result-arrived", onResultArrived)
      return () => {
        window.removeEventListener("generation:result-arrived", onResultArrived)
      }
    }
    return
  }, [isTimeout, refetch])

  useEffect(() => {
    // 生成中/予約中の間だけ定期的にステータスを更新する
    const time = setInterval(() => {
      if (isTimeout || document.visibilityState !== "visible") {
        return
      }
      const hasInProgress =
        inProgressImageGenerationTasksCount > 0 ||
        inProgressImageGenerationReservedTasksCount > 0
      if (!hasInProgress) {
        return
      }
      startTransition(() => {
        refetch()
      })
    }, 5000)

    return () => {
      clearInterval(time)
    }
  }, [
    isTimeout,
    inProgressImageGenerationTasksCount,
    inProgressImageGenerationReservedTasksCount,
    refetch,
  ])

  useEffect(() => {
    // 生成していない状態でも、JST日付切り替え時に1回更新して日次カウントを反映する
    const timeout = setTimeout(() => {
      if (isTimeout) {
        return
      }
      startTransition(() => {
        refetch()
      })
    }, getMsUntilNextJstMidnight())

    return () => {
      clearTimeout(timeout)
    }
  }, [isTimeout, refetch])

  useEffect(() => {
    // refetch は skip 中でも問い合わせるので、ログインの確認待ちの間は呼ばない
    if (isWaitingForViewer) return
    startTransition(() => {
      refetch()
    })
  }, [authContext.isLoggedIn, isWaitingForViewer])

  useEffect(() => {
    return () => {
      for (const timeoutId of requestedStatusRefetchTimeoutsRef.current) {
        clearTimeout(timeoutId)
      }
      requestedStatusRefetchTimeoutsRef.current = []
    }
  }, [])

  // 値を毎回作り直すと、使っている部品が親の描き直しのたびに全部描き直される
  const value = useMemo(
    () => ({
      ...props.generationQueryContext,
      engineStatus: engineStatus ?? null,
      userStatus: userStatus ?? null,
      currentPass: currentPass ?? null,
      user: user ?? null,
      liteDayTrial: liteDayTrial ?? null,
    }),
    [
      props.generationQueryContext,
      engineStatus,
      userStatus,
      currentPass,
      user,
      liteDayTrial,
    ],
  )

  return (
    <GenerationQueryContext.Provider value={value}>
      {props.children}
    </GenerationQueryContext.Provider>
  )
}

const CurrentPassQuery = graphql(
  `query CurrentPassQuery {
    viewer {
      id
      currentPass {
        ...CurrentPassContextFragment
      }
      user {
        ...ImageGenerationUserContextFragment
      }
      liteDayTrial {
        ...LiteDayTrialContextFragment
      }
    }
  }`,
  [
    CurrentPassContextFragment,
    ImageGenerationUserContextFragment,
    LiteDayTrialContextFragment,
  ],
)

const StatusQuery = graphql(
  `query StatusQuery {
    imageGenerationEngineStatus {
      ...ImageGenerationEngineStatusContextFragment
    }
    viewer {
      id
      ...ImageGenerationUserStatusContextFragment
    }
  }`,
  [
    ImageGenerationEngineStatusContextFragment,
    ImageGenerationUserStatusContextFragment,
  ],
)

/**
 * Loaderで実行する
 */
export const GenerationQueryContextQuery = graphql(
  `query GenerationQueryContextQuery {
    controlNetCategories {
      ...ControlNetCategoryContextFragment
    }
    imageLoraModels {
      ...ImageLoraModelContextFragment
    }
    imageModels {
      ...ImageModelContextFragment
    }
    negativePromptCategories {
      ...NegativePromptCategoryContextFragment
    }
    promptCategories {
      ...PromptCategoryContextFragment
    }
  }`,
  [
    ControlNetCategoryContextFragment,
    ImageLoraModelContextFragment,
    ImageModelContextFragment,
    PromptCategoryContextFragment,
    NegativePromptCategoryContextFragment,
  ],
)
