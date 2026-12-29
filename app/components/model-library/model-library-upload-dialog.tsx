import { plural } from "@lingui/core/macro"
import { Trans, useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import {
  FileBoxIcon,
  ImageIcon,
  Loader2Icon,
  WandSparklesIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { useModelImageUploader } from "~/components/user-models/use-image-uploader"
import {
  isAuthorshipComplete,
  UserModelAuthorshipFields,
} from "~/components/user-models/user-model-authorship-fields"
import {
  useMyUserModels,
  userModelsQueryKeys,
} from "~/components/user-models/use-user-models"
import { Link } from "~/lib/app/locale-router"
import {
  kindLabel,
  USER_MODEL_KINDS,
  USER_MODEL_RATINGS,
  USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES,
  userModelBaseModelsFor,
  userModelMaxBytes,
  userModelOptionLabel,
} from "~/lib/user-models/constants"
import { formatBytes } from "~/lib/user-models/generation"
import { baseModelSupportsKind } from "~/lib/user-models/lora-compat"
import type {
  UserModelBaseModel,
  UserModelEditableFields,
  UserModelKind,
  UserModelRating,
} from "~/lib/user-models/types"
import {
  readSafetensorsInfo,
  type SafetensorsInfo,
} from "~/lib/user-models/upload-engine"
import { enqueueUserModelUpload } from "~/lib/user-models/upload-queue"
import { cn } from "~/lib/utils"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Props = {
  /**
   * 情報を入力するファイル（null で閉じる）
   */
  file: File | null
  /**
   * 残りのファイル数（複数ドロップしたとき）
   */
  remainingCount: number
  onDone(): void
  onUploaded?(): void
}

type Draft = {
  kind: UserModelKind
  name: string
  baseModel: UserModelBaseModel
  rating: UserModelRating
  triggerWords: string
  isOriginal: boolean | null
  sourceUrl: string | null
  sourceCreator: string | null
}

/**
 * ドロップしたファイルの情報を入れてアップロードを始める（詳しい説明やサンプル画像はあとから編集）
 */
export function ModelLibraryUploadDialog(props: Props) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const [info, setInfo] = useState<SafetensorsInfo | null | "loading">(
    "loading",
  )
  const [draft, setDraft] = useState<Draft>({
    kind: "LORA",
    name: "",
    baseModel: "SDXL",
    rating: "G",
    triggerWords: "",
    isOriginal: null,
    sourceUrl: null,
    sourceCreator: null,
  })

  const uploader = useModelImageUploader()
  // サーバーはサムネイルのないモデルを登録しないので、ここで選んでもらう
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false)
  const thumbnailInputRef = useRef<HTMLInputElement>(null)

  const onSelectThumbnail = async (selected: File | undefined) => {
    if (!selected) return
    setIsUploadingThumbnail(true)
    try {
      setThumbnailUrl(await uploader.upload(selected))
    } catch (error) {
      toast(
        toLocalizedErrorMessage(
          i18n,
          error,
          t`画像のアップロードに失敗しました`,
        ),
      )
    } finally {
      setIsUploadingThumbnail(false)
    }
  }

  useEffect(() => {
    const file = props.file
    if (!file) return
    let isCanceled = false
    setInfo("loading")
    setThumbnailUrl(null)
    readSafetensorsInfo(file).then((result) => {
      if (isCanceled) return
      setInfo(result)
      const kind =
        result?.kind ?? (file.size > 1024 ** 3 ? "CHECKPOINT" : "LORA")
      setDraft({
        kind,
        name: (result?.title ?? file.name.replace(/\.safetensors$/i, "")).slice(
          0,
          80,
        ),
        baseModel: result?.baseModel ?? "SDXL",
        rating: "G",
        triggerWords:
          kind === "LORA" ? (result?.triggerWords ?? []).join(", ") : "",
        isOriginal: null,
        sourceUrl: null,
        sourceCreator: null,
      })
    })
    return () => {
      isCanceled = true
    }
  }, [props.file])

  const file = props.file
  const mine = useMyUserModels()
  const planType = mine.data?.planType
  const maxBytes = userModelMaxBytes(draft.kind, planType)
  const isTooLarge = file !== null && file.size > maxBytes
  const isUnreadable = info === null
  const isLoading = info === "loading"

  const onSubmit = () => {
    if (!file) return
    if (draft.name.trim() === "") {
      toast(t`名前を入力してください`)
      return
    }
    if (!isAuthorshipComplete(draft)) {
      toast(t`作者を選んでください（他の人のモデルは元の URL と作者名も）`)
      return
    }
    if (!thumbnailUrl) {
      toast(t`サムネイルにする画像を選んでください`)
      return
    }
    const fields: UserModelEditableFields = {
      name: draft.name.trim(),
      description: "",
      triggerWords: draft.kind === "LORA" ? draft.triggerWords : "",
      recommendedWeight: 0.8,
      baseModel: draft.baseModel,
      rating: draft.rating,
      tags: [],
      thumbnailUrl,
      sampleImageUrls: [],
      isOriginal: draft.isOriginal,
      sourceUrl: draft.isOriginal ? null : draft.sourceUrl?.trim() || null,
      sourceCreator: draft.isOriginal
        ? null
        : draft.sourceCreator?.trim() || null,
    }
    enqueueUserModelUpload({
      file,
      kind: draft.kind,
      fields,
      onComplete: (job) => {
        queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
        const jobName = job.name
        toast(
          job.deduplicated
            ? t`「${jobName}」は登録済みのファイルでした`
            : t`「${jobName}」をアップロードしました`,
        )
        props.onUploaded?.()
      },
    })
    props.onDone()
  }

  const remainingCount = props.remainingCount
  const kindName = kindLabel(draft.kind)
  const maxSize = formatBytes(maxBytes)
  const subscriberMaxSize = formatBytes(
    USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES,
  )

  return (
    <Dialog
      open={file !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) props.onDone()
      }}
    >
      <DialogContent className="max-w-md gap-5">
        <DialogHeader>
          <DialogTitle>{t`モデルをアップロード`}</DialogTitle>
          <DialogDescription>
            {t`説明やサンプル画像はアップロード後に「編集」から追加できます`}
          </DialogDescription>
        </DialogHeader>

        {file && (
          <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
            <FileBoxIcon className="size-8 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-sm">{file.name}</p>
              <p className="text-muted-foreground text-xs">
                {formatBytes(file.size)}
                {remainingCount > 0 &&
                  t`${plural(remainingCount, { other: `・ほかに ${remainingCount} 件` })}`}
              </p>
            </div>
            {isLoading && (
              <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
            )}
          </div>
        )}

        {isUnreadable ? (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive text-sm">
            {t`safetensors として読み込めませんでした。ファイルが壊れていないか確認してください`}
          </p>
        ) : (
          <div className={cn("grid gap-4", isLoading && "opacity-60")}>
            <div className="grid gap-1.5">
              <Label className="flex items-center justify-between">
                <span>{t`種類`}</span>
                {info !== "loading" && info?.kind && (
                  <span className="flex items-center gap-1 font-normal text-muted-foreground text-xs">
                    <WandSparklesIcon className="size-3" />
                    {t`ファイルから判定`}
                  </span>
                )}
              </Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                {USER_MODEL_KINDS.map((kind) => (
                  <button
                    key={kind.value}
                    type="button"
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        kind: kind.value,
                        // MOSS Image の LoRA・Z-Image のチェックポイントなど、使えない組み合わせは切り替えたらベースモデルを戻す
                        baseModel: baseModelSupportsKind(
                          current.baseModel,
                          kind.value,
                        )
                          ? current.baseModel
                          : "OTHER",
                      }))
                    }
                    className={cn(
                      "rounded-md px-3 py-1.5 font-medium text-sm transition-colors",
                      draft.kind === kind.value
                        ? "bg-background shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {kind.value === "LORA" ? "LoRA" : t`チェックポイント`}
                  </button>
                ))}
              </div>
              {isTooLarge && (
                <p className="text-destructive text-xs">
                  {draft.kind === "CHECKPOINT" &&
                  maxBytes < USER_MODEL_SUBSCRIBER_CHECKPOINT_MAX_BYTES
                    ? t`${kindName} は ${maxSize} までです（サブスクなら ${subscriberMaxSize} まで）`
                    : t`${kindName} は ${maxSize} までです`}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="library-upload-name">{t`名前`}</Label>
              <Input
                id="library-upload-name"
                value={draft.name}
                maxLength={80}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>{t`ベースモデル`}</Label>
                <Select
                  value={draft.baseModel}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      baseModel: value as UserModelBaseModel,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {userModelBaseModelsFor(draft.kind).map((base) => (
                      <SelectItem key={base.value} value={base.value}>
                        {userModelOptionLabel(base.label, i18n)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>{t`年齢区分`}</Label>
                <Select
                  value={draft.rating}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      rating: value as UserModelRating,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {USER_MODEL_RATINGS.map((rating) => (
                      <SelectItem key={rating.value} value={rating.value}>
                        {userModelOptionLabel(rating.label, i18n)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {draft.kind === "LORA" && (
              <div className="grid gap-1.5">
                <Label htmlFor="library-upload-trigger">
                  <Trans>
                    トリガーワード
                    <span className="ml-1.5 font-normal text-muted-foreground text-xs">
                      任意・カンマ区切り
                    </span>
                  </Trans>
                </Label>
                <Input
                  id="library-upload-trigger"
                  value={draft.triggerWords}
                  placeholder={t`例: watercolor, soft lighting`}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      triggerWords: event.target.value,
                    }))
                  }
                />
              </div>
            )}

            <div className="grid gap-1.5">
              <Label>{t`サムネイル`}</Label>
              <div className="flex items-center gap-3">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  {thumbnailUrl ? (
                    <img
                      src={thumbnailUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="size-5 text-muted-foreground" />
                  )}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!uploader.isReady || isUploadingThumbnail}
                  onClick={() => thumbnailInputRef.current?.click()}
                >
                  {isUploadingThumbnail
                    ? t`アップロード中…`
                    : thumbnailUrl
                      ? t`画像を選び直す`
                      : t`画像を選ぶ`}
                </Button>
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(event) => {
                    onSelectThumbnail(event.target.files?.[0])
                    event.target.value = ""
                  }}
                />
              </div>
            </div>

            <UserModelAuthorshipFields
              value={draft}
              onChange={(authorship) =>
                setDraft((current) => ({ ...current, ...authorship }))
              }
            />

            <p className="text-muted-foreground text-xs leading-relaxed">
              <Trans>
                自分が権利を持っている（再配布できる）モデルだけをアップロードしてください。実在の人物を再現するモデルは使えません。
                <Link to="/terms" target="_blank" className="ml-1 underline">
                  利用規約
                </Link>
              </Trans>
            </p>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={props.onDone}>
            {remainingCount > 0 ? t`このファイルはやめる` : t`キャンセル`}
          </Button>
          <Button
            onClick={onSubmit}
            disabled={
              isLoading ||
              isUnreadable ||
              isTooLarge ||
              !draft.name.trim() ||
              !thumbnailUrl ||
              isUploadingThumbnail ||
              !isAuthorshipComplete(draft)
            }
          >
            {t`アップロード`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
