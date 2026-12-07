import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { loadAlbumsIndex } from "~/components/album/albums-index-loader.server"
import { AlbumsIndexPage } from "~/components/album/albums-index-page"
import { config } from "~/config"
import { createMeta } from "~/utils/create-meta"

export async function loader(props: LoaderFunctionArgs) {
  return loadAlbumsIndex(props.request)
}

// いいね数が古いまま残らないよう短めにキャッシュする
export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: msg({ message: "シリーズ一覧", context: "meta" }),
      description: msg({
        message: "すべてのユーザのシリーズを閲覧できます",
        context: "meta",
      }),
    },
    undefined,
    props.params.lang,
  )
}

/**
 * シリーズの一覧（R18 の /r/albums と同じ作り）
 */
export default function AlbumsIndex() {
  const data = useLoaderData<typeof loader>()

  return <AlbumsIndexPage data={data} />
}
