import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { ArrowLeftIcon } from "lucide-react"
import { ClientOnly } from "remix-utils/client-only"
import { Button } from "~/components/ui/button"
import { config, META } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { LoraTrainingShowcase } from "~/routes/($lang)._main.models.train/components/lora-training-showcase"
import { LoraTrainingPage } from "~/routes/($lang)._main.models.train/components/lora-training-page"
import { createMeta } from "~/utils/create-meta"

/**
 * サイトで LoRA を学習する（有料プラン・1 回 450 コイン（定価 500 コインの 10% 引き））。1 日 4 回のまとめ学習で順に学習し、
 * できた LoRA はみんなのモデルに本人のモデルとして登録する（aipictors-api の lib/lora-training）。
 * 公開前は aipictors-api の LORA_TRAINING_USER_IDS の利用者だけが申し込める。どこからもリンクしない
 */
export const meta: MetaFunction = (props) => {
  return createMeta(META.LORA_TRAINING, undefined, props.params.lang)
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

export default function LoraTrainingRoute() {
  const { t } = useLingui()
  return (
    <div className="mx-auto w-full max-w-(--breakpoint-lg) px-3 py-4 md:px-6 md:py-6">
      <div className="mb-6 space-y-2">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 text-muted-foreground"
        >
          <Link to="/models">
            <ArrowLeftIcon className="mr-1 size-4" />
            {t`モデル一覧`}
          </Link>
        </Button>
        <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
          {t`LoRA を学習する`}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t`自分の絵やキャラクターの画像から LoRA を作れます。できた LoRA はみんなのモデルに登録され、すぐ生成に使えます。`}
        </p>
      </div>
      <div className="mb-6">
        <LoraTrainingShowcase />
      </div>
      <ClientOnly fallback={<div className="min-h-[60vh]" />}>
        {() => <LoraTrainingPage />}
      </ClientOnly>
    </div>
  )
}
