import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { config, META } from "~/config"
import { StudioScenesPage } from "~/routes/($lang)._main.generation.studio.scenes._index/components/studio-scenes-page"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    META.STUDIO_SCENES,
    { url: config.defaultOgpImageUrl },
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

/**
 * みんなの3Dシーン・素材の検索（3Dスタジオで公開したもの）
 */
export default function StudioScenes() {
  return <StudioScenesPage />
}
