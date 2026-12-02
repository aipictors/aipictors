import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useParams } from "@remix-run/react"
import { PencilIcon } from "lucide-react"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { useStyleText } from "~/components/style-gallery/use-style-text"
import { Button } from "~/components/ui/button"
import { config } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { STYLE_GALLERY_IMAGES } from "~/lib/style-presets/style-gallery-images"
import {
  buildStyleNegative,
  buildStylePrompt,
  STYLE_CATEGORIES,
  STYLE_GALLERY_MODELS,
  STYLE_GALLERY_SUBJECT,
  STYLE_PRESET_MAP,
  STYLE_PRESETS,
  styleImageUrl,
} from "~/lib/style-presets/style-presets"
import { createCollectionJsonLd } from "~/utils/collection-json-ld"
import { createMeta } from "~/utils/create-meta"

const modelsWithImage = (slug: string) =>
  STYLE_GALLERY_MODELS.filter((model) =>
    (STYLE_GALLERY_IMAGES[model.id] ?? []).includes(slug),
  )

export async function loader(props: LoaderFunctionArgs) {
  const slug = props.params.slug ?? ""
  if (!STYLE_PRESET_MAP[slug]) throw new Response(null, { status: 404 })
  return { slug }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export const meta: MetaFunction<typeof loader> = (props) => {
  const style = STYLE_PRESET_MAP[props.data?.slug ?? ""]
  if (!style) return [{ title: "404" }]
  const model = modelsWithImage(style.slug)[0]
  return createMeta(
    {
      title: `${style.ja}（${style.en}）のAIイラスト見本とプロンプト`,
      enTitle: `${style.en} AI Art Style: Sample and Prompt`,
      description: `${style.descJa}同じ人物で他のスタイルと比べられる見本と、${style.ja}にするためのプロンプト例。ボタン1つでAipictorsの画像生成に反映できます。`,
      enDescription: `${style.descEn} See a sample on the same character as other styles, plus a prompt example. Apply it to Aipictors image generation in one click.`,
      image: model ? styleImageUrl(model.id, style.slug) : null,
      isIndex: true,
    },
    undefined,
    props.params.lang,
  )
}

/**
 * スタイル見本の個別ページ（大きな見本・説明・プロンプト例・「このスタイルで生成」）
 */
export default function StyleGalleryDetailRoute() {
  const { t, i18n } = useLingui()
  const text = useStyleText()
  const params = useParams()
  const style = STYLE_PRESET_MAP[params.slug ?? ""]
  if (!style) return null
  const models = modelsWithImage(style.slug)
  const category = STYLE_CATEGORIES.find((item) => item.id === style.category)
  const related = STYLE_PRESETS.filter(
    (item) => item.category === style.category && item.slug !== style.slug,
  ).slice(0, 8)
  const name = text.name(style)
  const lang = i18n.locale

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-6">
      <AppJsonLdScript
        jsonLd={[
          createCollectionJsonLd({
            name,
            path: `/style-gallery/${style.slug}`,
            lang,
            parents: [{ name: t`スタイル見本ギャラリー`, path: "/style-gallery" }],
            items: related.map((item) => ({
              name: text.name(item),
              path: `/style-gallery/${item.slug}`,
            })),
          })[1],
          {
            "@context": "https://schema.org",
            "@type": "ImageGallery",
            name: `${name} (${text.subName(style)})`,
            description: text.desc(style),
            image: models.map((model) => ({
              "@type": "ImageObject",
              contentUrl: styleImageUrl(model.id, style.slug),
              name: `${name} / ${text.isJa ? model.ja : model.en}`,
              description: text.desc(style),
              creditText: "Aipictors",
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name,
            description: text.desc(style),
            genre: category ? (text.isJa ? category.ja : category.en) : undefined,
            publisher: { "@type": "Organization", name: "Aipictors" },
          },
        ]}
      />
      <nav className="text-muted-foreground text-sm">
        <Link to="/style-gallery" className="hover:underline">
          {t`スタイル見本ギャラリー`}
        </Link>
        {" / "}
        <span>{name}</span>
      </nav>
      <header className="space-y-2">
        <h1 className="font-bold text-2xl">
          {name}
          <span className="ml-2 font-normal text-base text-muted-foreground">
            {text.subName(style)}
          </span>
        </h1>
        <p className="text-muted-foreground leading-7">{text.desc(style)}</p>
        {category && (
          <p className="text-muted-foreground text-xs">
            {t`系統`}: {text.isJa ? category.ja : category.en}
          </p>
        )}
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {models.map((model) => (
          <figure key={model.id} className="space-y-2">
            <img
              src={styleImageUrl(model.id, style.slug)}
              alt={t`${name}スタイルの見本（${text.isJa ? model.ja : model.en}モデル）`}
              width={512}
              height={748}
              className="w-full rounded-lg bg-muted"
            />
            <figcaption className="space-y-2">
              <p className="text-center text-muted-foreground text-xs">
                {text.isJa ? model.ja : model.en}
              </p>
              <Button asChild className="w-full" size="sm">
                <Link
                  to={`/generation?style=${style.slug}&styleModel=${model.id}`}
                >
                  <PencilIcon />
                  {t`このスタイルで生成`}
                </Link>
              </Button>
            </figcaption>
          </figure>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-lg">{t`プロンプト例`}</h2>
        <p className="text-muted-foreground text-sm">
          {t`見本は、次のスタイルのタグと被写体で作っています。被写体の部分を、描きたいものに書き換えて使えます。`}
        </p>
        {models.slice(0, 1).map((model) => (
          <dl key={model.id} className="space-y-2 text-sm">
            <div>
              <dt className="font-medium">{t`プロンプト`}</dt>
              <dd className="mt-1 rounded-md bg-muted p-3 font-mono text-xs leading-5">
                {buildStylePrompt(style, model)}, {STYLE_GALLERY_SUBJECT}
              </dd>
            </div>
            <div>
              <dt className="font-medium">{t`ネガティブプロンプト`}</dt>
              <dd className="mt-1 rounded-md bg-muted p-3 font-mono text-xs leading-5">
                {buildStyleNegative(style, model)}
              </dd>
            </div>
          </dl>
        ))}
      </section>

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-semibold text-lg">{t`同じ系統のスタイル`}</h2>
          <ul className="flex flex-wrap gap-2">
            {related.map((item) => (
              <li key={item.slug}>
                <Link
                  to={`/style-gallery/${item.slug}`}
                  className="inline-block rounded-full border px-3 py-1 text-sm hover:bg-muted"
                >
                  {text.name(item)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
