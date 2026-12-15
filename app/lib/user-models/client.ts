import { getAuth, getIdToken } from "firebase/auth"
import type {
  MyUserModelsResult,
  ReportUserModelResult,
  StartUploadInput,
  StartUploadResult,
  StartUserModelImportResult,
  UploadedPart,
  UserModel,
  UserModelEditableFields,
  UserModelImportPreview,
  UserModelImportStatus,
  UserModelListParams,
  UserModelListResult,
  UserModelModerationAction,
  UserModelPickup,
  UserModelPickupAdmin,
  UserModelPickupAdminEntry,
  UserModelRating,
  UserModelReportReason,
  UserModelReportsResult,
} from "~/lib/user-models/types"

export class UserModelsApiError extends Error {
  readonly status: number
  readonly code: string | null

  constructor(message: string, status: number, code: string | null) {
    super(message)
    this.name = "UserModelsApiError"
    this.status = status
    this.code = code
  }

  get isLimitExceeded(): boolean {
    return this.code === "LIMIT_EXCEEDED" || this.status === 403
  }
}

/**
 * ログイン中なら Firebase ID トークン付きのヘッダー
 */
export const getUserModelsAuthHeaders = async (
  required: boolean,
): Promise<Record<string, string>> => {
  const currentUser = (() => {
    try {
      return getAuth().currentUser
    } catch {
      return null
    }
  })()

  if (!currentUser) {
    if (required) {
      throw new UserModelsApiError("ログインが必要です", 401, null)
    }
    return {}
  }

  const idToken = await getIdToken(currentUser)
  return { authorization: `Bearer ${idToken}` }
}

type ApiEnvelope<T> = {
  error: string | null
  code?: string | null
  data: T | null
}

const parseUserModelsResponse = async <T>(response: Response): Promise<T> => {
  const text = await response.text()
  const json = (() => {
    if (!text) return null
    try {
      return JSON.parse(text) as ApiEnvelope<T>
    } catch {
      return null
    }
  })()

  if (!response.ok || json === null || json.error) {
    const message =
      json?.error ??
      (response.status === 401
        ? "ログインが必要です"
        : `通信に失敗しました（${response.status}）`)
    throw new UserModelsApiError(message, response.status, json?.code ?? null)
  }

  return json.data as T
}

const request = async <T>(
  path: string,
  init: RequestInit & { auth: "required" | "optional" },
): Promise<T> => {
  const authHeaders = await getUserModelsAuthHeaders(init.auth === "required")
  const headers: Record<string, string> = {
    ...authHeaders,
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  }
  if (init.body && typeof init.body === "string") {
    headers["content-type"] = "application/json"
  }
  const response = await fetch(path, { ...init, headers })
  return parseUserModelsResponse<T>(response)
}

/**
 * 一覧の正規化（API の古い形にも耐える）
 */
export const normalizeUserModel = (model: UserModel): UserModel => {
  const tags = Array.isArray(model.tags)
    ? model.tags
    : typeof model.tags === "string"
      ? (() => {
          try {
            const parsed = JSON.parse(model.tags) as unknown
            return Array.isArray(parsed) ? parsed.map(String) : []
          } catch {
            return []
          }
        })()
      : []
  const sampleImageUrls = Array.isArray(model.sampleImageUrls)
    ? model.sampleImageUrls
    : typeof model.sampleImageUrls === "string"
      ? (() => {
          try {
            const parsed = JSON.parse(model.sampleImageUrls) as unknown
            return Array.isArray(parsed) ? parsed.map(String) : []
          } catch {
            return []
          }
        })()
      : []
  return {
    ...model,
    description: model.description ?? "",
    triggerWords: model.triggerWords ?? "",
    recommendedWeight:
      typeof model.recommendedWeight === "number"
        ? model.recommendedWeight
        : 0.8,
    tags,
    sampleImageUrls,
    isPrivate: model.isPrivate === true,
    useCount: Number(model.useCount ?? 0),
    sizeBytes: Number(model.sizeBytes ?? 0),
  }
}

