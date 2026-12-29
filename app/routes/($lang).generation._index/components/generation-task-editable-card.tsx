import { GenerationCutoutButton } from "~/routes/($lang).generation._index/components/generation-cutout-button"
import { GenerationTransparencyFrame } from "~/routes/($lang).generation._index/components/generation-transparency-frame"
import { markGenerationRequested } from "~/hooks/use-generation-done"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { useState } from "react"
import { toast } from "sonner"
import { CoinIcon } from "~/components/coin-icon"
import { SelectableCardButton } from "~/components/selectable-card-button"
import { Button } from "~/components/ui/button"
import { Skeleton } from "~/components/ui/skeleton"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { cn } from "~/lib/utils"
import { GenerationHistoryThumbnail } from "~/routes/($lang).generation._index/components/generation-history-thumbnail"
import { GenerationTaskDeleteButton } from "~/routes/($lang).generation._index/components/generation-task-delete-button"
import { GenerationTaskDownloadButton } from "~/routes/($lang).generation._index/components/generation-task-download-button"
import {
  GenerationResultProtectButtonFragment,
  GenerationResultProtectButtonTaskFragment,
} from "~/routes/($lang).generation._index/components/generation-task-protected-button"
import { GenerationTaskRatingButton } from "~/routes/($lang).generation._index/components/generation-task-rating-button"
import { GenerationTaskZoomUpButton } from "~/routes/($lang).generation._index/components/generation-task-zoom-up-button"
import { InProgressGenerationCard } from "~/routes/($lang).generation._index/components/in-progress-generation-card"
import { ReservedGenerationCard } from "~/routes/($lang).generation._index/components/reserved-generation-card"
import { useGenerationMaintenance } from "~/routes/($lang).generation._index/components/submission-view/generation-notice"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"
import {
  toGenerationSizeInput,
  toTaskSizeType,
} from "~/routes/($lang).generation._index/types/generation-size"
import { toPngParametersText } from "~/routes/($lang).generation._index/utils/png-generation-parameters"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const convertToGeminiImageSize = (sizeType: string) => {
  switch (sizeType) {
    case "SD1_512_512":
      return "SQUARE_512" as const
    case "SDXL_1024_1024":
      return "SQUARE_1024" as const
    case "SDXL_1024_768":
    case "SD1_768_512":
      return "LANDSCAPE" as const
    case "SDXL_768_1024":
    case "SD1_512_768":
      return "PORTRAIT" as const
    default:
      return "SQUARE_768" as const
  }
}

type Props = {
  taskId: string
  taskNanoid: string | null
  isSelected?: boolean
  estimatedSeconds?: number
  rating: number
  isProtected: boolean
  optionButtonSize: number
  isSelectDisabled: boolean
  task:
    | FragmentOf<typeof EditableGenerationResultCardFragment>
    | FragmentOf<typeof EditableGenerationResultCardTaskFragment>
  userToken: string
  onClick?(): void
  onCancel?(): void
  onDelete?(taskId: string): void
  /** 保存期限切れでプランの案内中（画像のダウンロード・拡大を出さない） */
  isImageLocked?: boolean
}

/**
 * 画像生成の編集可能な履歴
 */
