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
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"

export const meta: MetaFunction<typeof loader> = (props) => {
  return createSensitiveMeta(
    toVideoSearchMeta(props.data, { isSensitive: true }),
    undefined,
    props.params.lang,
  )
}

export async function loader(props: LoaderFunctionArgs) {
  return loadVideoSearch(props.request, { isSensitive: true })
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

/**
 * R18 の動画を探す（全年齢の /videos と同じ作り）
 */
export default function SensitiveVideos() {
  const data = useLoaderData<typeof loader>()

  return <VideoSearchPage data={data} />
}
