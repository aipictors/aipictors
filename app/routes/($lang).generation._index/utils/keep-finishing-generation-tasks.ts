type TaskLike = {
  nanoid?: string | null
  status?: string | null
}

export type FinishingTask<T> = { task: T; since: number }

/**
 * 生成が終わったタスクを、できあがりの一覧に届くまで出し続ける長さ
 */
export const KEEP_FINISHING_TASK_MS = 60_000

const isRunning = (task: TaskLike) =>
  task.status === "PENDING" || task.status === "IN_PROGRESS"

/**
 * 生成中の一覧から抜けたのに、できあがりの一覧にまだ無いタスクを残す。
 * 生成中の一覧とできあがりの一覧は別々に取り直すので、終わった直後に片方だけ新しくなると、
 * できた画像のカードが一覧から一度消え、次の生成のカードがその場所に入って「上書きされた」ように見えていた
 * @param previousTasks 前回の生成中の一覧
 * @param kept 前回まで残していたタスク
 * @param tasks 今の生成中の一覧
 * @param resultNanoids 今のできあがりの一覧にある nanoid
 * @param completedNanoids GPU での生成が終わったと分かっている nanoid（取り消し・削除したものは残さない）
 */
export function keepFinishingGenerationTasks<T extends TaskLike>(
  previousTasks: readonly T[],
  kept: readonly FinishingTask<T>[],
  tasks: readonly T[],
  resultNanoids: ReadonlySet<string>,
  completedNanoids: ReadonlySet<string>,
  nowMs: number,
): FinishingTask<T>[] {
  const current = new Set(
    tasks.flatMap((task) => (task.nanoid ? [task.nanoid] : [])),
  )
  const isMissing = (task: T) =>
    task.nanoid !== null &&
    task.nanoid !== undefined &&
    !current.has(task.nanoid) &&
    !resultNanoids.has(task.nanoid)

  const next = kept.filter(
    (item) => isMissing(item.task) && nowMs - item.since < KEEP_FINISHING_TASK_MS,
  )
  const keptNanoids = new Set(next.map((item) => item.task.nanoid))
  for (const task of previousTasks) {
    if (
      !isRunning(task) ||
      !isMissing(task) ||
      !completedNanoids.has(task.nanoid ?? "") ||
      keptNanoids.has(task.nanoid)
    )
      continue
    next.push({ task, since: nowMs })
  }
  return next
}
