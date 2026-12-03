import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { AppMobileTabBar } from "~/components/app/app-mobile-tab-bar"
import { SidebarProvider } from "~/components/sidebar-provider"
import { META } from "~/config"
import HomeHeader from "~/routes/($lang)._main._index/components/home-header"
import { VideoGenerationPage } from "~/routes/($lang).video-generation._index/components/video-generation-page"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    { ...META.VIDEO_GENERATION, isIndex: false },
    undefined,
    props.params.lang,
  )
}

// ログイン状態ごとの画面なので拠点にキャッシュさせない
export const headers: HeadersFunction = () => ({
  "Cache-Control": "no-store",
})

/**
 * 動画生成
 */
export default function VideoGenerationRoute() {
  const { t } = useLingui()

  return (
    <SidebarProvider>
      <HomeHeader
        alwaysShowTitle={true}
        showPcSheetMenu={true}
        title={t`Aipictors動画生成`}
      />
      <div className="container max-w-none px-4">
        <VideoGenerationPage />
      </div>
      <AppMobileTabBar />
    </SidebarProvider>
  )
}