export const fetchUserModels = async (
  params: UserModelListParams,
): Promise<UserModelListResult> => {
  const search = new URLSearchParams()
  if (params.kind) search.set("kind", params.kind)
  if (params.q) search.set("q", params.q)
  if (params.baseModel) search.set("baseModel", params.baseModel)
  if (params.sort) search.set("sort", params.sort)
  if (params.ratings && params.ratings.length > 0) {
    search.set("ratings", params.ratings.join(","))
  }
  search.set("offset", String(params.offset ?? 0))
  search.set("limit", String(params.limit ?? 24))

  const data = await request<UserModelListResult>(
    `/api/user-models?${search.toString()}`,
    { method: "GET", auth: "optional" },
  )
  const models = (data?.models ?? []).map(normalizeUserModel)
  return {
    models,
    hasMore:
      typeof data?.hasMore === "boolean"
        ? data.hasMore
        : models.length >= (params.limit ?? 24),
    totalCount: typeof data?.totalCount === "number" ? data.totalCount : null,
  }
}

export const fetchUserModel = async (id: string): Promise<UserModel> => {
  const data = await request<UserModel>(
    `/api/user-models/${encodeURIComponent(id)}`,
    { method: "GET", auth: "optional" },
  )
  return normalizeUserModel(data)
}

/**
 * お気に入りのみんなのモデル（新しく入れた順）。ログイン必須
 */
export const fetchFavoriteUserModels = async (): Promise<{
  ids: string[]
  models: UserModel[]
}> => {
  const data = await request<{ ids?: string[]; models?: UserModel[] }>(
    "/api/user-models/favorites",
    { method: "GET", auth: "required" },
  )
  const models = (data?.models ?? []).map(normalizeUserModel)
  return { ids: models.map((model) => model.id), models }
}

/**
 * みんなのモデルをお気に入りに入れる / 外す。ログイン必須
 */
export const setUserModelFavorite = async (
  id: string,
  favorite: boolean,
): Promise<void> => {
  await request<{ id: string; isFavorite: boolean }>(
    `/api/user-models/${encodeURIComponent(id)}/favorite`,
    { method: "POST", auth: "required", body: JSON.stringify({ favorite }) },
  )
}

export const fetchMyUserModels = async (): Promise<MyUserModelsResult> => {
  const data = await request<MyUserModelsResult>("/api/user-models/mine", {
    method: "GET",
    auth: "required",
  })
  return normalizeMyUserModelsResult(data)
}

