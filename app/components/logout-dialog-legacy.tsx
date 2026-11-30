import { useLingui } from "@lingui/react/macro"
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
import { logoutFirebase } from "~/utils/auth-session-backup"
import { resetCookieLoginToken } from "~/utils/reset-cookie-login-token"

type Props = {
  isOpen: boolean
  onClose(): void
  onOpen(): void
}

/**
 * ログアウト・ダイアログ
 */
export function LogoutDialogLegacy(props: Props): React.ReactNode {
  const { t } = useLingui()
  const handleLogout = async () => {
    await logoutFirebase()
    props.onClose()
    resetCookieLoginToken()
    toast(t`ログアウトしました。`)
  }

  return (
    <AlertDialog open={props.isOpen} onOpenChange={props.onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t`本当にログアウトしますか？`}</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogDescription>
          {t`ログアウトすると、再度ログインするまでアップロードやコメントができなくなります。`}
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={props.onClose}>
            {t`やめとく`}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleLogout}
          >{t`はい`}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
