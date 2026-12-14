import { msg } from "@lingui/core/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import { PhotoAlbumWorkFragment } from "~/components/responsive-photo-works-album"
import { config, META } from "~/config"
import { createContentText } from "~/hooks/use-content-text"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import {
  DEFAULT_LOCALE,
  INTERNATIONAL_LOCALE,
  LOCALES,
  toLocaleFromLang,
  usesEnglishContent,
} from "~/lib/i18n/locales"
import { loaderClient } from "~/lib/loader-client"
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
  toRatings,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"
import { getIndexedTagLocales } from "~/utils/content-locale-index"
import { createMeta } from "~/utils/create-meta"
import { isMinorRelatedTag } from "~/utils/sensitive-tag-filter"
import { toListWorks } from "~/utils/to-list-works"

export async function loader(props: LoaderFunctionArgs) {
  if (props.params.tag === undefined) {
    throw new Response(null, { status: 404 })
  }

  const tagName = decodeURIComponent(props.params.tag).trim()
  if (tagName.length === 0) {
    throw new Response(null, { status: 404 })
  }

  const url = new URL(props.request.url)
  const query = parseTagPageQuery(url.searchParams)
  const ratings = toRatings(query.rating)

  const isNarrowed = isTagPageNarrowed(query)

  // 選んだ年齢区分（既定は全年齢だけ）の作品と件数、1 ページ目は今週の人気も同時に取る
  // 全年齢 / R18 の切り替えに出す件数。全年齢は既定（全年齢だけ）の件数、R18 は R18・R18G の件数
  const [generalWorks, generalCount, weeklyWorks, allAgesCount, r18Count] =
    await Promise.all([
      fetchTagWorks({
        tagName,
        // フォロー中の一覧はログインしている人ごとに違うのでブラウザで読む。ここでは関連タグ・ユーザーのために 1 ページ目だけ読む
        page: query.isFollowing ? 0 : query.page,
        orderBy: query.orderBy,
        sort: query.sort,
        ratings,
        hasPrompt: query.hasPrompt,
        isSensitive: false,
        period: query.period,
        workType: query.workType,
        style: query.style,
      }),
      fetchTagWorksCount(tagName, ratings),
      query.page === 0 && !isNarrowed
        ? fetchTagWeeklyWorks({ tagName, ratings, isSensitive: false }).catch(
            () => [],
          )
        : Promise.resolve([]),
      query.rating === TAG_PAGE_DEFAULT_RATING
        ? null
        : fetchTagWorksCount(tagName, ["G"]).catch(() => null),
      fetchTagWorksCount(tagName, ["R18", "R18G"]).catch(() => null),
    ])

  let works = generalWorks
  let worksCount = generalCount
  let isR18Fallback = false

  // 全年齢・R15 の作品がどちらもないタグは R18 の作品を表示する（これまでの動作を引き継ぐ）
  const shouldShowR18 =
    generalWorks.length === 0 &&
    query.page === 0 &&
    !isNarrowed &&
    (query.rating === "all" ||
      (query.rating === TAG_PAGE_DEFAULT_RATING &&
        (await fetchTagWorksCount(tagName, ["R15"])) === 0))
  if (shouldShowR18) {
    const [r18Works, r18FallbackCount] = await Promise.all([
      fetchTagWorks({
        tagName,
        page: 0,
        orderBy: query.orderBy,
        sort: query.sort,
        ratings: ["R18", "R18G"],
        hasPrompt: query.hasPrompt,
        isSensitive: true,
      }),
      r18Count ?? fetchTagWorksCount(tagName, ["R18", "R18G"]),
    ])
    if (r18Works.length > 0) {
      works = r18Works
      worksCount = r18FallbackCount
      isR18Fallback = true
    }
  }

  // その言語の検索で見つかるように、日本語以外のページのタイトルと見出しはその言語の名前（訳がなければ英語名）にする
  const tagNames = isR18Fallback
    ? null
    : await loaderClient
        .query({
          query: tagEnNameQuery,
          // 検索に載せる言語版を決めるため、名前の訳は全言語の分を取る
          variables: {
            name: tagName,
            locales: LOCALES.map((item) => item.code).filter(
              (code) => code !== DEFAULT_LOCALE,
            ),
          },
        })
        .then((result) => ({
          enName: result.data.tagEnName ?? null,
          translations: result.data.tag?.nameTranslations ?? [],
        }))
        .catch(() => null)
  const locale = toLocaleFromLang(props.params.lang)
  const enTagName = usesEnglishContent(props.params.lang)
    ? (locale !== INTERNATIONAL_LOCALE &&
        tagNames?.translations
          .find((item) => item.locale === locale)
          ?.text.trim()) ||
      (tagNames?.enName ?? null)
    : null

  return {
    tag: tagName,
    enTagName,
    // その言語の名前の訳がないタグ（訳さない語・まだ訳していないもの）は、その言語版を検索に載せない（root の hreflang も）
    indexedLocales: isR18Fallback
      ? [DEFAULT_LOCALE]
      : getIndexedTagLocales({
          name: tagName,
          enName: tagNames?.enName ?? null,
          nameTranslations: tagNames?.translations ?? [],
        }),
    works: query.isFollowing ? [] : toListWorks(works),
    worksCount,
    allAgesWorksCount:
      query.rating === TAG_PAGE_DEFAULT_RATING ? generalCount : allAgesCount,
    r18WorksCount: r18Count,
    query,
    isR18Fallback,
    relatedTags: isR18Fallback ? [] : collectRelatedTags(works, tagName),
    creators: isR18Fallback ? [] : collectCreators(works),
    ...toTagHighlights(isR18Fallback ? [] : works, weeklyWorks),
    promptHubPath: findHubTag(tagName, false)
      ? toHubTagPath(tagName, false)
      : null,
  }
}