const optionalNumber = (value: unknown): number | undefined => {
  if (value === null || value === undefined) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

/**
 * /mine の正規化。今月の枠（limitBytes など）も残す（捨てると枠の表示が 0GB / 0GB になる）
 */
export const normalizeMyUserModelsResult = (
  data: Partial<MyUserModelsResult> | null | undefined,
): MyUserModelsResult => {
  return {
    models: (data?.models ?? []).map(normalizeUserModel),
    limit: Number(data?.limit ?? 0),
    limitBytes: optionalNumber(data?.limitBytes),
    usedBytesThisMonth: optionalNumber(data?.usedBytesThisMonth),
    remainingBytes: optionalNumber(data?.remainingBytes),
    used: Number(data?.used ?? 0),
    usedThisMonth: optionalNumber(data?.usedThisMonth),
    resetsAt: optionalNumber(data?.resetsAt),
    canDelete: data?.canDelete,
    planType: data?.planType ?? null,
  }
}

export const updateUserModel = async (
  id: string,
  fields: Partial<UserModelEditableFields>,
): Promise<UserModel> => {
  const data = await request<UserModel>(
    `/api/user-models/${encodeURIComponent(id)}`,
    { method: "PATCH", auth: "required", body: JSON.stringify(fields) },
  )
  return normalizeUserModel(data)
}

/**
 * ダウンロードを始める（ログイン必須）。API が許可・閲覧条件・1 日の回数を確かめ、短時間のリンクへ移動する
 * ファイルは Content-Disposition: attachment で届くので、画面はそのまま
 */
export const startUserModelDownload = async (
  id: string,
  options: { r18: boolean },
): Promise<void> => {
  const data = await request<{ url: string }>(
    `/api/user-models/${encodeURIComponent(id)}/download`,
    {
      method: "POST",
      auth: "required",
      body: JSON.stringify({ r18: options.r18 }),
    },
  )
  window.location.assign(data.url)
}

/**
 * 非公開のモデルを公開にする（作者のみ。公開したあとは非公開に戻せない）
 */
export const publishUserModel = async (id: string): Promise<UserModel> => {
  const data = await request<UserModel>(
    `/api/user-models/${encodeURIComponent(id)}/publish`,
    { method: "POST", auth: "required", body: "{}" },
  )
  return normalizeUserModel(data)
}

export type UserModelVersionAction =
  | {
      action: "join"
      /** まとめ先のモデル（自分の同じ種類のモデル） */
      targetId: string
      /** このモデルのバージョン名 */
      versionName: string
      /** まとめ先が単独だったときの、まとめ先のバージョン名（空なら v1） */
      targetVersionName?: string
    }
  | { action: "leave" }
  | { action: "primary" }

/**
 * バージョンのまとめ操作（作者のみ）。まとめる / まとまりから外す / 代表にする
 */
export const changeUserModelVersions = async (
  id: string,
  input: UserModelVersionAction,
): Promise<void> => {
  await request<unknown>(
    `/api/user-models/${encodeURIComponent(id)}/versions`,
    { method: "POST", auth: "required", body: JSON.stringify(input) },
  )
}

export const deleteUserModel = async (id: string): Promise<void> => {
  await request<{ id: string }>(`/api/user-models/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: "required",
  })
}

export const startUserModelUpload = async (
  input: StartUploadInput,
): Promise<StartUploadResult> => {
  return request<StartUploadResult>("/api/user-models/uploads", {
    method: "POST",
    auth: "required",
    body: JSON.stringify(input),
  })
}

export const completeUserModelUpload = async (
  modelId: string,
  parts: UploadedPart[],
): Promise<UserModel> => {
  const data = await request<UserModel>(
    `/api/user-models/uploads/${encodeURIComponent(modelId)}/complete`,
    {
      method: "POST",
      auth: "required",
      body: JSON.stringify({
        parts: [...parts].sort((a, b) => a.partNumber - b.partNumber),
      }),
    },
  )
  return normalizeUserModel(data)
}

export const abortUserModelUpload = async (modelId: string): Promise<void> => {
  await request<{ id: string }>(
    `/api/user-models/uploads/${encodeURIComponent(modelId)}/abort`,
    { method: "POST", auth: "required", body: JSON.stringify({}) },
  )
}

/**
 * URL（Civitai）のモデルの内容を確認する（まだ登録しない）
 */
export const previewUserModelImport = async (
  url: string,
): Promise<UserModelImportPreview> => {
  return request<UserModelImportPreview>("/api/user-models/imports/preview", {
    method: "POST",
    auth: "required",
    body: JSON.stringify({ url }),
  })
}

/**
 * URL からの取り込みを始める（転送はサーバー側で続くのでページを閉じてもよい）
 */
export const startUserModelImport = async (input: {
  url: string
  name?: string
  rating?: UserModelRating
  thumbnailUrl?: string
}): Promise<StartUserModelImportResult> => {
  const data = await request<StartUserModelImportResult>(
    "/api/user-models/imports",
    { method: "POST", auth: "required", body: JSON.stringify(input) },
  )
  return { ...data, model: data.model ? normalizeUserModel(data.model) : null }
}

export const fetchUserModelImportStatus = async (
  modelId: string,
): Promise<UserModelImportStatus> => {
  const data = await request<UserModelImportStatus>(
    `/api/user-models/imports/${encodeURIComponent(modelId)}`,
    { method: "GET", auth: "required" },
  )
  return { ...data, model: data.model ? normalizeUserModel(data.model) : null }
}

export const cancelUserModelImport = async (modelId: string): Promise<void> => {
  await request<{ modelId: string }>(
    `/api/user-models/imports/${encodeURIComponent(modelId)}/cancel`,
    { method: "POST", auth: "required", body: JSON.stringify({}) },
  )
}

export const reportUserModel = async (
  id: string,
  input: { reason: UserModelReportReason; detail?: string },
): Promise<ReportUserModelResult> => {
  return request<ReportUserModelResult>(
    `/api/user-models/${encodeURIComponent(id)}/report`,
    { method: "POST", auth: "required", body: JSON.stringify(input) },
  )
}

/**
 * 通報されたモデルの一覧（モデレーターのみ）
 */
export const fetchUserModelReports = async (params: {
  offset?: number
  limit?: number
}): Promise<UserModelReportsResult> => {
  const search = new URLSearchParams()
  search.set("offset", String(params.offset ?? 0))
  search.set("limit", String(params.limit ?? 50))
  const data = await request<UserModelReportsResult>(
    `/api/admin/user-models?${search.toString()}`,
    { method: "GET", auth: "required" },
  )
  return {
    reports: (data?.reports ?? []).map((report) => ({
      ...report,
      model: normalizeUserModel(report.model),
      reportCount: Number(report.reportCount ?? 0),
      reasons: Array.isArray(report.reasons) ? report.reasons : [],
    })),
  }
}

/**
 * モデルの非公開・公開戻し（モデレーターのみ）
 */
export const moderateUserModel = async (input: {
  modelId: string
  action: UserModelModerationAction
  reason?: string
}): Promise<UserModel> => {
  const data = await request<UserModel>("/api/admin/user-models", {
    method: "POST",
    auth: "required",
    body: JSON.stringify(input),
  })
  return normalizeUserModel(data)
}

/**
 * パートを送信する（XHR で送信バイト数の進捗を取る）
 */
export const uploadUserModelPart = (props: {
  modelId: string
  partNumber: number
  blob: Blob
  authorization: string
  onProgress(loadedBytes: number): void
  signal: AbortSignal
}): Promise<UploadedPart> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(
      "PUT",
      `/api/user-models/uploads/${encodeURIComponent(props.modelId)}/parts/${props.partNumber}`,
    )
    xhr.setRequestHeader("authorization", props.authorization)
    xhr.setRequestHeader("content-type", "application/octet-stream")
    xhr.upload.onprogress = (event) => {
      props.onProgress(event.loaded)
    }
    xhr.onload = () => {
      const json = (() => {
        try {
          return JSON.parse(xhr.responseText) as ApiEnvelope<UploadedPart>
        } catch {
          return null
        }
      })()
      if (xhr.status >= 200 && xhr.status < 300 && json?.data?.etag) {
        resolve({ partNumber: props.partNumber, etag: json.data.etag })
        return
      }
      reject(
        new UserModelsApiError(
          json?.error ?? `パートの送信に失敗しました（${xhr.status}）`,
          xhr.status,
          json?.code ?? null,
        ),
      )
    }
    xhr.onerror = () => {
      reject(
        new UserModelsApiError("ネットワークエラーが発生しました", 0, null),
      )
    }
    xhr.onabort = () => {
      reject(new DOMException("Aborted", "AbortError"))
    }
    if (props.signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"))
      return
    }
    props.signal.addEventListener("abort", () => xhr.abort(), { once: true })
    xhr.send(props.blob)
  })
}

/**
 * 今週のピックアップモデル（無ければ null）
 */
export const fetchUserModelPickup =
  async (): Promise<UserModelPickup | null> => {
    // 誰が見ても同じなので認証を付けない（CDN のキャッシュが効く）
    const response = await fetch("/api/user-models/pickup")
    const data = await parseUserModelsResponse<UserModelPickup | null>(response)
    if (!data?.model) return null
    return { ...data, model: normalizeUserModel(data.model) }
  }

/**
 * ピックアップの管理（モデレーターのみ）: 直近の週と候補
 */
export const fetchUserModelPickupAdmin = async (
  weekStart?: string | null,
): Promise<UserModelPickupAdmin> => {
  const query = weekStart ? `?weekStart=${encodeURIComponent(weekStart)}` : ""
  const data = await request<UserModelPickupAdmin>(
    `/api/admin/user-models/pickups${query}`,
    {
      method: "GET",
      auth: "required",
    },
  )
  return {
    ...data,
    pickups: (data?.pickups ?? []).map((pickup) => ({
      ...pickup,
      model: pickup.model ? normalizeUserModel(pickup.model) : null,
    })),
    candidates: data?.candidates ?? [],
  }
}

/**
 * ピックアップの差し替え（modelId 指定）・自動の選び直し（modelId なし）。モデレーターのみ
 */
export const updateUserModelPickup = async (input: {
  weekStart: string
  modelId: string | null
}): Promise<UserModelPickupAdminEntry> => {
  return request<UserModelPickupAdminEntry>("/api/admin/user-models/pickups", {
    method: "POST",
    auth: "required",
    body: JSON.stringify(input),
  })
}
