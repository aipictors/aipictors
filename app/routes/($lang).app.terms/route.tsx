import { useLingui } from "@lingui/react/macro"
import text from "~/assets/flutter/terms.md?raw"
import enText from "~/assets/flutter/terms-en.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { useContentText } from "~/hooks/use-content-text"
import { createMeta } from "~/utils/create-meta"
import { config, META } from "~/config"

/**
 * 利用規約
 */
export default function Route() {
  const t = useContentText()
  const { t: tl } = useLingui()

  return (
    <div className="container-shadcn-ui space-y-8 px-8 py-8">
      <h1 className="font-bold text-2xl">
        {tl({ message: `利用規約`, context: "Terns" })}
      </h1>
      <AppMarkdown isDemotedHeading>{t.pick(text, enText)}</AppMarkdown>
    </div>
  )
}

export async function loader() {
  return { headers: { "Cache-Control": config.cacheControl.oneDay } }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneWeek,
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.TERMS, undefined, props.params.lang)
}
