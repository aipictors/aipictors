import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { config, META } from "~/config"
import { StylesPage } from "~/routes/($lang)._main.styles._index/components/styles-page"
import { loadStylesPage } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"

export const meta: MetaFunction = (props) =>
  createSensitiveMeta(META.STYLES_SENSITIVE, undefined, props.params.lang)

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export async function loader(props: LoaderFunctionArgs) {
  return loadStylesPage(props, { isSensitive: true })
}

/**
 * R18 の絵柄・テイストでさがす（全年齢の /styles と同じ作り。R18 の作品で集計した作家）
 */
export default function SensitiveStyles() {
  const data = useLoaderData<typeof loader>()
  return <StylesPage data={data} />
}
