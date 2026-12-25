import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { loadVideoSearch } from "~/components/videos/video-search-loader.server"
import { toVideoSearchMeta } from "~/components/videos/video-search-meta"
import { VideoSearchPage } from "~/components/videos/video-search-page"
import { config } from "~/config"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction<typeof loader> = (props) => {
  return createMeta(toVideoSearchMeta(props.data), undefined, props.params.lang)
}

export async function loader(props: LoaderFunctionArgs) {
  return loadVideoSearch(props.request)
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

/**
 * 動画を探す
 */
export default function Videos() {
  const data = useLoaderData<typeof loader>()

  return <VideoSearchPage data={data} />
}
