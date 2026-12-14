import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { type ShouldRevalidateFunction, useLoaderData } from "@remix-run/react"
import { config, META } from "~/config"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { findHubTag, toHubTagPath } from "~/lib/seo-hubs/seo-hub-catalog.server"
import { TagPageView } from "~/routes/($lang)._main.tags.$tag._index/components/tag-page-view"
import {
  collectCreators,
  collectRelatedTags,
  fetchTagWeeklyWorks,
  fetchTagWorks,
  fetchTagWorksCount,
  TAG_WEEKLY_LIMIT,
  toTagHighlights,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-data"
import {
  isTagPageDefaultView,
  isTagPageNarrowed,
  parseTagPageQuery,
  TAG_PAGE_DEFAULT_RATING,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"
import {
  isFeaturableSensitiveTag,
  isIndexableSensitiveTag,
} from "~/utils/sensitive-tag-filter"
import { toListWorks } from "~/utils/to-list-works"

const TEMPORARILY_PRIVATE_TAGS = new Set([""])

/**
 * R18 のタグページ。画面は全年齢のタグページ（TagPageView）と同じ
 */
export async function loader(props: LoaderFunctionArgs) {
  if (props.params.tag === undefined) {
    throw new Response(null, { status: 404 })
  }

  const decodedTag = decodeURIComponent(props.params.tag).normalize("NFKC")
  if (TEMPORARILY_PRIVATE_TAGS.has(decodedTag)) {
    throw new Response(null, { status: 404 })
  }

  const url = new URL(props.request.url)
  // R18 の中では年齢区分で絞らない（URL に残っていても無視する）。既定値にして URL に出さない
  const query = {
    ...parseTagPageQuery(url.searchParams),
    rating: TAG_PAGE_DEFAULT_RATING,
  }
  const ratings: ("R18" | "R18G")[] = ["R18", "R18G"]

  const [works, worksCount, weeklyWorks, allAgesWorksCount] = await Promise.all(
    [
      fetchTagWorks({
        tagName: decodedTag,
        // フォロー中の一覧はログインしている人ごとに違うのでブラウザで読む。ここでは関連タグ・ユーザーのために 1 ページ目だけ読む
        page: query.isFollowing ? 0 : query.page,
        orderBy: query.orderBy,
        sort: query.sort,
        ratings,
        hasPrompt: query.hasPrompt,
        isSensitive: true,
        period: query.period,
        workType: query.workType,
        style: query.style,
      }),
      fetchTagWorksCount(decodedTag, ratings),
      query.page === 0 && !isTagPageNarrowed(query)
        ? fetchTagWeeklyWorks({
            tagName: decodedTag,
            ratings,
            isSensitive: true,
          }).catch(() => [])
        : Promise.resolve([]),
      // 全年齢 / R18 の切り替えに出す全年齢の件数
      fetchTagWorksCount(decodedTag, ["G"]).catch(() => null),
    ],
  )

  return {
    tag: decodedTag,
    works: query.isFollowing ? [] : toListWorks(works),
    worksCount,
    allAgesWorksCount,
    r18WorksCount: worksCount,
    query,
    isR18Fallback: false,
    // 関連タグはリンクとして勧めるので、ガイドラインに触れそうな語を除く。R-18 はここでは全部に付くので出さない
    relatedTags: collectRelatedTags(works, decodedTag).filter(
      (related) =>
        isFeaturableSensitiveTag(related.name) &&
        !/^r-?18g?$/i.test(related.name),
    ),
    creators: collectCreators(works),
    ...toTagHighlights(works, weeklyWorks),
    promptHubPath: findHubTag(decodedTag, true)
      ? toHubTagPath(decodedTag, true)
      : null,
  }
}

/** 作品のダイアログ（?work=）の開け閉めでは一覧を読み直さない（「もっと見る」で足した作品も残す） */
export const shouldRevalidate: ShouldRevalidateFunction = (props) => {
  if (props.formMethod && props.formMethod !== "GET") {
    return props.defaultShouldRevalidate
  }
  const current = new URLSearchParams(props.currentUrl.search)
  const next = new URLSearchParams(props.nextUrl.search)
  current.delete("work")
  next.delete("work")
  if (
    props.currentUrl.pathname === props.nextUrl.pathname &&
    current.toString() === next.toString()
  ) {
    return false
  }
  return props.defaultShouldRevalidate
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export const meta: MetaFunction<typeof loader> = (props) => {
  if (!props.data) {
    return createSensitiveMeta(
      META.SENSITIVE_DEFAULT,
      undefined,
      props.params.lang,
    )
  }

  const worksCount = props.data.worksCount

  const tag = decodeURIComponent(props.params.tag ?? "")

  // 未成年を連想させるタグ・実在の人物・R18G に寄ったタグと、作品のないタグ、並び替え・絞り込みの一覧は検索エンジンに載せない
  if (
    !isIndexableSensitiveTag(tag) ||
    worksCount === 0 ||
    !isTagPageDefaultView(props.data.query)
  ) {
    return createSensitiveMeta(
      META.SENSITIVE_DEFAULT,
      undefined,
      props.params.lang,
    )
  }

  const countText = worksCount.toLocaleString()
  const { weeklyCount, models } = props.data
  const weeklyText =
    weeklyCount > 0
      ? `この1週間の新着は${weeklyCount >= TAG_WEEKLY_LIMIT ? `${TAG_WEEKLY_LIMIT}件以上` : `${weeklyCount}件`}。`
      : ""
  const modelText = models
    .slice(0, 2)
    .map((model) => model.name)
    .join("・")

  return createSensitiveMeta(
    META.TAGS,
    {
      // 「〇〇 エロ」「〇〇 エロ画像」で探されることが多いので、その語もタイトルに入れる
      title: /エロ|えろ/.test(tag)
        ? `${tag}のR18 AIイラスト・画像（${countText}件）`
        : `${tag}のエロ画像・R18 AIイラスト（${countText}件）`,
      enTitle: `${tag} R18 AI Illustrations (${countText})`,
      description: `「${tag}」タグのR18 AIイラスト・AIエロ画像を${countText}件掲載（18歳以上の方向け）。${weeklyText}人気順・新着順や期間・種類で探せて、${modelText ? `${modelText} などの` : ""}プロンプト（呪文）を公開している作品もあります。`,
      enDescription: `${countText} adult AI illustrations tagged "${tag}", for people aged 18 and over. Sort by popularity or date and see prompts where they are public.`,
    },
    props.params.lang,
  )
}

export default function SensitiveTagPage() {
  const data = useLoaderData<typeof loader>()
  return (
    <TagPageView
      key={data.tag}
      {...data}
      enTagName={null}
      indexedLocales={[DEFAULT_LOCALE]}
      isSensitive
    />
  )
}