export function GenerationTaskEditableCard(props: Props) {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()

  const data = useGenerationQuery()

  const generationMaintenance = useGenerationMaintenance()

  const [isHovered, setIsHovered] = useState(false)

  const [rating, setRating] = useState(props.rating)

  const [_isProtected, _setIsProtected] = useState(props.isProtected)

  const [cancelTask, { loading: isCanceling }] = useMutation(
    cancelImageGenerationTaskMutation,
  )

  const [cancelReservedTask, { loading: isCancelingReservedTask }] =
    useMutation(cancelImageGenerationReservedTaskMutation)

  const [deleteTask, { loading: isDeletedLoading }] = useMutation(
    deleteImageGenerationResultMutation,
  )

  const [createTask, { loading: isRetryingTask }] = useMutation(
    createImageGenerationTaskMutation,
  )

  const [createFluxTask, { loading: isRetryingFluxTask }] = useMutation(
    createFluxImageGenerationTaskMutation,
  )

  const [createGeminiTask, { loading: isRetryingGeminiTask }] = useMutation(
    createGeminiImageGenerationTaskMutation,
  )

  /**
   * 生成タスクをキャンセルする
   * @param taskNanoid
   * @returns
   */
  const onCancelTask = async (taskNanoid: string | null) => {
    if (taskNanoid === null) return
    try {
      await cancelTask({ variables: { input: { nanoid: taskNanoid } } })
      if (props.onCancel) {
        props.onCancel()
      }
      if (typeof window !== "undefined") {
        {
          window.dispatchEvent(new CustomEvent("generation:task-requested"))
          markGenerationRequested()
        }
      }
      toast(t`タスクをキャンセルしました`)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
    }
  }

  /**
   * 生成タスクを削除する
   */
  const onDeleteTask = async () => {
    if (props.taskNanoid === null) {
      toast(t`削除に失敗しました。`)
      return
    }

    try {
      await deleteTask({
        variables: {
          input: {
            nanoid: props.taskNanoid,
          },
        },
      })
      toast(t`削除しました。`)
      if (props.onDelete) {
        props.onDelete(props.taskNanoid)
      }
    } catch (_e) {
      toast(t`削除に失敗しました。`)
    }
  }

  /**
   * 予約生成タスクをキャンセルする
   * @param taskNanoid
   * @returns
   */
  const onCancelReservedTask = async (taskNanoid: string | null) => {
    if (taskNanoid === null) return
    try {
      await cancelReservedTask({ variables: { input: { nanoid: taskNanoid } } })
      if (props.onCancel) {
        props.onCancel()
      }
      if (typeof window !== "undefined") {
        {
          window.dispatchEvent(new CustomEvent("generation:task-requested"))
          markGenerationRequested()
        }
      }
      toast(t`予約タスクをキャンセルしました`)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
    }
  }

  const onRetryTask = async () => {
    if (generationMaintenance.enabled) {
      toast(t`画像生成はメンテナンス中です`)
      return
    }

    if (props.taskNanoid === null) {
      toast(t`リトライ対象が見つかりません。`)
      return
    }

    try {
      const modelName = props.task.model.name
      const isFluxModel =
        modelName === "flux.1 schnell" || modelName === "flux.1 pro"
      const isGeminiModel =
        props.task.model.type === "GEMINI" ||
        props.task.model.type === "SD5" ||
        modelName === "Gemini 2.5" ||
        modelName === "Gemini 3.1"

      if (
        isGeminiModel &&
        props.task.generationType === "IMAGE_TO_IMAGE" &&
        !props.task.t2tImageUrl
      ) {
        toast(t`この履歴は参照画像付きリトライに未対応です。`)
        return
      }

      if (isFluxModel) {
        await createFluxTask({
          variables: {
            input: {
              count: 1,
              prompt: props.task.prompt,
              negativePrompt: props.task.negativePrompt,
              seed: props.task.seed,
              steps: Math.min(30, props.task.steps),
              scale: Math.round(props.task.scale),
              sizeType: props.task
                .sizeType as IntrospectionEnum<"ImageGenerationSizeType">,
              modelName,
              retryFromNanoid: props.taskNanoid,
            },
          },
        })
      } else if (isGeminiModel) {
        await createGeminiTask({
          variables: {
            input: {
              prompt: props.task.prompt,
              size: convertToGeminiImageSize(props.task.sizeType),
              imageUrl: props.task.t2tImageUrl || null,
              model:
                modelName.toLowerCase().includes("3.1") ||
                modelName.toLowerCase().includes("nanobanana2") ||
                modelName.toLowerCase().includes("nano banana 2") ||
                modelName === "GeminiNanoBanana2" ||
                modelName === "gemini-3.1-flash-image-preview"
                  ? "GEMINI_31_FLASH_IMAGE_PREVIEW"
                  : "GEMINI_25_FLASH_IMAGE",
              retryFromNanoid: props.taskNanoid,
            },
          },
        })
      } else {
        await createTask({
          variables: {
            input: {
              // 失敗した依頼と同じ枚数で作り直す
              count: "count" in props.task ? (props.task.count ?? 1) : 1,
              model: modelName,
              vae: props.task.vae ?? "",
              prompt: props.task.prompt,
              negativePrompt: props.task.negativePrompt,
              seed: props.task.seed,
              steps: props.task.steps,
              scale: props.task.scale,
              sampler: props.task.sampler,
              clipSkip: props.task.clipSkip,
              ...toGenerationSizeInput<
                IntrospectionEnum<"ImageGenerationSizeType">
              >(toTaskSizeType(props.task)),
              type: props.task
                .generationType as IntrospectionEnum<"ImageGenerationType">,
              t2tImageUrl: props.task.t2tImageUrl || null,
              t2tMaskImageUrl: props.task.t2tMaskImageUrl || null,
              t2tDenoisingStrengthSize:
                props.task.t2tDenoisingStrengthSize || null,
              t2tInpaintingFillSize: props.task.t2tInpaintingFillSize || null,
              controlNetWeight: props.task.controlNetWeight ?? null,
              controlNetModel: props.task.controlNetModel || null,
              controlNetModule: props.task.controlNetModule || null,
              upscaleSize: props.task.upscaleSize,
              retryFromNanoid: props.taskNanoid,
            },
          },
        })
      }

      toast(t`リトライをリクエストしました`)

      if (typeof window !== "undefined") {
        {
          window.dispatchEvent(new CustomEvent("generation:task-requested"))
          markGenerationRequested()
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`リトライに失敗しました。`))
      } else {
        toast(t`リトライに失敗しました。`)
      }
    }
  }

  /**
   * 履歴画像上に表示されるボタンのサイズ
   * @param size サイズ
   * @returns
   */
  const optionButtonSize = (size: number) => {
    if (size < 3) {
      return 1
    }
    if (size < 5) {
      return 2
    }
    return 3
  }

  if (props.task.status === "RESERVED") {
    return (
      <ReservedGenerationCard
        onClick={props.onClick}
        onCancel={() => onCancelReservedTask(props.task.nanoid)}
        isCanceling={isCanceling}
        taskId={props.taskId}
        setIsHovered={setIsHovered}
      />
    )
  }

  if (
    !props.task.imageUrl &&
    (props.task.status === "PENDING" || props.task.status === "IN_PROGRESS")
  ) {
    return (
      <InProgressGenerationCard
        onCancel={() => onCancelTask(props.taskNanoid)}
        isCanceling={isCanceling}
        inProgressNormalCount={
          data.engineStatus?.normalPredictionGenerationWait ?? 0
        }
        initImageGenerationWaitCount={
          data.userStatus?.imageGenerationWaitCount ?? 0
        }
        imageGenerationWaitCount={
          data.userStatus?.imageGenerationWaitCount ?? 0
        }
        taskNanoid={props.taskNanoid}
        imageCount={"count" in props.task ? (props.task.count ?? 1) : 1}
      />
    )
  }

  if (!props.task.imageUrl && props.task.status === "ERROR") {
    const isRetrying =
      isRetryingTask || isRetryingFluxTask || isRetryingGeminiTask
    // 6 列以上で並べているときは枠が小さい
    const isCompactTile = props.optionButtonSize < 5
    const isGeminiTask =
      props.task.model.type === "GEMINI" || props.task.model.type === "SD5"
    const errorDescription = isGeminiTask
      ? t`コイン消費なしで同じ条件の再リクエストができます。Nano Banana は Google の安全フィルターで止められることがあります。続けて失敗するときはプロンプトの表現を変えてお試しください。`
      : t`画像の生成に失敗しました。コイン消費なしで同じ条件の再リクエストができます。`

    return (
      // 正方形の枠に収める。枠が小さいときは説明を省いて、印とリトライだけにする
      <div className="flex size-full flex-col overflow-hidden rounded-xl border border-destructive/30 bg-card">
        <SelectableCardButton
          onClick={props.onClick}
          isSelected={props.isSelected}
          isDisabled={props.isSelectDisabled}
          className="min-h-0 w-full flex-1 overflow-hidden border-0"
          contentClassName="size-full"
        >
          <div
            className="flex size-full flex-col gap-1 overflow-hidden p-2 text-left"
            title={errorDescription}
          >
            <div className="inline-flex w-fit shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 font-semibold text-[11px] text-destructive">
              {t`生成失敗`}
            </div>
            {!isCompactTile && (
              <p className="line-clamp-4 text-muted-foreground text-xs">
                {errorDescription}
              </p>
            )}
          </div>
        </SelectableCardButton>
        <div className="flex shrink-0 items-center justify-between gap-1 border-t bg-muted/20 p-1.5">
          <Button
            type="button"
            size="sm"
            className="h-7 min-w-0 gap-1 px-2 text-xs"
            onClick={onRetryTask}
            disabled={isRetrying}
            title={t`コイン消費なしで同じ条件で作り直します`}
          >
            <CoinIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {isRetrying
                ? t`リトライ中...`
                : isCompactTile
                  ? "0"
                  : t`0でリトライ`}
            </span>
          </Button>
          {props.isSelectDisabled && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 shrink-0 px-2 text-xs"
              onClick={onDeleteTask}
              disabled={isDeletedLoading}
            >
              {t`削除`}
            </Button>
          )}
        </div>
      </div>
    )
  }

  const originalImageUrl = props.task.imageUrl ?? ""
  // 背景を透過して生成した画像か（履歴で市松模様の上に出す）
  const isTransparentBackground =
    "isTransparentBackground" in props.task &&
    props.task.isTransparentBackground === true
  const originalThumbnailUrl = props.task.thumbnailUrl ?? ""

  const normalizedImageUrl = normalizeGenerativeFileUrl(originalImageUrl)
  const normalizedThumbnailUrl = originalThumbnailUrl
    ? normalizeGenerativeFileUrl(originalThumbnailUrl)
    : originalThumbnailUrl

  return (
    <div
      className="group @container/card relative size-full overflow-hidden rounded bg-muted/40 p-0"
      onMouseEnter={() => {
        setIsHovered(true)
      }}
      onMouseLeave={() => {
        setIsHovered(false)
      }}
    >
      <SelectableCardButton
        onClick={props.onClick}
        isSelected={props.isSelected}
        isDisabled={props.isSelectDisabled}
        className="block h-full w-full overflow-hidden bg-transparent"
        contentClassName="size-full"
      >
        {props.task.imageUrl !== "" &&
        props.task.thumbnailUrl !== "" &&
        props.task.thumbnailUrl !== null ? (
          <GenerationTransparencyFrame
            enabled={isTransparentBackground}
            width={props.task.width ?? 0}
            height={props.task.height ?? 0}
          >
            <GenerationHistoryThumbnail
              originalUrl={normalizedImageUrl}
              // 縦長・横長でも切り取らず、正方形の枠の中に全体を収める。
              // iPad の Safari では height:100% が効かず元の高さではみ出すので、枠いっぱいに絶対配置で敷く
              className={cn(
                `generation-image-${props.taskNanoid}`,
                "absolute inset-0 size-full object-contain",
              )}
              loading="lazy"
              decoding="async"
              src={
                context.config.taskListThumbnailType === "light"
                  ? toResizedImageUrl(normalizedThumbnailUrl, 480)
                  : toResizedImageUrl(normalizedImageUrl, 640)
              }
              data-original={normalizedImageUrl}
              data-original-raw={originalImageUrl}
              data-completed-at={props.task.completedAt ?? undefined}
              data-generation-parameters={toPngParametersText(props.task)}
              data-generative-raw={
                context.config.taskListThumbnailType === "light"
                  ? originalThumbnailUrl
                  : originalImageUrl
              }
              onError={(event) => {
                const img = event.currentTarget
                const raw = img.dataset.generativeRaw
                if (!raw) return
                if (img.dataset.generativeFallback === "true") {
                  return
                }
                img.dataset.generativeFallback = "true"
                img.src = raw

                // If we fell back for display, also prefer raw for download.
                const downloadRaw = img.dataset.originalRaw
                if (downloadRaw) {
                  img.dataset.original = downloadRaw
                }
              }}
              alt={"-"}
            />
          </GenerationTransparencyFrame>
        ) : (
          <Skeleton className="size-full rounded-none" />
        )}
      </SelectableCardButton>
      {/* ダウンロードボタン（PC はカーソルを乗せたとき、スマホは常に表示） */}
      {props.task.imageUrl && !props.isImageLocked && (
        <GenerationTaskDownloadButton
          taskNanoid={props.taskNanoid}
          imageUrl={normalizedImageUrl}
          className="md:opacity-0 md:group-hover:opacity-100"
        />
      )}
      {/* 背景を透過ボタン（元の画像は残り、透過版が新しい履歴になる）。左下は星なので、ダウンロードの右に並べる。カードが狭いと右上の削除と重なるので出さない（詳細・拡大表示・複数選択から使える） */}
      {!props.isImageLocked &&
        props.isSelectDisabled &&
        props.taskNanoid &&
        props.task.imageUrl &&
        props.task.thumbnailUrl &&
        !isTransparentBackground && (
          <GenerationCutoutButton
            variant="overlay"
            nanoids={[props.taskNanoid]}
            className="absolute top-2 left-11 @max-[9rem]/card:hidden md:opacity-0 md:group-hover:opacity-100"
          />
        )}
      {/* 拡大ボタン */}
      {isHovered &&
        !props.isImageLocked &&
        props.task.imageUrl &&
        props.task.thumbnailUrl && (
          <GenerationTaskZoomUpButton
            taskId={props.taskId}
            token={props.userToken}
            size={optionButtonSize(props.optionButtonSize)}
            setIsHovered={setIsHovered}
            imageUrl={originalImageUrl}
            thumbnailUrl={originalThumbnailUrl}
            isTransparentBackground={isTransparentBackground}
            cutoutNanoid={props.taskNanoid || undefined}
          />
        )}
      {/* お気に入りボタン */}
      {(isHovered || rating !== 0) && props.taskNanoid && (
        <GenerationTaskRatingButton
          nowRating={rating}
          taskNanoid={props.taskNanoid}
          size={optionButtonSize(props.optionButtonSize)}
          onRatingChange={(newRating) => {
            setRating(newRating)
          }}
        />
      )}
      {/* 削除ボタン */}
      {isHovered && props.isSelectDisabled && (
        <GenerationTaskDeleteButton
          onDelete={onDeleteTask}
          isDeletedLoading={isDeletedLoading}
        />
      )}
      {/* 保護ボタン */}
      {/* {(isHovered || isProtected) && props.taskNanoid && (
        <GenerationTaskProtectedButton
          isProtected={isProtected}
          taskNanoid={props.taskNanoid}
          size={optionButtonSize(props.optionButtonSize)}
          onProtectedChange={(isProtected) => {
            setIsProtected(isProtected)
          }}
        />
      )} */}
    </div>
  )
}

