import type {
  HeadersFunction,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { config } from "~/config"
import { StylesPage } from "~/routes/($lang)._main.styles._index/components/styles-page"
import { loadStylesPage } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import { stylesMeta } from "~/routes/($lang)._main.styles._index/utils/styles-meta"

export const meta = stylesMeta

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export async function loader(props: LoaderFunctionArgs) {
  return loadStylesPage(props, { style: props.params.style ?? "" })
}

/**
 * テイスト別の作家（/styles/real など。R18 は /r/styles/real）
 */
export default function StyleCreatorsPage() {
  const data = useLoaderData<typeof loader>()
  return <StylesPage data={data} />
}
