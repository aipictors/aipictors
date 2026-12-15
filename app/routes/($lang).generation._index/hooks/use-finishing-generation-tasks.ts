import { useEffect, useRef, useState } from "react"
import {
  type FinishingTask,
  KEEP_FINISHING_TASK_MS,
  keepFinishingGenerationTasks,
} from "~/routes/($lang).generation._index/utils/keep-finishing-generation-tasks"

/**
 * 残している間に、できあがりの一覧を取り直す間隔
 */
const REFRESH_INTERVAL_MS = 3000

/**
 * 生成が終わったのに、できあがりの一覧にまだ届いていないタスク（そのカードを出し続ける）
 * @param tasks 生成中の一覧
 * @param resultNanoids できあがりの一覧の nanoid
 * @param onRefresh 一覧を取り直す
 */
export function useFinishingGenerationTasks<
  T extends { nanoid?: string | null; status?: string | null },
>(
  tasks: readonly T[] | undefined,
  resultNanoids: readonly string[],
  onRefresh?: () => Promise<void> | void,
): T[] {
  const [kept, setKept] = useState<FinishingTask<T>[]>([])
  const previousTasksRef = useRef<readonly T[]>([])
  const completedRef = useRef(new Set<string>())

  useEffect(() => {
    if (typeof window === "undefined") return
    const onCompleted = (event: Event) => {
      const nanoid = (event as CustomEvent<{ nanoid?: string }>).detail?.nanoid
      if (nanoid) completedRef.current.add(nanoid)
    }
    window.addEventListener("generation:task-completed", onCompleted)
    return () => {
      window.removeEventListener("generation:task-completed", onCompleted)
    }
  }, [])

  const resultKey = resultNanoids.join(",")

  useEffect(() => {
    if (tasks === undefined) return
    setKept((prev) => {
      const next = keepFinishingGenerationTasks(
        previousTasksRef.current,
        prev,
        tasks,
        new Set(resultNanoids),
        completedRef.current,
        Date.now(),
      )
      return next.length === 0 && prev.length === 0 ? prev : next
    })
    previousTasksRef.current = tasks
  }, [tasks, resultKey])

  const onRefreshRef = useRef(onRefresh)
  onRefreshRef.current = onRefresh
  const hasKept = kept.length > 0

  useEffect(() => {
    if (!hasKept) return
    const timer = setInterval(() => {
      void onRefreshRef.current?.()
      // 取り直しても一覧が変わらないと上の計算が走らないので、ここでも期限を見る
      setKept((prev) =>
        prev.filter((item) => Date.now() - item.since < KEEP_FINISHING_TASK_MS),
      )
    }, REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [hasKept])

  return kept.map((item) => item.task)
}
