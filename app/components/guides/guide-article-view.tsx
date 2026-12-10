import { Trans, useLingui } from "@lingui/react/macro"
import {
  ChevronRightIcon,
  LightbulbIcon,
  ListIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useContext } from "react"
import type { Thing, WithContext } from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  GuideFeatureBlock,
  GuideFeaturesBox,
  GuidePlansBlock,
} from "~/components/guides/guide-features"
import {
  GuideCardLink,
  GuideImage,
  GuideMeta,
} from "~/components/guides/guide-parts"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Button } from "~/components/ui/button"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import {
  findGuideImage,
  toGuideGenerationUrl,
  toGuideImageUrl,
} from "~/lib/guides/guide-showcase"
import type {
  GuideArticleContent,
  GuideBlock,
  GuideCard,
} from "~/lib/guides/guide-types"
import { buildLocalePath } from "~/utils/locale-path"

/** 見出しのアンカー（目次から飛ぶ）。本文は固定なので位置で決める */
const sectionId = (index: number) => `section-${index + 1}`

/** 本文の列の幅（画像の sizes もこれに合わせる） */
const COLUMN_SIZES = "(min-width: 768px) 704px, calc(100vw - 32px)"

function CompareBlock(props: {
  block: Extract<GuideBlock, { type: "compare" }>
}) {
  const { t } = useLingui()
  const { block } = props
  const items = block.items.flatMap((item) => {
    const image = findGuideImage(item.image)
    return image ? [{ ...item, data: image }] : []
  })
  if (items.length === 0) return null
  const columns = items.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
  return (
    <figure className="space-y-3 rounded-2xl border bg-card p-3 md:p-4">
      {block.title && <p className="font-semibold text-sm">{block.title}</p>}
      <ul
        className={`grid grid-cols-2 gap-2 md:gap-3 ${items.length === 4 ? "md:grid-cols-4" : columns}`}
      >
        {items.map((item) => (
          <li key={item.image} className="flex flex-col gap-1.5">
            <GuideImage
              id={item.image}
              alt={item.alt}
              sizes={
                items.length >= 3
                  ? "(min-width: 640px) 230px, 50vw"
                  : "(min-width: 640px) 340px, 50vw"
              }
              className="rounded-xl"
            />
            <span className="font-medium text-xs leading-snug md:text-sm">
              {item.label}
            </span>
            <Link
              to={toGuideGenerationUrl(item.data)}
              rel="nofollow"
              className="mt-auto inline-flex min-h-8 items-center justify-center gap-1 rounded-full border px-2 py-1 text-xs hover:border-foreground/40 hover:bg-muted"
            >
              <WandSparklesIcon className="size-3.5 shrink-0" aria-hidden />
              {t`この呪文で生成する`}
            </Link>
          </li>
        ))}
      </ul>
      {block.caption && (
        <figcaption className="text-muted-foreground text-xs leading-relaxed md:text-sm">
          {block.caption}
        </figcaption>
      )}
      <details className="group text-xs">
        <summary className="inline-flex min-h-6 cursor-pointer items-center text-muted-foreground hover:text-foreground">
          {t`使った呪文とモデルを見る`}
        </summary>
        <dl className="mt-2 space-y-3">
          {items.map((item) => (
            <div key={item.image} className="space-y-1" lang="en">
              <dt className="font-medium" lang={undefined}>
                {item.label}
                <span className="ml-2 font-normal text-muted-foreground">
                  {item.data.model} / seed {item.data.seed}
                </span>
              </dt>
              <dd className="whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-2 font-mono">
                {item.data.prompt}
              </dd>
              {item.data.negativePrompt && (
                <dd className="whitespace-pre-wrap break-words rounded-lg bg-muted/30 p-2 font-mono text-muted-foreground">
                  <span className="mr-1 font-sans font-medium" lang={undefined}>
                    {t`ネガティブ`}:
                  </span>
                  {item.data.negativePrompt}
                </dd>
              )}
            </div>
          ))}
        </dl>
      </details>
    </figure>
  )
}

