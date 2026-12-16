import { useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"
import { useState } from "react"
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
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import {
  isAuthorshipComplete,
  UserModelAuthorshipFields,
} from "~/components/user-models/user-model-authorship-fields"
import {
  isDownloadConsentComplete,
  UserModelDownloadFields,
} from "~/components/user-models/user-model-download-fields"
import { UserModelMetadataFields } from "~/components/user-models/user-model-metadata-fields"
import { UserModelVersionFields } from "~/components/user-models/user-model-version-fields"
import { updateUserModel } from "~/lib/user-models/client"
import type {
  UserModel,
  UserModelEditableFields,
} from "~/lib/user-models/types"
import {
  isValidVersionName,
  MAX_VERSION_NAME_LENGTH,
} from "~/lib/user-models/versions"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Props = {
  model: UserModel
  isOpen: boolean
  onOpenChange(isOpen: boolean): void
  onUpdated?(model: UserModel): void
}

const toEditable = (model: UserModel): UserModelEditableFields => ({
  name: model.name,
  description: model.description,
  triggerWords: model.triggerWords,
  recommendedWeight: model.recommendedWeight,
  baseModel: model.baseModel,
  rating: model.rating,
  tags: model.tags,
  thumbnailUrl: model.thumbnailUrl,
  sampleImageUrls: model.sampleImageUrls,
  recommendedSettings: model.recommendedSettings ?? null,
  isOriginal: model.sourceEditable
    ? (model.isOriginal ?? (model.sourceUrl ? false : null))
    : null,
  sourceUrl: model.sourceEditable ? (model.sourceUrl ?? "") : null,
  sourceCreator: model.sourceEditable ? (model.sourceCreator ?? "") : null,
  isDownloadAllowed: model.isDownloadAllowed === true,
  downloadConsent: false,
  versionName: model.versionName ?? "",
})

/**
 * ダウンロードを許可できるか。出典を編集できるモデルは、ここで選んでいる作者の申告で決まる
 */
const isDownloadEligible = (
  model: UserModel,
  value: UserModelEditableFields,
) =>
  model.sourceEditable
    ? value.isOriginal === true ||
      (model.downloadEligible === true && value.isOriginal !== false)
    : model.downloadEligible === true

/**
 * モデル情報の編集（作者のみ）
 */
export function UserModelEditDialog(props: Props) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const [value, setValue] = useState<UserModelEditableFields>(() =>
    toEditable(props.model),
  )
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const onSave = async () => {
    if (value.name.trim() === "") {
      toast(t`名前を入力してください`)
      return
    }
    if (value.isOriginal === false && !isAuthorshipComplete(value)) {
      toast(t`元のモデルの URL と作者名を入力してください`)
      return
    }
    const downloadEligible = isDownloadEligible(props.model, value)
    const alreadyAllowed = props.model.isDownloadAllowed === true
    if (!isDownloadConsentComplete(value, downloadEligible, alreadyAllowed)) {
      toast(
        t`ダウンロードを許可するには、モデルの権利についての確認にチェックしてください`,
      )
      return
    }
    setIsSaving(true)
    try {
      const isGrouped = Boolean(props.model.versionGroupId)
      if (isGrouped && !isValidVersionName(value.versionName ?? "")) {
        toast(
          t`バージョン名を入力してください（${MAX_VERSION_NAME_LENGTH}文字まで）`,
        )
        setIsSaving(false)
        return
      }
      const updated = await updateUserModel(props.model.id, {
        ...value,
        versionName: isGrouped ? value.versionName?.trim() : undefined,
        isDownloadAllowed: downloadEligible && value.isDownloadAllowed === true,
        name: value.name.trim(),
        sourceUrl: value.isOriginal ? null : value.sourceUrl?.trim() || null,
        sourceCreator: value.isOriginal
          ? null
          : value.sourceCreator?.trim() || null,
      })
      queryClient.setQueryData(
        userModelsQueryKeys.detail(props.model.id),
        updated,
      )
      queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
      props.onUpdated?.(updated)
      toast(t`モデル情報を更新しました`)
      props.onOpenChange(false)
    } catch (error) {
      toast(toLocalizedErrorMessage(i18n, error, t`更新に失敗しました`))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={props.isOpen}
      onOpenChange={(isOpen) => {
        if (isOpen) setValue(toEditable(props.model))
        props.onOpenChange(isOpen)
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b p-5">
          <DialogTitle>{t`モデル情報を編集`}</DialogTitle>
          <DialogDescription>
            {t`ファイル以外の情報はいつでも変更できます`}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {props.model.sourceEditable && (
            <div className="mb-6">
              <UserModelAuthorshipFields
                value={value}
                onChange={(authorship) => setValue({ ...value, ...authorship })}
              />
            </div>
          )}
          <div className="mb-6">
            <UserModelDownloadFields
              value={value}
              onChange={(download) => setValue({ ...value, ...download })}
              eligible={isDownloadEligible(props.model, value)}
              alreadyAllowed={props.model.isDownloadAllowed === true}
            />
          </div>
          <div className="mb-6">
            <UserModelVersionFields
              model={props.model}
              versionName={value.versionName ?? ""}
              onVersionNameChange={(versionName) =>
                setValue({ ...value, versionName })
              }
              onChanged={(model) => {
                props.onUpdated?.(model)
                props.onOpenChange(false)
              }}
            />
          </div>
          <UserModelMetadataFields
            kind={props.model.kind}
            value={value}
            minRating={props.model.minRating}
            onChange={setValue}
            onUploadingChange={setIsUploadingImage}
          />
        </div>
        <DialogFooter className="gap-2 border-t p-4">
          <Button variant="ghost" onClick={() => props.onOpenChange(false)}>
            {t`キャンセル`}
          </Button>
          <Button onClick={onSave} disabled={isSaving || isUploadingImage}>
            {isSaving && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t`保存`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
