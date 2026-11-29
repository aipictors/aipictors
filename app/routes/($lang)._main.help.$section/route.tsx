import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { META } from "~/config"
import { getLinguiI18n, getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { HelpSectionPage } from "~/routes/($lang)._main.help._index/components/help-section-page"
import {
  findHelpSection,
  toHelpText,
} from "~/routes/($lang)._main.help._index/components/help-sections"
import { createMeta } from "~/utils/create-meta"

/**
 * 使い方ガイドの章のページ（/help/coins など）。/help/faq・/help/withdrawal は別のルート（静的なほうが先に当たる）
 * 中身はコードの中（help-sections.ts）にあり、API は読まない
 */
export async function loader(props: LoaderFunctionArgs) {
  const section = findHelpSection(
    props.params.section ?? sectionIdFromUrl(props.request.url),
  )
  if (!section) throw new Response(null, { status: 404 })
  return { sectionId: section.id }
}

/**
 * 章の id が /search・/generation など別のページと同じ名前のときは、/help/search が
 * ($lang)/search（lang=help）に取られて 404 になるので、静的なルート（($lang)._main.help.search など）を
 * 置いてこのルートを再利用する。そのときは params に section がないので URL の最後から取る
 */
function sectionIdFromUrl(url: string) {
  const last = new URL(url).pathname.split("/").pop() ?? ""
  return last.replace(/\.data$/, "")
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": "public, max-age=3600", // 1時間キャッシュ
})

export const meta: MetaFunction<typeof loader> = (props) => {
  const section = findHelpSection(props.data?.sectionId ?? "")
  if (!section) {
    return [
      { title: "404 - Aipictors" },
      { name: "robots", content: "noindex" },
    ]
  }
  const ja = getLinguiI18n(DEFAULT_LOCALE)
  const i18n = getLinguiI18nForLang(props.params.lang)
  return createMeta(
    {
      title: `${toHelpText(ja, section.title)}｜使い方ガイド`,
      enTitle: `${toHelpText(i18n, section.title)} | User Guide`,
      description: `${toHelpText(ja, section.summary)}。${toHelpText(ja, section.lead)}`,
      enDescription: `${toHelpText(i18n, section.summary)}. ${toHelpText(i18n, section.lead)}`,
      image: META.HELP.image,
      isIndex: true,
    },
    undefined,
    props.params.lang,
  )
}

export default function HelpSectionRoute() {
  const { sectionId } = useLoaderData<typeof loader>()
  const section = findHelpSection(sectionId)
  if (!section) return null
  return <HelpSectionPage key={section.id} section={section} />
}
