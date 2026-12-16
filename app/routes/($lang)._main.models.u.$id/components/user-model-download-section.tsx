import { useLingui } from "@lingui/react/macro"
import { DownloadIcon, Loader2Icon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { startUserModelDownload } from "~/lib/user-models/client"
import { isSensitiveUserModelRating } from "~/lib/user-models/constants"
import { formatBytes } from "~/lib/user-models/generation"
import type { UserModel } from "~/lib/user-models/types"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Props = {
  model: UserModel
  isOwner: boolean
}

/**
 * ダウンロード（作者が許可したモデルだけ）。ログイン必須、R-18 は R-18 表示のときだけ
 */
export function UserModelDownloadSection(props: Props) {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const isR18Allowed = useR18Allowed()
  const [isStarting, setIsStarting] = useState(false)
  const { model } = props

  if (model.isDownloadAllowed !== true || model.status !== "READY") return null

  const fileName = model.originalFilename || `${model.name}.safetensors`
  const size = formatBytes(model.sizeBytes)
  const count = model.downloadCount ?? 0
  const needsR18 =
    isSensitiveUserModelRating(model.rating) && !isR18Allowed && !props.isOwner

  const onDownload = async () => {
    setIsStarting(true)
    try {
      await startUserModelDownload(model.id, { r18: isR18Allowed })
    } catch (error) {
      toast(
        toLocalizedErrorMessage(
          i18n,
          error,
          t`ダウンロードを開始できませんでした`,
        ),
      )
    } finally {
      // ファイルは別のリクエストで届く。ボタンはすぐ戻して二重押しだけ防ぐ
      setTimeout(() => setIsStarting(false), 1500)
    }
  }

  const button = (
    <Button
      variant="outline"
      size="lg"
      className="h-12 w-full rounded-xl font-bold"
      disabled={isStarting || needsR18 || authContext.isLoading}
      onClick={authContext.isLoggedIn ? onDownload : undefined}
    >
      {isStarting ? (
        <Loader2Icon className="mr-2 size-5 animate-spin" />
      ) : (
        <DownloadIcon className="mr-2 size-5" />
      )}
      {t`ダウンロード`}
    </Button>
  )

  return (
    <section
      aria-label={t`ダウンロード`}
      className="space-y-3 rounded-2xl border p-4"
    >
      <div className="min-w-0">
        <p className="break-all font-medium text-sm">{fileName}</p>
        <p className="mt-0.5 text-muted-foreground text-xs">
          {size}
          {count > 0 && ` ・ ${t`ダウンロード ${count} 回`}`}
        </p>
      </div>
      {authContext.isLoggedIn ? (
        button
      ) : (
        <LoginDialogButton
          description={t`モデルをダウンロードするにはログインしてください`}
          triggerChildren={button}
        />
      )}
      {needsR18 && (
        <p className="text-muted-foreground text-xs">
          {t`R-18 のモデルは、R-18 表示に切り替えてからダウンロードできます`}
        </p>
      )}
      <p className="text-muted-foreground text-xs leading-relaxed">
        {t`利用条件は作者の説明に従ってください。`}
      </p>
    </section>
  )
}
