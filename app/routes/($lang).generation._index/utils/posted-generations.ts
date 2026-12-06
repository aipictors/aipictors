/**
 * 生成履歴のどれが投稿済みかを決める
 * - links: 投稿画面から投稿したときの記録
 * - works: 記録がない過去の投稿は、Seed とプロンプトが同じ作品を探す
 *   （Seed を固定して生成することがあるので、Seed だけでは同じと見なさない）
 *   「設定を再利用」で作った生成も Seed とプロンプトが同じになるので、生成中のものと、
 *   作品の投稿より後にできた生成は同じと見なさない
 */

type Task = {
  nanoid?: string | null
  seed?: number | null
  prompt?: string | null
  status?: string | null
  /** 生成が終わった日時（unix 秒） */
  completedAt?: number | null
}

type Posted = {
  links: readonly { nanoid: string | null; workId: string | null }[] | null
  works:
    | readonly {
        workId: string | null
        seed: string | null
        prompt: string | null
        /** 作品の投稿日時（unix 秒） */
        createdAt?: number | null
      }[]
    | null
}

/** 空白と区切りの違いは同じと見なす */
const normalizePrompt = (prompt: string) =>
  prompt
    .toLowerCase()
    .replace(/[\s,]+/g, " ")
    .trim()

/** 調べる Seed（-1 はランダム指定のまま、0 は未設定なので探さない） */
export function toSearchableSeeds(tasks: readonly Task[]) {
  return [
    ...new Set(
      tasks.flatMap((task) =>
        typeof task.seed === "number" && task.seed > 0
          ? [String(task.seed)]
          : [],
      ),
    ),
  ]
}

/** nanoid → 作品の ID */
export function toPostedWorkMap(tasks: readonly Task[], posted: Posted | null) {
  const result = new Map<string, string>()
  if (posted === null) return result

  // 同じ Seed・プロンプトの作品は複数あることがある
  const worksBySeedAndPrompt = new Map<
    string,
    { workId: string; createdAt: number | null }[]
  >()
  for (const work of posted.works ?? []) {
    if (work.workId === null || work.seed === null || work.prompt === null) {
      continue
    }
    const key = `${work.seed}|${normalizePrompt(work.prompt)}`
    const list = worksBySeedAndPrompt.get(key) ?? []
    list.push({
      workId: work.workId,
      createdAt: typeof work.createdAt === "number" ? work.createdAt : null,
    })
    worksBySeedAndPrompt.set(key, list)
  }
  for (const task of tasks) {
    if (!task.nanoid || typeof task.seed !== "number" || task.seed <= 0) {
      continue
    }
    if (!task.prompt || normalizePrompt(task.prompt) === "") continue
    // 生成中（順番待ちを含む）はまだ投稿できない
    if (task.status && task.status !== "DONE") continue
    const completedAt =
      typeof task.completedAt === "number" && task.completedAt > 0
        ? task.completedAt
        : null
    const work = worksBySeedAndPrompt
      .get(`${task.seed}|${normalizePrompt(task.prompt)}`)
      ?.find(
        (work) =>
          completedAt === null ||
          work.createdAt === null ||
          completedAt <= work.createdAt,
      )
    if (work !== undefined) result.set(task.nanoid, work.workId)
  }
  // 投稿画面の記録を優先する
  for (const link of posted.links ?? []) {
    if (link.nanoid !== null && link.workId !== null) {
      result.set(link.nanoid, link.workId)
    }
  }
  return result
}
