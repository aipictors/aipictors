import { useLingui } from "@lingui/react/macro"
import text from "~/assets/flutter/privacy.md?raw"
import enText from "~/assets/flutter/privacy-en.md?raw"

import { AppMarkdown } from "~/components/app/app-markdown"
import { config, META } from "~/config"
import { createMeta } from "~/utils/create-meta"
import { useContentText } from "~/hooks/use-content-text"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"

/**
 * プライバシー・ポリシー
 */
export default function Route() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="container-shadcn-ui space-y-8 px-8 py-8">
      <h1 className="font-bold text-2xl">{tl`プライバシー・ポリシー`}</h1>
      <AppMarkdown isDemotedHeading>{t.pick(text, enText)}</AppMarkdown>
    </div>
  )
}

export async function loader() {
  return { headers: { "Cache-Control": config.cacheControl.oneDay } }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMonth,
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.PRIVACY, undefined, props.params.lang)
}
