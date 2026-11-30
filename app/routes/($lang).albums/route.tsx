import { useLingui } from "@lingui/react/macro"
import { AppCommonLayout } from "~/components/app/app-common-layout"
import type { MetaFunction } from "@remix-run/cloudflare"
import { Outlet } from "@remix-run/react"

export const meta: MetaFunction = () => {
  return [{ title: "-" }]
}

export default function AlbumsLayout() {
  const { t } = useLingui()
  return <AppCommonLayout title={t`シリーズ`} outlet={<Outlet />} />
}