function ImageBlock(props: { block: Extract<GuideBlock, { type: "image" }> }) {
  const { t } = useLingui()
  const { block } = props
  const image = findGuideImage(block.image)
  if (!image) return null
  return (
    <figure className="space-y-2">
      <GuideImage
        id={block.image}
        alt={block.alt}
        sizes={COLUMN_SIZES}
        className="rounded-2xl"
      />
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground text-xs md:text-sm">
        <span>{block.caption}</span>
        {/* 画面写真（呪文のない画像）には生成のボタンを出さない */}
        {image.prompt !== "" && (
          <Link
            to={toGuideGenerationUrl(image)}
            rel="nofollow"
            className="inline-flex min-h-8 items-center gap-1 rounded-full border px-3 py-1 text-foreground text-xs hover:border-foreground/40 hover:bg-muted"
          >
            <WandSparklesIcon className="size-3.5" aria-hidden />
            {t`この呪文で生成する`}
          </Link>
        )}
      </figcaption>
    </figure>
  )
}

function Block(props: { block: GuideBlock; id?: string }) {
  const { block } = props
  switch (block.type) {
    case "h2":
      return (
        <h2
          id={props.id}
          className="scroll-mt-24 pt-8 font-bold text-xl leading-snug md:text-2xl"
        >
          {block.text}
        </h2>
      )
    case "p":
      return <p className="leading-[1.9]">{block.text}</p>
    case "list": {
      const ListTag = block.ordered ? "ol" : "ul"
      return (
        <ListTag
          className={
            block.ordered
              ? "list-decimal space-y-2 pl-6 leading-relaxed marker:text-muted-foreground"
              : "list-disc space-y-2 pl-6 leading-relaxed marker:text-muted-foreground"
          }
        >
          {block.items.map((item) => (
            <li key={item} className="pl-1">
              {item}
            </li>
          ))}
        </ListTag>
      )
    }
    case "code":
      return (
        <figure className="space-y-1.5">
          {block.caption && (
            <figcaption className="text-muted-foreground text-xs">
              {block.caption}
            </figcaption>
          )}
          <pre
            lang="en"
            className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border bg-muted/50 p-4 font-mono text-[13px] leading-relaxed md:text-sm"
          >
            {block.text}
          </pre>
        </figure>
      )
    case "tip":
      return (
        <p className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-relaxed">
          <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{block.text}</span>
        </p>
      )
    case "links":
      return (
        <div className="space-y-2 rounded-xl border bg-card p-4">
          {block.title && (
            <p className="font-semibold text-sm">{block.title}</p>
          )}
          <ul className="flex flex-wrap gap-2">
            {block.items.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex min-h-8 items-center rounded-full border px-3 py-1.5 text-sm hover:border-foreground/40 hover:bg-muted"
                >
                  {item.label}
                  <ChevronRightIcon className="ml-0.5 size-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )
    case "image":
      return <ImageBlock block={block} />
    case "compare":
      return <CompareBlock block={block} />
    case "feature":
      return <GuideFeatureBlock block={block} />
    case "plans":
      return <GuidePlansBlock />
  }
}

/**
 * 解説記事（/guides/:slug）。本文はその言語の版（なければ英語か日本語。loader が選ぶ）
 */
export function GuideArticleView(props: {
  article: GuideArticleContent
  related: GuideCard[]
  guidesHeading: string
}) {
  const { t } = useLingui()
  const { article } = props
  const authContext = useContext(AuthContext)
  const guidesUrl = `${config.siteURL}${buildLocalePath(article.locale, "/guides")}`
  const url = `${guidesUrl}/${article.slug}`
  const cover = findGuideImage(article.cover)
  const headings = article.blocks.flatMap((block, index) =>
    block.type === "h2" ? [{ index, text: block.text }] : [],
  )
  const jsonLd: Array<WithContext<Thing>> = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.description,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt,
      inLanguage: article.locale,
      mainEntityOfPage: url,
      author: {
        "@type": "Organization",
        name: "Aipictors",
        url: config.siteURL,
      },
      publisher: {
        "@type": "Organization",
        name: "Aipictors",
        url: config.siteURL,
      },
      image: cover
        ? toGuideImageUrl(cover, Math.max(...cover.widths))
        : config.defaultOgpImageUrl,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Aipictors",
          item: config.siteURL,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: props.guidesHeading,
          item: guidesUrl,
        },
        { "@type": "ListItem", position: 3, name: article.title, item: url },
      ],
    },
  ]
  const others = props.related.filter((guide) => guide.slug !== article.slug)

  return (
    <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-6 pb-16">
      <AppJsonLdScript jsonLd={jsonLd} />
      <nav
        data-breadcrumb
        aria-label={t`パンくずリスト`}
        className="flex items-center gap-1 overflow-x-auto whitespace-nowrap text-muted-foreground text-xs"
      >
        <Link to="/" className="hover:text-foreground">
          {t`ホーム`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <Link to="/guides" className="hover:text-foreground">
          {props.guidesHeading}
        </Link>
      </nav>

      <div lang={article.locale} className="flex flex-col gap-6">
        <header className="space-y-3">
          <GuideMeta
            category={article.category}
            readingMinutes={article.readingMinutes}
          />
          <h1 className="text-balance font-bold text-2xl leading-tight tracking-tight md:text-[2rem]">
            {article.title}
          </h1>
          <p className="text-muted-foreground leading-relaxed">
            {article.description}
          </p>
          <p className="text-muted-foreground text-xs">
            <Trans>
              更新日{" "}
              <time dateTime={article.updatedAt}>{article.updatedAt}</time>
            </Trans>
          </p>
        </header>

        {cover && (
          <figure className="aspect-[16/9] overflow-hidden rounded-2xl border bg-muted">
            <GuideImage
              id={article.cover}
              alt={article.coverAlt}
              sizes={COLUMN_SIZES}
              className="h-full"
              priority
            />
          </figure>
        )}

        {headings.length >= 3 && (
          <nav
            aria-label={t`目次`}
            className="rounded-2xl border bg-muted/30 p-4 md:p-5"
          >
            <p className="mb-2 flex items-center gap-2 font-semibold text-sm">
              <ListIcon className="size-4" aria-hidden />
              {t`目次`}
            </p>
            <ol className="grid gap-1 text-sm sm:grid-cols-2 sm:gap-x-6">
              {headings.map((heading, order) => (
                <li key={heading.index}>
                  <a
                    href={`#${sectionId(order)}`}
                    className="flex min-h-7 items-baseline gap-2 py-0.5 text-muted-foreground hover:text-foreground"
                  >
                    <span className="w-5 shrink-0 text-right text-xs tabular-nums">
                      {order + 1}
                    </span>
                    <span>{heading.text}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="flex flex-col gap-5 text-[15px] md:text-base">
          {article.blocks.map((block, index) => {
            const order = headings.findIndex((item) => item.index === index)
            return (
              // 本文は固定の内容で並び替えないので、位置をキーにする
              // biome-ignore lint/suspicious/noArrayIndexKey: 固定の本文
              <Block
                key={index}
                block={block}
                id={order >= 0 ? sectionId(order) : undefined}
              />
            )
          })}
        </article>
      </div>

      <aside className="flex flex-col gap-4 rounded-2xl border bg-card p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="space-y-1">
          <p className="font-semibold">{t`読んだ内容を、生成画面で試してみましょう`}</p>
          <p className="text-muted-foreground text-sm">
            {authContext.isLoggedIn
              ? t`作例の「この呪文で生成する」から、同じモデルと呪文で始められます。`
              : t`Aipictors は無料のアカウントで毎日 AI 画像を生成でき、そのまま投稿もできます。`}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild className="rounded-full">
            <Link to="/generation" rel="nofollow">
              <WandSparklesIcon className="mr-1 size-4" />
              {t`生成してみる`}
            </Link>
          </Button>
          {!authContext.isLoggedIn && !authContext.isLoading && (
            <LoginDialogButton
              variant="outline"
              className="rounded-full"
              label={t`無料で登録・ログイン`}
            />
          )}
        </div>
      </aside>

      {article.slug !== "features" && <GuideFeaturesBox />}

      <section className="space-y-3">
        <h2 className="font-bold text-lg">{t`ほかのガイド`}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {others.map((guide) => (
            <li key={guide.slug}>
              <GuideCardLink
                guide={guide}
                sizes="(min-width: 640px) 340px, calc(100vw - 32px)"
              />
            </li>
          ))}
        </ul>
        <Link
          to="/prompts"
          className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 hover:border-foreground/30"
        >
          <span className="space-y-1">
            <span className="block font-semibold text-sm">
              {t`AIイラストの呪文（プロンプト）まとめ`}
            </span>
            <span className="block text-muted-foreground text-xs">
              {t`キャラクター・タグ・モデルごとに、人気作品の呪文を集計`}
            </span>
          </span>
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </section>
    </div>
  )
}
