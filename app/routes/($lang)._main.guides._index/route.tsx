import { useLingui } from "@lingui/react/macro"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { BookOpenIcon, ChevronRightIcon } from "lucide-react"
import { config, META } from "~/config"
import { Link } from "~/lib/app/locale-router"
import {
  ENGLISH_GUIDE_SLUGS,
  GUIDE_SUMMARIES,
  GUIDES_INDEX_TEXT,
} from "~/lib/guides/guide-summaries"
import { seoHubHeaders } from "~/lib/seo-hubs/seo-hub-route"
import { createMeta } from "~/utils/create-meta"
import {
  DEFAULT_LOCALE,
  INTERNATIONAL_LOCALE,
  toLocaleFromLang,
  usesEnglishContent,
} from "~/lib/i18n/locales"

/**
 * 解説記事の一覧。英語版の記事が 1 本以上あれば、日本語以外の URL は英語の一覧（英語版のある記事だけ）
 * （canonical・hreflang は app/utils/locale-path.ts）
 */
export async function loader(props: LoaderFunctionArgs) {
  const lang: "ja" | "en" =
    usesEnglishContent(props.params.lang) && ENGLISH_GUIDE_SLUGS.length > 0
      ? "en"
      : "ja"
  return { lang }
}

export const headers = seoHubHeaders

export const meta: MetaFunction<typeof loader> = (props) => {
  const lang = props.data?.lang ?? "ja"
  const locale = toLocaleFromLang(props.params.lang)
  const text = GUIDES_INDEX_TEXT[lang]
  return createMeta(
    {
      ...META.TAGS,
      isIndex:
        lang === "en"
          ? locale === INTERNATIONAL_LOCALE
          : locale === DEFAULT_LOCALE,
    },
    {
      title: text.title,
      enTitle: text.title,
      description: text.description,
      enDescription: text.description,
      url: config.defaultOgpImageUrl,
    },
    lang === "en" ? INTERNATIONAL_LOCALE : DEFAULT_LOCALE,
  )
}

export default function GuidesIndexPage() {
  const { t } = useLingui()
  const { lang } = useLoaderData<typeof loader>()
  const isEnglish = lang === "en"
  const guides = GUIDE_SUMMARIES.flatMap((guide) => {
    if (!isEnglish) return [guide]
    return guide.en ? [{ ...guide, ...guide.en }] : []
  })
  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-12"
      lang={lang}
    >
      <nav
        data-breadcrumb
        aria-label={t`パンくずリスト`}
        className="flex items-center gap-1 text-muted-foreground text-xs"
      >
        <Link to="/" className="hover:text-foreground">
          {t`ホーム`}
        </Link>
        <ChevronRightIcon className="size-3" />
        <span className="text-foreground">
          {isEnglish ? GUIDES_INDEX_TEXT.en.heading : t`作り方ガイド`}
        </span>
      </nav>
      <header className="space-y-2">
        <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
          {isEnglish
            ? GUIDES_INDEX_TEXT.en.heading
            : t`AIイラストの作り方ガイド`}
        </h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {isEnglish
            ? GUIDES_INDEX_TEXT.en.description
            : t`呪文（プロンプト）の書き方やモデルの選び方など、AIイラストを作るときに知っておきたいことをまとめました。実際の作品で使われている呪文は、呪文まとめで見られます。`}
        </p>
      </header>
      <ul className="flex flex-col gap-3">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <Link
              to={`/guides/${guide.slug}`}
              className="flex items-start gap-3 rounded-xl border bg-card p-4 hover:border-foreground/40"
            >
              <BookOpenIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <span className="space-y-1">
                <span className="block font-semibold">{guide.title}</span>
                <span className="block text-muted-foreground text-sm">
                  {guide.description}
                </span>
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link
            to="/prompts"
            className="flex items-start gap-3 rounded-xl border bg-card p-4 hover:border-foreground/40"
          >
            <ChevronRightIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <span className="space-y-1">
              <span className="block font-semibold">
                {t`AIイラストの呪文（プロンプト）まとめ`}
              </span>
              <span className="block text-muted-foreground text-sm">
                {t`キャラクター・タグ・モデルごとに、人気作品の呪文を集計しています`}
              </span>
            </span>
          </Link>
        </li>
      </ul>
    </div>
  )
}
