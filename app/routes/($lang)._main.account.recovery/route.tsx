import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { config, META } from "~/config"
import { LoginCard } from "~/components/login-card"
import { AccountRecovery } from "~/routes/($lang)._main.account.recovery/components/account-recovery"
import { createMeta } from "~/utils/create-meta"
import { useLingui } from "@lingui/react/macro"

export const meta: MetaFunction = (props) => {
  return createMeta(META.ACCOUNT_RECOVERY, undefined, props.params.lang)
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

/**
 * アカウントの復旧（別のログイン方法で新しいアカウントができて、元のアカウントに入れなくなった人向け）
 */
export default function AccountRecoveryPage() {
  const { t } = useLingui()

  return (
    <div className="container flex justify-center px-3 py-4 md:py-8">
      <LoginCard
        title={t`元のアカウントに戻る`}
        line={t`作品が消えたように見えるときは、別のアカウントに入っているだけかもしれません`}
      >
        <AccountRecovery />
      </LoginCard>
    </div>
  )
}