export const EditableGenerationResultCardFragment = graphql(
  `fragment EditableGenerationResultCard on ImageGenerationResultNode @_unmask {
    id
    nanoid
    status
    imageUrl
    thumbnailUrl
    isTransparentBackground
    completedAt
    estimatedSeconds
    rating
    prompt
    negativePrompt
    scale
    steps
    sampler
    scheduler
    noisePreset
    noiseStrength
    seed
    clipSkip
    sizeType
    width
    height
    generationType
    t2tImageUrl
    t2tMaskImageUrl
    t2tDenoisingStrengthSize
    t2tInpaintingFillSize
    controlNetWeight
    controlNetModule
    controlNetModel
    upscaleSize
    vae
    model {
      id
      name
      type
    }
    ...GenerationResultProtectButton
  }`,
  [GenerationResultProtectButtonFragment],
)

export const EditableGenerationResultCardTaskFragment = graphql(
  `fragment EditableGenerationResultCardTask on ImageGenerationTaskNode @_unmask {
    id
    nanoid
    count
    status
    imageUrl
    thumbnailUrl
    isTransparentBackground
    completedAt
    estimatedSeconds
    rating
    prompt
    negativePrompt
    scale
    steps
    sampler
    scheduler
    noisePreset
    noiseStrength
    seed
    clipSkip
    sizeType
    width
    height
    generationType
    t2tImageUrl
    t2tMaskImageUrl
    t2tDenoisingStrengthSize
    t2tInpaintingFillSize
    controlNetWeight
    controlNetModule
    controlNetModel
    upscaleSize
    vae
    model {
      id
      name
      type
    }
    ...GenerationResultProtectButtonTask
  }`,
  [GenerationResultProtectButtonTaskFragment],
)

