import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { AppMobileTabBar } from "~/components/app/app-mobile-tab-bar"
import { SidebarProvider } from "~/components/sidebar-provider"
import { META } from "~/config"
import { GenerationStudioFrame } from "~/routes/($lang).generation._index/components/generation-studio-frame"
import { VideoGenerationSeoSection } from "~/routes/($lang).video-generation._index/components/video-generation-seo-section"
import { VideoGenerationPage } from "~/routes/($lang).video-generation._index/components/video-generation-page"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.VIDEO_GENERATION, undefined, props.params.lang)
}

// ログイン状態ごとの画面なので拠点にキャッシュさせない
export const headers: HeadersFunction = () => ({
  "Cache-Control": "no-store",
})

/**
 * 動画生成
 */
export default function VideoGenerationRoute() {
  return (
    <SidebarProvider>
      {/* 生成機能の共通の枠（ヘッダー・PC の左メニュー・スマホの切り替え）。マイプロジェクト = ストーリーの作品一覧 */}
      <GenerationStudioFrame
        current="video"
        projectsTo="/video-generation?mode=story#studio-projects"
      >
        <div className="container max-w-none px-4">
          <VideoGenerationPage />
          <VideoGenerationSeoSection />
        </div>
      </GenerationStudioFrame>
      <AppMobileTabBar />
    </SidebarProvider>
  )
}