export const headers: HeadersFunction = () => ({
  // 未ログインの表示は Worker のキャッシュから返す（ログイン中は entry.server でキャッシュを使わない）
  "Cache-Control":
    "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
})

export const meta: MetaFunction<typeof loader> = (props) => {
  if (!props.data) {
    return [
      {
        title: getLinguiI18nForLang(props.params.lang)._(
          msg({ message: "タグ", context: "meta" }),
        ),
      },
    ]
  }

  const {
    tag,
    enTagName,
    worksCount,
    query,
    relatedTags,
    isR18Fallback,
    weeklyCount,
    models,
  } = props.data
  const enTag = enTagName ? `${enTagName} (${tag})` : tag
  const coverWork = props.data.works[0]
  const lang = toLocaleFromLang(props.params.lang)
  const pageSuffixJa = query.page > 0 ? `（${query.page + 1}ページ目）` : ""
  const i18n = getLinguiI18nForLang(props.params.lang)
  // 検索結果に出る説明文には、未成年を連想させるタグ名（JC など）を並べない
  const describableTags = relatedTags.filter(
    (related) => !isMinorRelatedTag(related.name),
  )
  const relatedText = describableTags
    .slice(0, 4)
    .map((related) => `#${related.name}`)
    .join(" ")
  // 今週の新着（数えるのは TAG_WEEKLY_LIMIT 件まで）とよく使われるモデルも説明に入れて、タグごとに中身の違う説明にする
  const weeklyTextJa =
    weeklyCount > 0
      ? `この1週間の新着は${weeklyCount >= TAG_WEEKLY_LIMIT ? `${TAG_WEEKLY_LIMIT}件以上` : `${weeklyCount}件`}。`
      : ""
  const modelText = models
    .slice(0, 2)
    .map((model) => model.name)
    .join("・")
  const enRelatedText = describableTags
    .map((related) => createContentText(true).tag(related.name, related.enName))
    .filter((name): name is string => name !== null)
    .slice(0, 4)
    .map((name) => `#${name}`)
    .join(" ")

  const meta = createMeta(
    {
      ...META.TAGS,
      // 作品のないタグ・R18 のみのタグ・並び替えた一覧は検索結果に出さない。
      // 日本語以外のページはその言語の名前の訳があるタグだけ（訳のないタグは日本語のページと中身が同じになる。未成年を示す語は訳さない）
      isIndex:
        worksCount > 0 &&
        !isR18Fallback &&
        isTagPageDefaultView(query) &&
        props.data.indexedLocales.includes(lang),
    },
    {
      title: `${tag}のAIイラスト・画像 ${worksCount.toLocaleString()}件${pageSuffixJa}`,
      enTitle:
        query.page > 0
          ? i18n._({
              ...msg({
                message: "{tag}のAIイラスト・画像 {count}件（{page}ページ目）",
                context: "meta",
              }),
              values: {
                tag: enTag,
                count: worksCount.toLocaleString(),
                page: String(query.page + 1),
              },
            })
          : i18n._({
              ...msg({
                message: "{tag}のAIイラスト・画像 {count}件",
                context: "meta",
              }),
              values: { tag: enTag, count: worksCount.toLocaleString() },
            }),
      description: `「${tag}」タグのAIイラスト・AI画像を${worksCount.toLocaleString()}件掲載。${weeklyTextJa}${
        relatedText ? `${relatedText} など関連タグの作品や、` : ""
      }${modelText ? `${modelText} などのモデルで作られた` : ""}プロンプト付きの作品も探せます。AI画像投稿・生成サイト Aipictors（AIピクターズ）`,
      enDescription: i18n._(
        enRelatedText
          ? {
              ...msg({
                message:
                  "「{tag}」タグのAIイラスト・AI画像を{count}件掲載。{related} など関連タグの作品や、プロンプトと生成の設定付きの作品も探せます。",
                context: "meta",
              }),
              values: {
                tag: enTag,
                count: worksCount.toLocaleString(),
                related: enRelatedText,
              },
            }
          : {
              ...msg({
                message:
                  "「{tag}」タグのAIイラスト・AI画像を{count}件掲載。プロンプトと生成の設定付きの作品も探せます。",
                context: "meta",
              }),
              values: { tag: enTag, count: worksCount.toLocaleString() },
            },
      ),
      url:
        coverWork?.largeThumbnailImageURL ??
        coverWork?.smallThumbnailImageURL ??
        config.defaultOgpImageUrl,
    },
    lang,
  )

  return meta
}

export default function TagPage() {
  const data = useLoaderData<typeof loader>()
  return <TagPageView key={data.tag} {...data} />
}

const tagEnNameQuery = graphql(
  `query TagEnName($name: String!, $locales: [String!]) {
    tagEnName(name: $name)
    tag(name: $name) {
      nameTranslations(locales: $locales) { locale text }
    }
  }`,
)

/**
 * R18 のタグ一覧（sensitive-tag-work-section）から使う
 */
export const tagWorksQuery = graphql(
  `query Works($offset: Int!, $limit: Int!, $where: WorksWhereInput) {
    tagWorks(offset: $offset, limit: $limit, where: $where) {
      ...PhotoAlbumWork
    }
  }`,
  [PhotoAlbumWorkFragment],
)
