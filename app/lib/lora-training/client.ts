import { getUserModelsAuthHeaders } from "~/lib/user-models/client"

/** サイトで学習する LoRA の種類 */
export type LoraTrainingKind = "CHARACTER" | "OUTFIT" | "STYLE"

export type LoraTrainingStatus =
  | "CHECKING"
  | "QUEUED"
  | "TRAINING"
  | "DONE"
  | "FAILED"
  | "REJECTED"
  | "CANCELED"

export type LoraTrainingJob = {
  id: string
  status: LoraTrainingStatus
  kind: LoraTrainingKind
  modelName: string
  triggerWord: string
  description: string
  imageCount: number
  thumbnailUrl: string | null
  rating: string
  coinCost: number
  refunded: boolean
  phase: "PREPARING" | "TRAINING" | "UPLOADING" | null
  modelId: string | null
  /** 非公開（本人だけが使える）で申し込んだ */
  isPrivate?: boolean
  error: string | null
  rejectReason: string | null
  trainSeconds: number | null
  createdAt: number
  startedAt: number | null
  finishedAt: number | null
  /** 待ちの順番（1 始まり。待ちでなければ null） */
  queuePosition: number | null
  /** 学習が始まる見込みの時刻（UNIX 秒） */
  estimatedStartAt: number | null
}

export type LoraTrainingInfo = {
  enabled: boolean
  /** 公開前は一部の利用者だけ */
  allowed: boolean
  planType: "FREE" | "LITE" | "STANDARD" | "PREMIUM"
  /** 有料プランなら true */
  eligible: boolean
  coinCost: number
  /** 毎月の無料枠（ライト 1・スタンダード 2・プレミアム 2）。失敗・取り消しの分は戻る */
  freeSlotsPerMonth?: number
  freeSlotsUsed?: number
  freeSlotsLeft?: number
  minImages: number
  maxImages: number
  userDailyLimit: number
  userUsedToday: number
  siteDailyLimit: number
  siteUsedToday: number
  runHoursJst: number[]
  nextRunAt: number
  batchRunning: boolean
  queueLength: number
  jobs: LoraTrainingJob[]
}

export type CreateLoraTrainingInput = {
  kind: LoraTrainingKind
  modelName: string
  triggerWord: string
  description: string
  imageUrls: string[]
  consent: boolean
  /** 非公開にする（本人だけが生成に使える）。既定は公開 */
  isPrivate?: boolean
}

export class LoraTrainingApiError extends Error {
  readonly code: string | null
  constructor(message: string, code: string | null) {
    super(message)
    this.name = "LoraTrainingApiError"
    this.code = code
  }
}

const parse = async <T>(response: Response): Promise<T> => {
  const json = (await response.json().catch(() => null)) as {
    error?: string | null
    code?: string | null
    data?: T | null
  } | null
  if (!response.ok || !json || json.data === null || json.data === undefined) {
    throw new LoraTrainingApiError(
      json?.error ?? `HTTP ${response.status}`,
      json?.code ?? null,
    )
  }
  return json.data
}

export const fetchLoraTrainingInfo = async (): Promise<LoraTrainingInfo> => {
  const headers = await getUserModelsAuthHeaders(true)
  return parse(await fetch("/api/lora-training", { headers }))
}

export const createLoraTrainingJob = async (
  input: CreateLoraTrainingInput,
): Promise<LoraTrainingJob> => {
  const headers = await getUserModelsAuthHeaders(true)
  return parse(
    await fetch("/api/lora-training", {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  )
}

export const cancelLoraTrainingJob = async (
  id: string,
): Promise<LoraTrainingJob> => {
  const headers = await getUserModelsAuthHeaders(true)
  return parse(
    await fetch(`/api/lora-training/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      headers,
    }),
  )
}

/** トリガーワードの形（API と同じ: 英小文字・数字・_・- の 3〜40 文字） */
export const isValidTriggerWord = (value: string) =>
  /^[a-z0-9][a-z0-9_-]{2,39}$/.test(value)
