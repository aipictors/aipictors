import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { loadAlbumsIndex } from "~/components/album/albums-index-loader.server"
import { AlbumsIndexPage } from "~/components/album/albums-index-page"
import { config, META } from "~/config"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"

export async function loader(props: LoaderFunctionArgs) {
  return loadAlbumsIndex(props.request, { isSensitive: true })
}

// いいね数が古いまま残らないよう短めにキャッシュする（全年齢の /albums と同じ）
export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

export const meta: MetaFunction = (props) => {
  return createSensitiveMeta(
    META.SENSITIVE_ALBUMS,
    undefined,
    props.params.lang,
  )
}

/**
 * R18 のシリーズの一覧（全年齢の /albums と同じ作り。検索・フォロー中・お気に入り・小説/コラム・タグ・並び順・おすすめ）
 */
export default function SensitiveAlbumsIndex() {
  const data = useLoaderData<typeof loader>()

  return <AlbumsIndexPage data={data} />
}
