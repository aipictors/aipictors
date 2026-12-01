import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { config, META } from "~/config"
import { StylesPage } from "~/routes/($lang)._main.styles._index/components/styles-page"
import { loadStylesPage } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.STYLES, undefined, props.params.lang)
}

// 並びは日替わり・集計は 3 時間ごとなので、拠点で 2 分使い回す
export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export async function loader(props: LoaderFunctionArgs) {
  return loadStylesPage(props)
}

/**
 * 絵柄・テイストでさがす（R18 は /r/styles）
 */
export default function Styles() {
  const data = useLoaderData<typeof loader>()
  return <StylesPage data={data} />
}
