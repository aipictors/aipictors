import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { LogInIcon } from "lucide-react"
import { LoginDialogButton } from "~/components/login-dialog-button"

/**
 * 未ログインで設定のページを開いたとき。
 * Discord などのアプリ内ブラウザは普段のブラウザとログイン状態が別なので、ここに来ることが多い
 */
export function SettingsLoginPrompt() {
  const { t } = useLingui()
  const location = useLocation()
  const isDiscordPage = location.pathname.includes("/settings/discord")

  return (
    <div className="mx-auto w-full max-w-md space-y-4 py-16 text-center">
      <LogInIcon className="mx-auto size-10 text-muted-foreground" />
      <h1 className="font-bold text-xl">
        {t`このページを開くにはログインしてください`}
      </h1>
      {isDiscordPage && (
        <p className="text-muted-foreground text-sm leading-6">
          {t`ログインして Discord と連携すると、サーバーの名前の横にレベルや実績のバッジが表示されます。`}
        </p>
      )}
      <div className="mx-auto max-w-xs">
        <LoginDialogButton label={t`ログイン`} isWidthFull={true} />
      </div>
      <p className="text-muted-foreground text-xs leading-5">
        {t`アプリ内ブラウザでログインできないときは、Safari や Chrome でこのページを開いてください。`}
      </p>
    </div>
  )
}
