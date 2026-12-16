/** /api/generation/progress の答えを作る（GPU サーバーごとの /internal/progress の結果から） */

export type SdProgress = {
  active?: boolean
  queued?: boolean
  completed?: boolean
  progress?: number | null
  eta?: number | null
  live_preview?: string | null
  id_live_preview?: number | null
  textinfo?: string | null
}

/** 「In queue: 3」などから待ち件数を取り出す */
const toQueuePosition = (textinfo: string | null | undefined) => {
  const match = textinfo?.match(/(\d+)/)
  return match ? Number(match[1]) : null
}

export type ProgressData = {
  state: "active" | "queued" | "completed" | "waiting"
  progress: number
  eta: number | null
  preview: string | null
  previewId: number
  queuePosition: number | null
}

/** サーバーの答え（台数分）をまとめる。どのサーバーにも無ければ null */
export const toProgressData = (
  results: Array<SdProgress | null>,
): { data: ProgressData; index: number } | null => {
  const activeIndex = results.findIndex((result) => result?.active)
  const active = results[activeIndex]
  if (active) {
    return {
      index: activeIndex,
      data: {
        state: "active",
        progress: Math.max(0, Math.min(1, active.progress ?? 0)),
        eta: active.eta ?? null,
        preview: active.live_preview ?? null,
        previewId: active.id_live_preview ?? -1,
        queuePosition: null,
      },
    }
  }
  const queuedIndex = results.findIndex((result) => result?.queued)
  const queued = results[queuedIndex]
  if (queued) {
    return {
      index: queuedIndex,
      data: {
        state: "queued",
        progress: 0,
        eta: null,
        preview: null,
        previewId: -1,
        queuePosition: toQueuePosition(queued.textinfo),
      },
    }
  }
  const completedIndex = results.findIndex((result) => result?.completed)
  if (completedIndex >= 0) {
    return {
      index: completedIndex,
      data: {
        // GPU での生成が終わり保存中
        state: "completed",
        progress: 1,
        eta: null,
        preview: null,
        previewId: -1,
        queuePosition: null,
      },
    }
  }
  return null
}

/** まだ GPU に渡っていない（順番待ち） */
export const WAITING: ProgressData = {
  state: "waiting",
  progress: 0,
  eta: null,
  preview: null,
  previewId: -1,
  queuePosition: null,
}
