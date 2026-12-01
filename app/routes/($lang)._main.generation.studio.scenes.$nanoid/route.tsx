import {
  type HeadersFunction,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { config, META } from "~/config"
import { loaderClient } from "~/lib/loader-client"
import {
  type StudioSceneDetail,
  StudioSceneDetailPage,
} from "~/routes/($lang)._main.generation.studio.scenes.$nanoid/components/studio-scene-detail-page"
import { studioSceneQuery } from "~/routes/($lang).generation_.studio/utils/studio-share-queries"
import { createMeta } from "~/utils/create-meta"

export async function loader(props: LoaderFunctionArgs) {
  const nanoid = props.params.nanoid ?? ""
  if (!/^[0-9A-Za-z_-]{1,32}$/.test(nanoid)) {
    throw new Response(null, { status: 404 })
  }
  // 読めないとき（API の障害など）はブラウザで読み直す
  let scene: StudioSceneDetail | null = null
  try {
    const result = await loaderClient.query({
      query: studioSceneQuery,
      variables: { nanoid },
    })
    scene = result.data?.studioScene ?? null
  } catch {
    scene = null
  }
  return json({ nanoid, scene })
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMinute,
})

export const meta: MetaFunction<typeof loader> = (props) => {
  const scene = props.data?.scene ?? null
  if (scene === null) {
    return createMeta(META.STUDIO_SCENES, { url: config.defaultOgpImageUrl }, props.params.lang)
  }
  const isSensitive = scene.rating === "R18" || scene.rating === "R18G"
  return createMeta(
    // R18 はサムネイルを OGP に出さず、検索にも出さない
    { ...META.STUDIO_SCENE, isIndex: META.STUDIO_SCENE.isIndex && !isSensitive },
    {
      title: scene.title,
      description: scene.description || scene.tags.map((tag) => `#${tag}`).join(" "),
      url: !isSensitive && scene.thumbnailUrl ? scene.thumbnailUrl : config.defaultOgpImageUrl,
    },
    props.params.lang,
  )
}

/**
 * 3Dスタジオで公開したシーン・素材の詳細
 */
export default function StudioScene() {
  const data = useLoaderData<typeof loader>()
  return (
    <StudioSceneDetailPage
      key={data.nanoid}
      nanoid={data.nanoid}
      initialScene={data.scene as StudioSceneDetail | null}
    />
  )
}
