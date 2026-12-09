import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { useMemo, useState } from "react"
import { AppBreadcrumbScript } from "~/components/app/app-breadcrumb-script"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import {
  createHelpBreadcrumb,
  createHelpFaqJsonLd,
  HelpBreadcrumbNav,
  HelpContactSection,
  HelpFaqItem,
  HelpLegalLinks,
  HelpSearchInput,
  helpSectionPath,
} from "~/routes/($lang)._main.help._index/components/help-parts"
import { HelpQuickFacts } from "~/routes/($lang)._main.help._index/components/help-quick-facts"
import {
  matchesHelpSearch,
  toHelpSearchTokens,
} from "~/routes/($lang)._main.help._index/components/help-search"
import {
  HELP_SECTIONS,
  toHelpSearchTexts,
  toHelpText,
} from "~/routes/($lang)._main.help._index/components/help-sections"

const ALL_FAQS = HELP_SECTIONS.flatMap((section) => section.faqs)

/**
 * よくある質問の一覧（/help/faq）。数字の早見表と、章ごとの質問。検索欄で絞り込む（?q= でも開ける）
 */
export function HelpFaqPage() {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get("q") ?? "")
  const tokens = useMemo(() => toHelpSearchTokens(query), [query])

  const groups = HELP_SECTIONS.map((section) => ({
    section,
    faqs: section.faqs.filter((faq) =>
      matchesHelpSearch(tokens, toHelpSearchTexts(i18n, [faq.q, faq.a])),
    ),
  })).filter((group) => group.faqs.length > 0)
  const matchedCount = groups.reduce((sum, group) => sum + group.faqs.length, 0)

  return (
    <div className="container mx-auto max-w-5xl space-y-8 px-3 py-6 sm:px-6 sm:py-8">
      <AppBreadcrumbScript
        breadcrumb={createHelpBreadcrumb(locale, [
          { name: tl`使い方ガイド`, path: "/help" },
          { name: tl`よくある質問`, path: "/help/faq" },
        ])}
      />
      <AppJsonLdScript jsonLd={createHelpFaqJsonLd(i18n, ALL_FAQS)} />

      <HelpBreadcrumbNav items={[{ label: tl`よくある質問` }]} />

      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="font-bold text-3xl">
            {tl({
              message: `よくある質問`,
              context: "Frequently asked questions",
            })}
          </h1>
          <p className="leading-7">
            {tl`Discord やチャットサポートで多い質問と答えを、章ごとにまとめました。`}
          </p>
        </div>
        <HelpSearchInput
          value={query}
          onChange={setQuery}
          placeholder={tl`質問を検索（例: 解約、コイン 期限、R18）`}
        />
      </header>

      {tokens.length === 0 && (
        <nav aria-label={tl`章へ移動`} className="flex flex-wrap gap-1.5">
          <a
            href="#numbers"
            className="rounded-full border bg-card px-3 py-1 text-sm hover:bg-muted"
          >
            {tl`🔢 数字の早見表`}
          </a>
          {groups.map(({ section }) => (
            <a
              key={section.id}
              href={`#faq-${section.id}`}
              className="rounded-full border bg-card px-3 py-1 text-sm hover:bg-muted"
            >
              {section.emoji} {toHelpText(i18n, section.title)}
            </a>
          ))}
        </nav>
      )}

      {tokens.length === 0 && <HelpQuickFacts />}

      {tokens.length > 0 && (
        <p aria-live="polite" className="text-muted-foreground text-sm">
          {matchedCount > 0
            ? tl`${matchedCount} 件の質問`
            : tl`見つかりませんでした。言葉を短くするか、下の「困ったときは」から聞いてください。`}
        </p>
      )}

      {groups.map(({ section, faqs }) => (
        <section
          key={section.id}
          id={`faq-${section.id}`}
          aria-labelledby={`faq-${section.id}-title`}
          className="scroll-mt-20 space-y-3"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2
              id={`faq-${section.id}-title`}
              className="flex items-center gap-2 font-bold text-xl"
            >
              <span aria-hidden>{section.emoji}</span>
              {toHelpText(i18n, section.title)}
            </h2>
            <Link
              to={helpSectionPath(section)}
              className="inline-flex min-h-6 items-center text-orange-600 text-sm hover:underline dark:text-orange-300"
            >
              {tl`章を読む`} →
            </Link>
          </div>
          <div className="divide-y rounded-2xl border bg-card">
            {faqs.map((faq) => (
              <HelpFaqItem
                key={faq.q.message}
                faq={faq}
                isOpen={tokens.length > 0}
              />
            ))}
          </div>
        </section>
      ))}

      <HelpContactSection />

      <HelpLegalLinks />
    </div>
  )
}