const createImageGenerationTaskMutation = graphql(
  `mutation RetryCreateImageGenerationTask($input: CreateImageGenerationTaskInput!) {
    createImageGenerationTask(input: $input) {
      id
    }
  }`,
)

const createFluxImageGenerationTaskMutation = graphql(
  `mutation RetryCreateFluxImageGenerationTask($input: CreateFluxImageGenerationTaskInput!) {
    createFluxImageGenerationTask(input: $input) {
      id
    }
  }`,
)

const createGeminiImageGenerationTaskMutation = graphql(
  `mutation RetryCreateGeminiImageGenerationTask($input: CreateGeminiImageGenerationTaskInput!) {
    createGeminiImageGenerationTask(input: $input) {
      id
    }
  }`,
)

const cancelImageGenerationReservedTaskMutation = graphql(
  `mutation CancelImageGenerationReservedTask($input: CancelImageGenerationReservedTaskInput!) {
    cancelImageGenerationReservedTask(input: $input) {
      ...EditableGenerationResultCardTask
    }
  }`,
  [EditableGenerationResultCardTaskFragment],
)

const cancelImageGenerationTaskMutation = graphql(
  `mutation CancelImageGenerationTask($input: CancelImageGenerationTaskInput!) {
    cancelImageGenerationTask(input: $input) {
      ...EditableGenerationResultCardTask
    }
  }`,
  [EditableGenerationResultCardTaskFragment],
)

const deleteImageGenerationResultMutation = graphql(
  `mutation deleteImageGenerationResult($input: DeleteImageGenerationResultInput!) {
    deleteImageGenerationResult(input: $input) {
      ...EditableGenerationResultCard
    }
  }`,
  [EditableGenerationResultCardFragment],
)
