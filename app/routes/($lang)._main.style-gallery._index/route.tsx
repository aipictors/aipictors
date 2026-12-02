import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  availableGalleryModels,
  StyleGalleryView,
} from "~/components/style-gallery/style-gallery-view"
import { useStyleText } from "~/components/style-gallery/use-style-text"
import { config } from "~/config"
import { STYLE_GALLERY_IMAGES } from "~/lib/style-presets/style-gallery-images"
import {
  STYLE_PRESETS,
  styleImageUrl,
} from "~/lib/style-presets/style-presets"
import { createCollectionJsonLd } from "~/utils/collection-json-ld"
import { createMeta } from "~/utils/create-meta"
import { Link } from "~/lib/app/locale-router"
import { Button } from "~/components/ui/button"

const firstImage = () => {
  const model = availableGalleryModels()[0]
  const slug = STYLE_PRESETS.find((style) =>
    (STYLE_GALLERY_IMAGES[model?.id ?? ""] ?? []).includes(style.slug),
  )?.slug
  return model && slug ? styleImageUrl(model.id, slug) : null
}

export const meta: MetaFunction = (props) =>
  createMeta(
    {
      title: `AIイラストのスタイル見本ギャラリー ${STYLE_PRESETS.length}種`,
      enTitle: `AI Art Style Gallery: ${STYLE_PRESETS.length} Styles Side by Side`,
      description: `同じ人物・同じ構図で、${STYLE_PRESETS.length}種類のスタイル（セル塗り・水彩・油彩・ピクセルアート・シネマティックなど）を比べられる見本集。気に入ったスタイルは、そのままAipictorsの画像生成で試せます。`,
      enDescription: `Compare ${STYLE_PRESETS.length} art styles on the same character and composition: cel shading, watercolor, oil painting, pixel art, cinematic and more. Try any style instantly in Aipictors image generation.`,
      image: firstImage(),
      isIndex: true,
    },
    undefined,
    props.params.lang,
  )

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export async function loader() {
  return {}
}

/**
 * スタイル見本ギャラリー（同じ被写体・同じ seed でスタイルだけを変えた見本）
 */
export default function StyleGalleryIndexRoute() {
  const { t, i18n } = useLingui()
  const text = useStyleText()
  const models = availableGalleryModels()
  const lang = i18n.locale
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
      <AppJsonLdScript
        jsonLd={createCollectionJsonLd({
          name: t`スタイル見本ギャラリー`,
          path: "/style-gallery",
          lang,
          items: STYLE_PRESETS.map((style) => ({
            name: text.name(style),
            path: `/style-gallery/${style.slug}`,
          })),
          limit: 200,
        })}
      />
      <header className="space-y-2">
        <h1 className="font-bold text-2xl">{t`AIイラストのスタイル見本ギャラリー`}</h1>
        <p className="max-w-3xl text-muted-foreground text-sm leading-6">
          {t`同じ人物・同じ構図・同じ seed で、スタイルだけを変えた見本です。モデルを切り替えると、同じスタイルでも絵柄が変わるのを比べられます。気に入ったスタイルを選ぶと、そのモデルとプロンプトを入れた状態で画像生成を始められます。`}
        </p>
        <Button asChild size="sm" variant="outline">
          <Link to="/generation">{t`画像生成へ`}</Link>
        </Button>
      </header>
      {models.length > 0 ? (
        <StyleGalleryView mode="page" />
      ) : (
        <p className="text-muted-foreground text-sm">{t`準備中です`}</p>
      )}
    </div>
  )
}
