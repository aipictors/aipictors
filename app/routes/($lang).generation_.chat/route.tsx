import { isApolloError } from "@apollo/client/errors"
import {
  type HeadersFunction,
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { Suspense, useEffect, useState } from "react"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { SidebarProvider } from "~/components/sidebar-provider"
import { config, META } from "~/config"
import { loaderClient } from "~/lib/loader-client"
import {
  GENERATION_MAINTENANCE_KV_KEY,
  readMaintenanceFlag,
  toPublicMaintenanceFlag,
} from "~/lib/maintenance-mode"
import { GenerationConfigProvider } from "~/routes/($lang).generation._index/components/generation-config-provider"
import {
  GenerationQueryContextQuery,
  GenerationQueryProvider,
} from "~/routes/($lang).generation._index/components/generation-query-provider"
import { GenerationStudioFrame } from "~/routes/($lang).generation._index/components/generation-studio-frame"
import {
  GenerationMaintenanceBanner,
  GenerationNoticeProvider,
} from "~/routes/($lang).generation._index/components/submission-view/generation-notice"
import { GenerationChatPage } from "~/routes/($lang).generation_.chat/components/generation-chat-page"
import { createMeta } from "~/utils/create-meta"

/**
 * 対話で作る（AI と話しながら生成する）。生成画面の枠を使わず、会話を広く取る。
 * 生成の設定（モデル・LoRA・枚数など）・生成の処理は生成画面と同じもの（ブラウザに保存した設定を読む）。
 * 従来の生成画面（/generation）は何も変えていない
 */
export const meta: MetaFunction = (props) => {
  // ベータの画面なので検索には出さない
  return createMeta(
    { ...META.GENERATION, isIndex: false },
    undefined,
    props.params.lang,
  )
}

export async function loader(props: LoaderFunctionArgs) {
  try {
    const [result, generationMaintenance] = await Promise.all([
      loaderClient.query({
        query: GenerationQueryContextQuery,
        variables: {},
      }),
      readMaintenanceFlag(
        props.context.cloudflare?.env,
        GENERATION_MAINTENANCE_KV_KEY,
      ),
    ])
    return json(
      {
        // FLUX は提供を終了したので、モデルの一覧に出さない（生成画面と同じ）
        data: {
          ...result.data,
          imageModels: result.data.imageModels.filter(
            (model) => model.type !== "FLUX",
          ),
        },
        generationMaintenance: toPublicMaintenanceFlag(generationMaintenance),
      },
      generationMaintenance.enabled
        ? { headers: { "Cache-Control": "no-store" } }
        : undefined,
    )
  } catch (error) {
    if (error instanceof Error && isApolloError(error)) {
      throw new Response(error.message, { status: 500 })
    }
    if (error instanceof Error) {
      throw new Response(error.message, { status: 500 })
    }
    throw new Response("ERROR", { status: 500 })
  }
}

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  "Cache-Control":
    loaderHeaders.get("Cache-Control") ?? config.cacheControl.short,
})

export function HydrateFallback() {
  return <AppLoadingPage />
}

export default function GenerationChatRoute() {
  const data = useLoaderData<typeof loader>()

  // PC の 3 列・スマホのシートは画面の幅で決まり、設定も localStorage にあるので、ブラウザで開いてから描く
  const [isMounted, setIsMounted] = useState(false)
  useEffect(() => setIsMounted(true), [])
  if (!isMounted) return <AppLoadingPage />

  return (
    <SidebarProvider>
      <GenerationNoticeProvider initialMaintenance={data.generationMaintenance}>
        <GenerationMaintenanceBanner />
        <Suspense fallback={<AppLoadingPage />}>
          <GenerationQueryProvider generationQueryContext={data.data}>
            <GenerationConfigProvider>
              {/* 生成機能の共通の枠（ヘッダー・PC の左メニュー）。スマホの「対話生成 ▾」は会話の上のバーに出す */}
              <GenerationStudioFrame
                current="chat"
                isFullHeight={true}
                hideMobileSwitch={true}
                historyHref="/generation#generation-history"
              >
                <GenerationChatPage />
              </GenerationStudioFrame>
            </GenerationConfigProvider>
          </GenerationQueryProvider>
        </Suspense>
      </GenerationNoticeProvider>
    </SidebarProvider>
  )
}
