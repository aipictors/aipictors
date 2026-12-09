import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  ChevronRightIcon,
  HistoryIcon,
  MessageCircleQuestionIcon,
  TableIcon,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { AppBreadcrumbScript } from "~/components/app/app-breadcrumb-script"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { RATING_BADGE_COLORS } from "~/components/rating-illustrations"
import { useLocale } from "~/hooks/use-locale"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { HELP_RECENT_CHANGES } from "~/routes/($lang)._main.help._index/components/help-guide-meta"
import {
  createHelpBreadcrumb,
  createHelpFaqJsonLd,
  HelpContactSection,
  HelpFaqItem,
  HelpLegalLinks,
  HelpSearchInput,
  helpSectionPath,
} from "~/routes/($lang)._main.help._index/components/help-parts"
import {
  matchesHelpSearch,
  toHelpSearchTokens,
} from "~/routes/($lang)._main.help._index/components/help-search"
import {
  HELP_GROUPS,
  HELP_SECTIONS,
  type HelpSection,
  LEGACY_TAB_TO_SECTION,
  TOP_HELP_FAQS,
  toHelpSearchTexts,
  toHelpText,
} from "~/routes/($lang)._main.help._index/components/help-sections"

/** 検索結果に出す件数の上限（多すぎると探しにくいので、続きは全 FAQ のページで） */
const MAX_FAQ_RESULTS = 12

const sectionSearchTexts = (i18n: I18n, section: HelpSection) =>
  toHelpSearchTexts(i18n, [
    section.title,
    section.summary,
    section.lead,
    ...section.points,
  ])

/**
 * 使い方ガイドの入口（/help）。検索・章のカード・よくある質問の上位・最近の変更・困ったとき・規約へのリンク
 * 4 コマの絵は章のページだけで読む（入口は軽くする）
 */
