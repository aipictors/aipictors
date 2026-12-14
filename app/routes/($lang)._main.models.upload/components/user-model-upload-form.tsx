import { Trans, useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import {
  CheckCircle2Icon,
  FileBoxIcon,
  Loader2Icon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  UploadCloudIcon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Progress } from "~/components/ui/progress"
import {
  useMyUserModels,
  userModelsQueryKeys,
} from "~/components/user-models/use-user-models"
import {
  isAuthorshipComplete,
  UserModelAuthorshipFields,
} from "~/components/user-models/user-model-authorship-fields"
import {
  isDownloadConsentComplete,
  UserModelDownloadFields,
} from "~/components/user-models/user-model-download-fields"
import { UserModelLimitCard } from "~/components/user-models/user-model-limit-card"
import { UserModelLimitUpgradeDialog } from "~/components/user-models/user-model-limit-upgrade-dialog"
import { UserModelMetadataFields } from "~/components/user-models/user-model-metadata-fields"
import { UserModelVersionOfField } from "~/components/user-models/user-model-version-of-field"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import {
  abortUserModelUpload,
  completeUserModelUpload,
  getUserModelsAuthHeaders,
  startUserModelUpload,
  UserModelsApiError,
  uploadUserModelPart,
} from "~/lib/user-models/client"
import {
  kindLabel,
  USER_MODEL_KINDS,
  USER_MODEL_PART_SIZE,
  USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES,
  userModelMaxBytes,
} from "~/lib/user-models/constants"
import { formatBytes, formatDuration } from "~/lib/user-models/generation"
import {
  readResumeCache,
  writeResumeCache,
} from "~/lib/user-models/resume-cache"
import {
  monthlyLimitOf,
  monthlyUsedOf,
  type UploadedPart,
  type UserModel,
  type UserModelEditableFields,
  type UserModelKind,
} from "~/lib/user-models/types"
import {
  computeFileSha256,
  MultipartUploader,
  type MultipartUploadProgress,
  readSafetensorsInfo,
} from "~/lib/user-models/upload-engine"
import {
  isValidVersionName,
  versionParentCandidates,
} from "~/lib/user-models/versions"
import { cn } from "~/lib/utils"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Phase =
  | { type: "idle" }
  | { type: "uploading"; progress: MultipartUploadProgress | null }
  | {
      type: "paused"
      progress: MultipartUploadProgress | null
      message?: string
    }
  | { type: "completing" }
  | {
      type: "done"
      model: UserModel | null
      modelId: string
      deduplicated: boolean
    }

type HashState =
  | { type: "none" }
  | { type: "hashing"; hashedBytes: number }
  | { type: "done"; sha256: string }
  | { type: "error"; message: string }

const emptyFields: UserModelEditableFields = {
  name: "",
  description: "",
  triggerWords: "",
  recommendedWeight: 0.8,
  baseModel: "SDXL",
  rating: "G",
  tags: [],
  thumbnailUrl: null,
  sampleImageUrls: [],
  isOriginal: null,
  isDownloadAllowed: false,
  downloadConsent: false,
  sourceUrl: "",
  sourceCreator: "",
}

function StepTitle(props: {
  step: number
  title: string
  description?: string
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground font-bold text-background text-sm">
        {props.step}
      </span>
      <div>
        <h2 className="font-semibold leading-7">{props.title}</h2>
        {props.description && (
          <p className="text-muted-foreground text-sm">{props.description}</p>
        )}
      </div>
    </div>
  )
}

/**
 * モデルのアップロード
 */
export function UserModelUploadForm() {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const queryClient = useQueryClient()
  const mine = useMyUserModels()

  const [kind, setKind] = useState<UserModelKind>("LORA")
  const [file, setFile] = useState<File | null>(null)
  const [fields, setFields] = useState<UserModelEditableFields>(emptyFields)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [hash, setHash] = useState<HashState>({ type: "none" })
  const [phase, setPhase] = useState<Phase>({ type: "idle" })
  const [isDragging, setIsDragging] = useState(false)
  const [versionOf, setVersionOf] = useState({
    versionOfId: "",
    versionName: "",
  })
  const [limitError, setLimitError] = useState<string | null>(null)
  const [isLimitDialogOpen, setIsLimitDialogOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const hashAbortRef = useRef<AbortController | null>(null)
  const uploaderRef = useRef<MultipartUploader | null>(null)
  const sessionRef = useRef<{ modelId: string; sha256: string } | null>(null)

  // 種類（LoRA / チェックポイント）を変えたら、別の種類の追加先は無効にする
  const versionCandidates = versionParentCandidates(
    mine.data?.models ?? [],
    kind,
    authContext.userId,
  )
  const effectiveVersionOfId = versionCandidates.some(
    (item) => item.id === versionOf.versionOfId,
  )
    ? versionOf.versionOfId
    : ""

  const isBusy = phase.type === "uploading" || phase.type === "completing"

  // アップロード中にページを離れようとしたら確認する
  useEffect(() => {
    if (!isBusy) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [isBusy])

  useEffect(() => {
    return () => {
      hashAbortRef.current?.abort()
      uploaderRef.current?.pause()
    }
  }, [])

  const planType = mine.data?.planType
  const maxBytes = userModelMaxBytes(kind, planType)
  const isTooLarge = file !== null && file.size > maxBytes

  const onSelectFile = async (selected: File | null) => {
    if (!selected || isBusy) return
    if (!selected.name.toLowerCase().endsWith(".safetensors")) {
      toast(
        t`.safetensors 形式のファイルを選択してください（.ckpt / .pt は安全のため使えません）`,
      )
      return
    }

    hashAbortRef.current?.abort()
    uploaderRef.current?.pause()
    uploaderRef.current = null
    sessionRef.current = null
    setPhase({ type: "idle" })
    setFile(selected)

    const info = await readSafetensorsInfo(selected)
    if (info === null) {
      toast(
        t`safetensors として読み込めませんでした。ファイルが壊れていないか確認してください`,
      )
      setFile(null)
      return
    }

    const nextKind = info.kind ?? kind
    if (info.kind && info.kind !== kind) {
      const detectedKind = kindLabel(info.kind)
      toast(t`ファイルの中身から「${detectedKind}」と判定しました`)
    }
    setKind(nextKind)
    setFields((current) => ({
      ...current,
      name:
        current.name ||
        (info.title ?? selected.name.replace(/\.safetensors$/i, "")).slice(
          0,
          80,
        ),
      baseModel: info.baseModel ?? current.baseModel,
      triggerWords:
        current.triggerWords ||
        (nextKind === "LORA" ? info.triggerWords.join(", ") : ""),
    }))

    if (selected.size > userModelMaxBytes(nextKind, planType)) {
      setHash({ type: "none" })
      return
    }

    // フォーム入力中に裏でハッシュを計算しておく
    const controller = new AbortController()
    hashAbortRef.current = controller
    setHash({ type: "hashing", hashedBytes: 0 })
    let lastUpdate = 0
    try {
      const sha256 = await computeFileSha256(selected, {
        signal: controller.signal,
        onProgress: (hashedBytes) => {
          const now = Date.now()
          if (now - lastUpdate > 100 || hashedBytes === selected.size) {
            lastUpdate = now
            setHash({ type: "hashing", hashedBytes })
          }
        },
      })
      if (!controller.signal.aborted) {
        setHash({ type: "done", sha256 })
      }
    } catch (error) {
      if (controller.signal.aborted) return
      setHash({
        type: "error",
        message: toLocalizedErrorMessage(
          i18n,
          error,
          t`ファイルを読み込めませんでした`,
        ),
      })
    }
  }

  const clearFile = () => {
    if (isBusy) return
    hashAbortRef.current?.abort()
    setFile(null)
    setHash({ type: "none" })
    setPhase({ type: "idle" })
    uploaderRef.current = null
    sessionRef.current = null
  }

  const runUploader = async (
    uploader: MultipartUploader,
    modelId: string,
    sha256: string,
  ) => {
    setPhase({ type: "uploading", progress: uploader.progress })
    try {
      const parts = await uploader.start()
      writeResumeCache(sha256, { modelId, parts })
      setPhase({ type: "completing" })
      const model = await completeUserModelUpload(modelId, parts)
      writeResumeCache(sha256, null)
      uploaderRef.current = null
      sessionRef.current = null
      queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
      setPhase({ type: "done", model, modelId, deduplicated: false })
    } catch (error) {
      writeResumeCache(sha256, { modelId, parts: uploader.uploadedParts })
      if (error instanceof DOMException && error.name === "AbortError") {
        setPhase({ type: "paused", progress: uploader.progress })
        return
      }
      const fallbackMessage = t`送信に失敗しました`
      const errorMessage = toLocalizedErrorMessage(i18n, error, fallbackMessage)
      setPhase({
        type: "paused",
        progress: uploader.progress,
        message:
          error instanceof Error
            ? t`${errorMessage}。「再開」で続きから送信できます`
            : fallbackMessage,
      })
    }
  }

  const onSubmit = async () => {
    if (!file || hash.type !== "done") return
    if (fields.name.trim() === "") {
      toast(t`名前を入力してください`)
      return
    }
    if (isTooLarge) return
    if (!isAuthorshipComplete(fields)) {
      toast(t`作者を選んでください（他の人のモデルは元の URL と作者名も）`)
      return
    }
    if (!isDownloadConsentComplete(fields, fields.isOriginal === true)) {
      toast(t`ダウンロードを許可するには、モデルの権利についての確認にチェックしてください`)
      return
    }
    if (effectiveVersionOfId !== "" && !isValidVersionName(versionOf.versionName)) {
      toast(t`バージョン名を入力してください`)
      return
    }
    setLimitError(null)

    const sha256 = hash.sha256
    setPhase({ type: "uploading", progress: null })

    try {
      const started = await startUserModelUpload({
        ...fields,
        name: fields.name.trim(),
        isDownloadAllowed:
          fields.isOriginal === true && fields.isDownloadAllowed === true,
        sourceUrl: fields.isOriginal ? null : fields.sourceUrl?.trim() || null,
        sourceCreator: fields.isOriginal
          ? null
          : fields.sourceCreator?.trim() || null,
        kind,
        filename: file.name,
        sizeBytes: file.size,
        sha256,
        ...(effectiveVersionOfId !== ""
          ? {
              versionOfId: effectiveVersionOfId,
              versionName: versionOf.versionName.trim(),
            }
          : {}),
      })

      if (started.deduplicated) {
        queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
        setPhase({
          type: "done",
          model: null,
          modelId: started.modelId,
          deduplicated: true,
        })
        return
      }

      const cached = readResumeCache(sha256)
      const uploadedParts = new Map<number, UploadedPart>()
      if (cached?.modelId === started.modelId) {
        for (const part of cached.parts)
          uploadedParts.set(part.partNumber, part)
      }
      for (const part of started.uploadedParts ?? []) {
        uploadedParts.set(part.partNumber, part)
      }

      const partSize =
        started.partSize > 0 ? started.partSize : USER_MODEL_PART_SIZE
      sessionRef.current = { modelId: started.modelId, sha256 }

      let lastRender = 0
      const uploader = new MultipartUploader({
        file,
        partSize,
        concurrency: 3,
        uploadedParts: [...uploadedParts.values()],
        sendPart: async ({ partNumber, blob, signal, onProgress }) => {
          const headers = await getUserModelsAuthHeaders(true)
          return uploadUserModelPart({
            modelId: started.modelId,
            partNumber,
            blob,
            authorization: headers.authorization,
            onProgress,
            signal,
          })
        },
        onProgress: (progress) => {
          const now = Date.now()
          if (now - lastRender < 200) return
          lastRender = now
          setPhase((current) =>
            current.type === "uploading"
              ? { type: "uploading", progress }
              : current,
          )
        },
      })
      uploaderRef.current = uploader
      await runUploader(uploader, started.modelId, sha256)
    } catch (error) {
      setPhase({ type: "idle" })
      if (error instanceof UserModelsApiError && error.isLimitExceeded) {
        setLimitError(
          toLocalizedErrorMessage(
            i18n,
            error,
            t`今月登録できるモデルの容量の上限に達しています`,
          ),
        )
        mine.refetch()
        setIsLimitDialogOpen(true)
        return
      }
      toast(
        toLocalizedErrorMessage(
          i18n,
          error,
          t`アップロードを開始できませんでした`,
        ),
      )
    }
  }

  const onPause = () => {
    uploaderRef.current?.pause()
  }

  const onResume = () => {
    const uploader = uploaderRef.current
    const session = sessionRef.current
    if (!uploader || !session) return
    runUploader(uploader, session.modelId, session.sha256)
  }

  const onCancel = async () => {
    const session = sessionRef.current
    uploaderRef.current?.pause()
    uploaderRef.current = null
    sessionRef.current = null
    setPhase({ type: "idle" })
    if (session) {
      writeResumeCache(session.sha256, null)
      try {
        await abortUserModelUpload(session.modelId)
        toast(t`アップロードを中止しました`)
      } catch {
        // 破棄に失敗しても API 側の期限切れで消える
      }
    }
  }

  if (authContext.isNotLoggedIn) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border p-8 text-center">
        <UploadCloudIcon className="size-10 text-muted-foreground" />
        <p className="font-semibold">
          {t`モデルをアップロードするにはログインが必要です`}
        </p>
        <Button asChild className="rounded-full">
          <Link to="/login">{t`ログイン`}</Link>
        </Button>
      </div>
    )
  }

  if (phase.type === "done") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border p-8 text-center">
        <CheckCircle2Icon className="size-14 text-emerald-500" />
        <div className="space-y-1">
          <p className="font-bold text-xl">{t`アップロードが完了しました`}</p>
          <p className="text-muted-foreground text-sm">
            {phase.deduplicated
              ? t`同じファイルがすでに保存されていたため、転送せずに登録しました。`
              : t`みんなのモデルに公開されました。生成画面からすぐに使えます。`}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild className="rounded-full">
            <Link to={`/generation?userModel=${phase.modelId}`}>
              <WandSparklesIcon className="mr-1.5 size-4" />
              {t`このモデルで生成`}
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link
              to={`/models/u/${phase.modelId}`}
            >{t`モデルページを見る`}</Link>
          </Button>
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => {
              setFile(null)
              setHash({ type: "none" })
              setFields(emptyFields)
              setPhase({ type: "idle" })
            }}
          >
            {t`続けてアップロード`}
          </Button>
        </div>
      </div>
    )
  }

  const used = mine.data ? monthlyUsedOf(mine.data) : 0
  const limit = mine.data ? monthlyLimitOf(mine.data) : 0
  // 今月の容量を使い切ったか、選んだファイルが残りに収まらない
  const isLimitReached =
    mine.data !== undefined &&
    limit > 0 &&
    (used >= limit || (file !== null && used + file.size > limit))

  const progress =
    phase.type === "uploading" || phase.type === "paused"
      ? phase.progress
      : null
  const progressPercent = progress
    ? Math.floor(
        (progress.uploadedBytes / Math.max(1, progress.totalBytes)) * 100,
      )
    : 0

  const hashPercent =
    hash.type === "hashing" && file
      ? Math.floor((hash.hashedBytes / Math.max(1, file.size)) * 100)
      : hash.type === "done"
        ? 100
        : 0

  const canSubmit =
    file !== null &&
    hash.type === "done" &&
    !isTooLarge &&
    fields.name.trim() !== "" &&
    isAuthorshipComplete(fields) &&
    !isUploadingImage &&
    !isLimitReached &&
    phase.type === "idle"

  const kindName = kindLabel(kind)
  const maxSize = formatBytes(maxBytes)
  const subscriberMaxSize = formatBytes(
    USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES,
  )
  const uploadSpeed = progress ? formatBytes(progress.bytesPerSecond) : ""
  const remainingTime = progress
    ? formatDuration(progress.etaSeconds ?? Number.NaN, i18n)
    : ""
  const completedParts = progress?.completedParts ?? 0
  const totalParts = progress?.totalParts ?? 0

  const submitLabel = (() => {
    // 上限のときは押すとプランの案内が出るので、先にそれを伝える
    if (isLimitReached) return t`今月の上限です・プランを上げて続ける`
    if (!file) return t`ファイルを選択してください`
    if (isTooLarge) return t`ファイルが大きすぎます`
    if (hash.type === "hashing") return t`ファイルを確認中… ${hashPercent}%`
    if (fields.name.trim() === "") return t`名前を入力してください`
    if (!isAuthorshipComplete(fields)) return t`作者を入力してください`
    if (isUploadingImage) return t`画像をアップロード中…`
    return t`アップロードして公開`
  })()

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <div className="flex flex-col gap-8">
        <section>
          <StepTitle step={1} title={t`種類を選ぶ`} />
          <div className="grid gap-3 sm:grid-cols-2">
            {USER_MODEL_KINDS.map((item) => (
              <button
                key={item.value}
                type="button"
                disabled={phase.type !== "idle"}
                onClick={() => setKind(item.value)}
                aria-pressed={kind === item.value}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-2xl border-2 p-4 text-left transition-colors disabled:opacity-60",
                  kind === item.value
                    ? item.value === "LORA"
                      ? "border-violet-500 bg-violet-500/5"
                      : "border-sky-500 bg-sky-500/5"
                    : "border-border hover:border-foreground/30",
                )}
              >
                <span className="font-bold">{item.label}</span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  {i18n._(item.description)}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <StepTitle
            step={2}
            title={t`ファイルを選ぶ`}
            description={t`.safetensors のみ（安全のため .ckpt / .pt は使えません）`}
          />
          {file === null ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setIsDragging(false)
                onSelectFile(event.dataTransfer.files?.[0] ?? null)
              }}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "hover:border-foreground/40 hover:bg-muted/40",
              )}
            >
              <UploadCloudIcon className="size-10 text-muted-foreground" />
              <span className="font-semibold">{t`ここにドラッグ＆ドロップ`}</span>
              <span className="text-muted-foreground text-sm">
                <Trans>
                  またはクリックして選択（{kindLabel(kind)} は最大{" "}
                  {formatBytes(maxBytes)}）
                </Trans>
              </span>
            </button>
          ) : (
            <div
              className={cn(
                "flex items-center gap-3 rounded-2xl border p-4",
                isTooLarge && "border-destructive/50 bg-destructive/5",
              )}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <FileBoxIcon className="size-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate font-medium text-sm">{file.name}</p>
                <p className="text-muted-foreground text-xs">
                  {formatBytes(file.size)}
                  {isTooLarge && (
                    <span className="ml-2 text-destructive">
                      {kind === "CHECKPOINT" &&
                      maxBytes < USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES
                        ? t`${kindName} の上限 ${maxSize} を超えています（サブスクなら ${subscriberMaxSize} まで）`
                        : t`${kindName} の上限 ${maxSize} を超えています`}
                    </span>
                  )}
                </p>
                {hash.type === "hashing" && (
                  <div className="flex items-center gap-2">
                    <Progress value={hashPercent} className="h-1" />
                    <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                      <Trans>確認中 {hashPercent}%</Trans>
                    </span>
                  </div>
                )}
                {hash.type === "done" && (
                  <p className="flex items-center gap-1 text-emerald-600 text-xs dark:text-emerald-400">
                    <ShieldCheckIcon className="size-3.5" />
                    <Trans>
                      ファイルを確認しました
                      <code className="ml-1 text-muted-foreground">
                        sha256:{hash.sha256.slice(0, 12)}…
                      </code>
                    </Trans>
                  </p>
                )}
                {hash.type === "error" && (
                  <p className="text-destructive text-xs">{hash.message}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={clearFile}
                disabled={phase.type !== "idle"}
                aria-label={t`ファイルを外す`}
              >
                <XIcon className="size-4" />
              </Button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".safetensors"
            hidden
            onChange={(event) => {
              onSelectFile(event.target.files?.[0] ?? null)
              event.target.value = ""
            }}
          />
        </section>

        <section>
          <StepTitle
            step={3}
            title={t`モデルの情報`}
            description={t`ファイルの確認中に入力できます。あとから編集もできます`}
          />
          <div className="mb-6">
            <UserModelVersionOfField
              candidates={versionCandidates}
              mine={mine.data?.models ?? []}
              versionOfId={effectiveVersionOfId}
              versionName={versionOf.versionName}
              onChange={setVersionOf}
            />
          </div>
          <div className="mb-6">
            <UserModelAuthorshipFields
              value={fields}
              onChange={(authorship) =>
                setFields((current) => ({ ...current, ...authorship }))
              }
            />
          </div>
          <div className="mb-6">
            <UserModelDownloadFields
              value={fields}
              onChange={(download) =>
                setFields((current) => ({ ...current, ...download }))
              }
              eligible={fields.isOriginal === true}
            />
          </div>
          <UserModelMetadataFields
            kind={kind}
            value={fields}
            onChange={setFields}
            onUploadingChange={setIsUploadingImage}
          />
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        {mine.data && (
          <UserModelLimitCard
            used={used}
            limit={limit}
            fileBytes={file?.size}
            resetsAt={mine.data?.resetsAt}
            planType={mine.data.planType}
            onUpgrade={() => setIsLimitDialogOpen(true)}
          />
        )}

        {mine.data && (
          <UserModelLimitUpgradeDialog
            open={isLimitDialogOpen}
            onOpenChange={setIsLimitDialogOpen}
            used={used}
            limit={limit}
            resetsAt={mine.data.resetsAt}
            planType={mine.data.planType}
          />
        )}

        {limitError && (
          <div className="rounded-2xl border border-amber-500/50 bg-amber-500/5 p-4 text-sm">
            <p>{limitError}</p>
            <Button
              size="sm"
              className="mt-2 rounded-full"
              onClick={() => setIsLimitDialogOpen(true)}
            >
              {t`プランを上げて続ける`}
            </Button>
          </div>
        )}

        <div className="space-y-4 rounded-2xl border p-4">
          {(phase.type === "uploading" ||
            phase.type === "paused" ||
            phase.type === "completing") && (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <p className="font-semibold text-sm">
                  {phase.type === "completing"
                    ? t`仕上げ中…`
                    : phase.type === "paused"
                      ? t({ message: "一時停止中", context: "Paused" })
                      : progress === null
                        ? t`準備中…`
                        : t`アップロード中`}
                </p>
                <p className="font-bold text-lg tabular-nums">
                  {phase.type === "completing" ? 100 : progressPercent}%
                </p>
              </div>
              <Progress
                value={phase.type === "completing" ? 100 : progressPercent}
                className="h-2"
              />
              {progress && (
                <div className="flex justify-between text-muted-foreground text-xs tabular-nums">
                  <span>
                    {formatBytes(progress.uploadedBytes)} /{" "}
                    {formatBytes(progress.totalBytes)}
                  </span>
                  <span>
                    {phase.type === "uploading" && progress.bytesPerSecond > 0
                      ? t`${uploadSpeed}/s ・ 残り ${remainingTime}`
                      : t`${completedParts}/${totalParts} パート`}
                  </span>
                </div>
              )}
              {phase.type === "paused" && phase.message && (
                <p className="text-destructive text-xs">{phase.message}</p>
              )}
              <div className="flex gap-2 pt-1">
                {phase.type === "uploading" && progress !== null && (
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={onPause}
                  >
                    <PauseIcon className="mr-1.5 size-4" />
                    {t`一時停止`}
                  </Button>
                )}
                {phase.type === "paused" && (
                  <Button className="flex-1" onClick={onResume}>
                    <PlayIcon className="mr-1.5 size-4" />
                    {t`再開`}
                  </Button>
                )}
                {phase.type !== "completing" && (
                  <Button variant="ghost" onClick={onCancel}>
                    {t`中止`}
                  </Button>
                )}
              </div>
              <p className="text-muted-foreground text-xs">
                {t`ページを閉じても、同じファイルを選び直すと続きから再開できます`}
              </p>
            </div>
          )}

          {phase.type === "idle" && (
            <>
              <Button
                size="lg"
                className="h-12 w-full rounded-xl font-bold text-base"
                // 上限のときも押せるようにして、押したらプランの案内を出す（以前は押せないだけだった）
                disabled={
                  !canSubmit && !(isLimitReached && phase.type === "idle")
                }
                onClick={() => {
                  if (isLimitReached) {
                    setIsLimitDialogOpen(true)
                    return
                  }
                  onSubmit()
                }}
              >
                {hash.type === "hashing" ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <UploadCloudIcon className="mr-2 size-5" />
                )}
                {submitLabel}
              </Button>
              <ul className="list-disc space-y-1 pl-4 text-muted-foreground text-xs leading-relaxed">
                <li>
                  {t`アップロードしたモデルは全ユーザーが生成に使えるよう公開されます`}
                </li>
                <li>
                  {t`権利を持っていない・再配布が禁止されているモデルはアップロードしないでください`}
                </li>
                <li>{t`同じファイルがすでにある場合は転送を省略します`}</li>
              </ul>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
