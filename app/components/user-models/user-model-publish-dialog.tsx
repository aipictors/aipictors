import { Trans, useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import { publishUserModel } from "~/lib/user-models/client"
import type { UserModel } from "~/lib/user-models/types"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Props = {
  model: Pick<UserModel, "id" | "name">
  isOpen: boolean
  onOpenChange(isOpen: boolean): void
}

/**
 * 非公開のモデルを公開にする確認（作者のみ）。公開したあとは非公開に戻せない
 */
export function UserModelPublishDialog(props: Props) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const [isPublishing, setIsPublishing] = useState(false)

  const onPublish = async () => {
    setIsPublishing(true)
    try {
      const updated = await publishUserModel(props.model.id)
      queryClient.setQueryData(
        userModelsQueryKeys.detail(props.model.id),
        updated,
      )
      queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
      toast(t`モデルを公開しました`)
      props.onOpenChange(false)
    } catch (error) {
      toast(toLocalizedErrorMessage(i18n, error, t`公開に失敗しました`))
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <AlertDialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            <Trans>「{props.model.name}」を公開しますか？</Trans>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t`公開すると「みんなのモデル」に表示され、全員が生成に使えるようになります。公開したあとは非公開に戻せません。`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPublishing}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault()
              void onPublish()
            }}
            disabled={isPublishing}
          >
            {isPublishing ? t`公開中…` : t`公開する`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
