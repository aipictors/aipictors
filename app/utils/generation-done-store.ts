/**
 * 生成が終わったことを、生成ページ以外にいる間も知らせるための状態（localStorage に残す）
 *
 * - pendingAt: 生成を頼んだ時刻。これがあるときだけ、生成ページ以外で状態を確認する
 * - watching: 確認したときに生成中だったタスク（完了したら unseen に移す）
 * - unseen: 生成ページ以外にいる間に終わった、まだ見ていないタスク
 * - origin: 頼んだページ（テキスト版 / スタジオ）。赤丸を押したときの行き先
 */
export type GenerationDoneOrigin = "text" | "studio"

export type GenerationDoneState = {
  pendingAt: number | null
  origin: GenerationDoneOrigin
  watching: string[]
  unseen: string[]
  /** 赤丸から移ったとき、履歴を開く依頼の期限（ms） */
  openUntil: number | null
}

export type GenerationDoneTask = {
  nanoid: string | null
  status: string
  imageUrl?: string | null
}

export const GENERATION_DONE_STORAGE_KEY = "aip-generation-done"

/** 頼んでからタスクが一覧に出るまで待つ時間（この間は「生成中なし」でも見るのをやめない） */
export const GENERATION_DONE_GRACE_MS = 30_000
/** 頼んでからこの時間を過ぎたら見るのをやめる */
export const GENERATION_DONE_WATCH_MS = 60 * 60_000
/** 赤丸から移ったあと、履歴を開く依頼が有効な時間 */
export const GENERATION_DONE_OPEN_MS = 20_000
/** 確認の間隔（生成中だけ） */
export const GENERATION_DONE_POLL_MS = 12_000

export const emptyGenerationDoneState = (): GenerationDoneState => ({
  pendingAt: null,
  origin: "text",
  watching: [],
  unseen: [],
  openUntil: null,
})

const ACTIVE_STATUSES = ["PENDING", "IN_PROGRESS", "RESERVED"]

const isActiveTask = (task: GenerationDoneTask) =>
  !task.imageUrl && ACTIVE_STATUSES.includes(task.status)

export const isGenerationPath = (remainder: string) =>
  /^\/generation(?:\/|$)/.test(remainder)

/** 頼んだページがスタジオか */
export const toGenerationDoneOrigin = (remainder: string) =>
  /^\/generation\/studio(?:\/|$)/.test(remainder) ? "studio" : "text"

export const toGenerationDonePath = (origin: GenerationDoneOrigin) =>
  origin === "studio" ? "/generation/studio" : "/generation"

export const parseGenerationDoneState = (
  raw: string | null,
): GenerationDoneState => {
  if (!raw) return emptyGenerationDoneState()
  try {
    const value = JSON.parse(raw) as Partial<GenerationDoneState>
    const ids = (list: unknown) =>
      Array.isArray(list)
        ? list.filter((id): id is string => typeof id === "string").slice(0, 50)
        : []
    return {
      pendingAt: typeof value.pendingAt === "number" ? value.pendingAt : null,
      origin: value.origin === "studio" ? "studio" : "text",
      watching: ids(value.watching),
      unseen: ids(value.unseen),
      openUntil: typeof value.openUntil === "number" ? value.openUntil : null,
    }
  } catch {
    return emptyGenerationDoneState()
  }
}

/** 生成を頼んだ */
export const withGenerationRequested = (
  state: GenerationDoneState,
  remainder: string,
  now: number,
): GenerationDoneState => ({
  ...state,
  pendingAt: now,
  origin: toGenerationDoneOrigin(remainder),
})

/** 生成ページに入った（そこで終わったものは既存の表示で見えるので、赤丸と見張りは消す） */
export const withGenerationPageEntered = (
  state: GenerationDoneState,
): GenerationDoneState =>
  state.unseen.length === 0 && state.watching.length === 0
    ? state
    : { ...state, unseen: [], watching: [] }

/** 確認した結果（自分の最近のタスク）を反映する */
export const applyGenerationTasks = (
  state: GenerationDoneState,
  tasks: GenerationDoneTask[],
  now: number,
): GenerationDoneState => {
  const watching = new Set(state.watching)
  const unseen = new Set(state.unseen)
  for (const task of tasks) {
    if (!task.nanoid) continue
    if (isActiveTask(task)) {
      watching.add(task.nanoid)
    } else if (watching.has(task.nanoid)) {
      watching.delete(task.nanoid)
      if (task.imageUrl) unseen.add(task.nanoid)
    }
  }
  // 一覧から消えたもの（古くなった）は見るのをやめる
  const listed = new Set(tasks.flatMap((task) => (task.nanoid ? [task.nanoid] : [])))
  for (const id of watching) {
    if (!listed.has(id)) watching.delete(id)
  }
  const hasActive = tasks.some(isActiveTask)
  const pendingAt = state.pendingAt
  const isExpired =
    pendingAt !== null && now - pendingAt > GENERATION_DONE_WATCH_MS
  const isIdle =
    !hasActive &&
    watching.size === 0 &&
    pendingAt !== null &&
    now - pendingAt > GENERATION_DONE_GRACE_MS
  return {
    ...state,
    pendingAt: isExpired || isIdle ? null : pendingAt,
    watching: [...watching],
    unseen: [...unseen],
  }
}

/** 赤丸を押した（赤丸を消し、移った先で履歴を開く依頼を出す） */
export const withGenerationDoneOpened = (
  state: GenerationDoneState,
  now: number,
): GenerationDoneState => ({
  ...state,
  unseen: [],
  openUntil: now + GENERATION_DONE_OPEN_MS,
})

/** 移った先で履歴を開くべきか */
export const shouldOpenGenerationHistory = (
  state: GenerationDoneState,
  origin: GenerationDoneOrigin,
  now: number,
) =>
  state.openUntil !== null && state.openUntil > now && state.origin === origin

/** 見張りが要るか（生成を頼んだ後だけ。無ければ API を叩かない） */
export const shouldPollGenerationDone = (
  state: GenerationDoneState,
  now: number,
) =>
  state.pendingAt !== null && now - state.pendingAt <= GENERATION_DONE_WATCH_MS
