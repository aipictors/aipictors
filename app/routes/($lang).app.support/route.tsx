import { useLingui } from "@lingui/react/macro"
import { config } from "~/config"
import { AppFooter } from "~/routes/($lang).app._index/components/app-footer"

export default function Route() {
  const { t } = useLingui()

  return (
    <>
      <div className="flex min-h-screen justify-center py-8">
        <div>
          <p className="text-center">{t`お問い合わせはこちらまで`}</p>
          <p className="text-center font-bold">aipictors@gmail.com</p>
        </div>
      </div>
      <AppFooter />
    </>
  )
}

export async function loader() {
  return { headers: { "Cache-Control": config.cacheControl.oneDay } }
}
