import { useLingui } from "@lingui/react/macro"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { ChevronRightIcon } from "lucide-react"
import { GuideCardLink } from "~/components/guides/guide-parts"
import { config, META } from "~/config"
import { Link } from "~/lib/app/locale-router"
import {
  getGuidesIndexText,
  listGuideCards,
} from "~/lib/guides/guide-content"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { seoHubHeaders } from "~/lib/seo-hubs/seo-hub-route"
import { createMeta } from "~/utils/create-meta"

/**
 * 解説記事の一覧。記事ごとにその言語の版（なければ英語か日本語）を出す
 * （canonical・hreflang は app/utils/locale-path.ts）
 */
export async function loader(props: LoaderFunctionArgs) {
  const locale = toLocaleFromLang(props.params.lang)
  return {
    text: getGuidesIndexText(locale),
    guides: listGuideCards(locale),
  }
}

export const headers = seoHubHeaders

export const meta: MetaFunction<typeof loader> = (props) => {
  const text = props.data?.text
  if (!text) return []
  const locale = toLocaleFromLang(props.params.lang)
  return createMeta(
    { ...META.TAGS, isIndex: text.locale === locale },
    {
      title: text.title,
      enTitle: text.title,
      description: text.description,
      enDescription: text.description,
      url: config.defaultOgpImageUrl,
    },
    text.locale,
  )
}

export default function GuidesIndexPage() {
  const { t } = useLingui()
  const { text, guides } = useLoaderData<typeof loader>()
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-16">
      <nav
        data-breadcrumb
        aria-label={t`パンくずリスト`}
        className="flex items-center gap-1 text-muted-foreground text-xs"
      >
        <Link to="/" className="hover:text-foreground">
          {t`ホーム`}
        </Link>
        <ChevronRightIcon className="size-3" />
        <span className="text-foreground">{text.heading}</span>
      </nav>
      <header className="max-w-3xl space-y-2" lang={text.locale}>
        <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
          {text.heading}
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          {text.description}
        </p>
      </header>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <GuideCardLink
              guide={guide}
              sizes="(min-width: 1024px) 320px, (min-width: 640px) 50vw, calc(100vw - 32px)"
            />
          </li>
        ))}
      </ul>
      <Link
        to="/prompts"
        className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 hover:border-foreground/30"
      >
        <span className="space-y-1">
          <span className="block font-semibold">
            {t`AIイラストの呪文（プロンプト）まとめ`}
          </span>
          <span className="block text-muted-foreground text-sm">
            {t`キャラクター・タグ・モデルごとに、人気作品の呪文を集計しています`}
          </span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </div>
  )
}