export function HelpArticle() {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const tokens = useMemo(() => toHelpSearchTokens(query), [query])

  // 以前の 1 ページ版の見出しへのリンク（/help#coins など）は章のページへ
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.slice(1))
    const id = hash ? LEGACY_TAB_TO_SECTION[hash] : undefined
    if (!id) return
    navigate(id === "faq" ? "/help/faq" : `/help/${id}`, { replace: true })
  }, [navigate])

  const matchedSections = tokens.length
    ? HELP_SECTIONS.filter((section) =>
        matchesHelpSearch(tokens, sectionSearchTexts(i18n, section)),
      )
    : []
  // 年齢区分ガイドは章ではない別のページなので、検索で当たったときは先頭に出す
  const isRatingsGuideMatched =
    tokens.length > 0 &&
    matchesHelpSearch(tokens, [
      ...toHelpSearchTexts(i18n, [RATINGS_GUIDE_TITLE, RATINGS_GUIDE_SUMMARY]),
      "R15 R18 R18G R-15 R-18 R-18G 年齢 区分 制限 レーティング rating age",
    ])
  const matchedFaqs = tokens.length
    ? HELP_SECTIONS.flatMap((section) =>
        section.faqs.map((faq) => ({ faq, section })),
      ).filter(({ faq }) =>
        matchesHelpSearch(tokens, toHelpSearchTexts(i18n, [faq.q, faq.a])),
      )
    : []

  return (
    <div className="container mx-auto max-w-5xl space-y-8 px-3 py-6 sm:px-6 sm:py-8">
      <AppBreadcrumbScript
        breadcrumb={createHelpBreadcrumb(locale, [
          { name: tl`使い方ガイド`, path: "/help" },
        ])}
      />
      <AppJsonLdScript jsonLd={createHelpFaqJsonLd(i18n, TOP_HELP_FAQS)} />

      {/* 見出しと検索 */}
      <header className="space-y-4 rounded-3xl bg-linear-to-br from-orange-100 via-pink-100 to-sky-100 p-5 sm:p-8 dark:from-orange-950 dark:via-pink-950 dark:to-sky-950">
        <div className="space-y-2">
          <h1 className="font-bold text-3xl leading-tight sm:text-4xl">
            {tl`Aipictors 使い方ガイド`}
          </h1>
          <p className="text-base leading-7">
            {tl`投稿・AI 画像生成・コインと推し・クリエイター報酬・有料リクエスト・プランまで。章ごとにぴくたーちゃんの 4 コマで解説しています。`}
          </p>
        </div>
        <HelpSearchInput value={query} onChange={setQuery} />
      </header>

      {tokens.length > 0 ? (
        <section aria-live="polite" className="space-y-4">
          <h2 className="font-bold text-xl">
            {tl({
              message: `「${query.trim()}」の検索結果`,
              context: "Results for “{0}”",
            })}
          </h2>
          {isRatingsGuideMatched && <HelpRatingsGuideCard />}
          {!isRatingsGuideMatched &&
            matchedSections.length === 0 &&
            matchedFaqs.length === 0 && (
              <p className="rounded-2xl border bg-card p-4 text-sm leading-6">
                {tl`見つかりませんでした。言葉を短くするか、下の「困ったときは」から聞いてください。`}
              </p>
            )}
          {matchedSections.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {matchedSections.map((section) => (
                <li key={section.id}>
                  <HelpSectionCard section={section} />
                </li>
              ))}
            </ul>
          )}
          {matchedFaqs.length > 0 && (
            <div className="divide-y rounded-2xl border bg-card">
              {matchedFaqs.slice(0, MAX_FAQ_RESULTS).map(({ faq, section }) => (
                <HelpFaqItem key={faq.q.message} faq={faq} section={section} />
              ))}
            </div>
          )}
          {matchedFaqs.length > MAX_FAQ_RESULTS && (
            <Link
              to={`/help/faq?q=${encodeURIComponent(query.trim())}`}
              className="inline-flex min-h-6 items-center text-orange-600 text-sm hover:underline dark:text-orange-300"
            >
              {tl`ほかに ${matchedFaqs.length - MAX_FAQ_RESULTS} 件の質問`} →
            </Link>
          )}
        </section>
      ) : (
        <>
          {/* 投稿の前に読んでほしいので、章のカードより上に置く */}
          <HelpRatingsGuideCard />

          {/* 章のカード */}
          <nav aria-label={tl`目次`} className="space-y-5">
            {HELP_GROUPS.map((group) => (
              <section key={group.id} className="space-y-2">
                <h2 className="font-semibold text-muted-foreground text-sm">
                  {i18n._(group.label)}
                </h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {HELP_SECTIONS.filter(
                    (section) => section.group === group.id,
                  ).map((section) => (
                    <li key={section.id}>
                      <HelpSectionCard section={section} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>

          {/* よくある質問の上位 */}
          <section aria-labelledby="help-top-faq" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2
                id="help-top-faq"
                className="flex items-center gap-2 font-bold text-2xl"
              >
                <MessageCircleQuestionIcon
                  aria-hidden
                  className="size-6 text-orange-500"
                />
                {tl({ message: "よくある質問", context: "Top questions" })}
              </h2>
              <Link
                to="/help/faq"
                className="inline-flex min-h-6 items-center text-orange-600 text-sm hover:underline dark:text-orange-300"
              >
                {tl`すべての質問を見る`} →
              </Link>
            </div>
            <div className="divide-y rounded-2xl border bg-card">
              {TOP_HELP_FAQS.map((faq) => (
                <HelpFaqItem
                  key={faq.q.message}
                  faq={faq}
                  section={faq.section}
                />
              ))}
            </div>
          </section>

          <div className="grid items-start gap-4 md:grid-cols-2">
            {/* 数字の早見表への入口 */}
            <Link
              to="/help/faq#numbers"
              className="flex items-start gap-3 rounded-2xl border bg-card p-4 hover:bg-muted"
            >
              <TableIcon
                aria-hidden
                className="mt-0.5 size-6 shrink-0 text-orange-500"
              />
              <span className="space-y-1">
                <span className="block font-bold">{tl`数字の早見表`}</span>
                <span className="block text-muted-foreground text-sm leading-6">
                  {tl`プランごとの違い、コインの期限と使われる順、生成のコイン、シリーズ・動画の上限、生成画像の保存期間`}
                </span>
              </span>
            </Link>

            {/* 最近変わったこと */}
            <section
              aria-labelledby="help-recent"
              className="space-y-2 rounded-2xl border bg-card p-4"
            >
              <h2
                id="help-recent"
                className="flex items-center gap-2 font-bold"
              >
                <HistoryIcon aria-hidden className="size-5 text-orange-500" />
                {tl`最近変わったこと`}
              </h2>
              <ul className="space-y-1.5 text-sm leading-6">
                {HELP_RECENT_CHANGES.map((change) => (
                  <li key={change.text.message} className="flex gap-2">
                    <time
                      dateTime={change.date}
                      className="shrink-0 text-muted-foreground tabular-nums"
                    >
                      {change.date.slice(5).replace("-", "/")}
                    </time>
                    {change.to ? (
                      <Link to={change.to} className="hover:underline">
                        {toHelpText(i18n, change.text)}
                      </Link>
                    ) : (
                      <span>{toHelpText(i18n, change.text)}</span>
                    )}
                  </li>
                ))}
              </ul>
              <Link
                to="/releases"
                className="inline-flex min-h-6 items-center text-orange-600 text-sm hover:underline dark:text-orange-300"
              >
                {tl`お知らせ一覧`} →
              </Link>
            </section>
          </div>
        </>
      )}

      <HelpContactSection />

      <HelpLegalLinks />

      <p className="text-center text-muted-foreground text-sm">
        <Link to="/guides" className="underline">
          {tl`AI イラストの作り方ガイド`}
        </Link>
        {" ・ "}
        <Link to="/help/withdrawal" className="underline">
          {tl`退会（アカウントの削除）について`}
        </Link>
      </p>
    </div>
  )
}

const RATINGS_GUIDE_TITLE = msg`年齢区分ガイド（全年齢・R-15・R-18・R-18G）`
const RATINGS_GUIDE_SUMMARY = msg`区分ごとの中身の目安と、迷ったときの決め方、投稿するときに気をつけること`

/**
 * 年齢区分ガイド（/help/ratings）への入口。区分の色の印を並べて目に付くようにする
 */
function HelpRatingsGuideCard() {
  const { i18n, t } = useLingui()
  return (
    <Link
      to="/help/ratings"
      className="flex items-center gap-3 rounded-2xl border-2 border-amber-400/60 bg-amber-50 p-4 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70"
    >
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex flex-wrap gap-1">
          {[
            {
              label: t({ message: "全年齢", context: "All Ages" }),
              rating: "G" as const,
            },
            { label: "R-15", rating: "R15" as const },
            { label: "R-18", rating: "R18" as const },
            { label: "R-18G", rating: "R18G" as const },
          ].map((item) => (
            <span
              key={item.rating}
              className={cn(
                "rounded px-1.5 font-bold text-[11px] text-white leading-5",
                RATING_BADGE_COLORS[item.rating],
              )}
            >
              {item.label}
            </span>
          ))}
        </span>
        <span className="block font-bold text-base">
          {toHelpText(i18n, RATINGS_GUIDE_TITLE)}
        </span>
        <span className="block text-muted-foreground text-sm leading-6">
          {toHelpText(i18n, RATINGS_GUIDE_SUMMARY)}
        </span>
      </span>
      <ChevronRightIcon
        aria-hidden
        className="size-5 shrink-0 text-muted-foreground"
      />
    </Link>
  )
}

function HelpSectionCard(props: { section: HelpSection }) {
  const { i18n } = useLingui()
  const { section } = props
  return (
    <Link
      to={helpSectionPath(section)}
      className="flex h-full items-center gap-3 rounded-2xl border bg-card p-3 hover:bg-muted"
    >
      <span aria-hidden className="text-2xl">
        {section.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 font-semibold">
          {toHelpText(i18n, section.title)}
          {section.isNew && (
            <span className="rounded bg-pink-500 px-1 font-bold text-[10px] text-white leading-4">
              NEW
            </span>
          )}
        </span>
        <span className="block text-muted-foreground text-xs leading-5">
          {toHelpText(i18n, section.summary)}
        </span>
      </span>
      <ChevronRightIcon
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground"
      />
    </Link>
  )
}
