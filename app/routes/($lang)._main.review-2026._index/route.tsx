import type { MetaFunction } from "@remix-run/cloudflare"
import { useLingui } from "@lingui/react/macro"
import { useContext, useEffect } from "react"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useNavigate } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) =>
  createMeta(META.YEAR_REVIEW_2026, undefined, props.params.lang)

/**
 * 自分の2026年の振り返りへ（ログインしていなければログインを促す）
 */
export default function Review2026Index() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const navigate = useNavigate()

  useEffect(() => {
    if (auth.isLoading || auth.userId === null) return
    navigate(`/review-2026/${auth.userId}`, { replace: true })
  }, [auth.isLoading, auth.userId, navigate])

  if (!auth.isLoading && auth.isNotLoggedIn) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-24 text-center">
        <p className="font-bold text-lg">{t`2026年の振り返り`}</p>
        <p className="text-muted-foreground text-sm">
          {t`ログインすると、あなたの2026年の振り返りが見られます`}
        </p>
        <LoginDialogButton label={t`ログインしてはじめる`} />
      </div>
    )
  }
  return <AppLoadingPage />
}
