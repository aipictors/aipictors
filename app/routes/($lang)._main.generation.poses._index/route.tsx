import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  type HeadersFunction,
  type LoaderFunctionArgs,
  type MetaFunction,
  data as withInit,
} from "@remix-run/cloudflare"
import { useLoaderData, useParams } from "@remix-run/react"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  PoseBreadcrumb,
  PoseCardGrid,
  PoseCardItem,
  PoseCredits,
  PoseSearchForm,
  PoseThumb,
} from "~/components/pose-library/pose-library-parts"
import { config } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import {
  loadPoseManifest,
  loadPoseSearchIndex,
} from "~/lib/pose-library/pose-library.server"
import { createPoseLibraryJsonLd } from "~/lib/pose-library/pose-library-json-ld"
import {
  buildPoseIndexPage,
  toPoseSearchCards,
} from "~/lib/pose-library/pose-library-pages"
import {
  POSE_LIBRARY_PATH,
  toPoseCategoryPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import { searchStudioPoses } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { createMeta } from "~/utils/create-meta"

const searchLimit = 60

/**
 * ポーズ資料集の入口（/generation/poses）。カテゴリの一覧と、キーワードの検索（?q=、サーバーで索引を引く）。
 * データは 3D スタジオのポーズ集（R2）。どこからもリンクしていない（公開のときにナビに足す）
 */
export async function loader({ params, request, context }: LoaderFunctionArgs) {
  const locale = toLocaleFromLang(params.lang)
  const query = (new URL(request.url).searchParams.get("q") ?? "")
    .trim()
    .slice(0, 60)
  const manifest = await loadPoseManifest(context)
  if (manifest === null) {
    // データを置く前・R2 が読めないときは短くだけ持つ
    return withInit(
      { isUnavailable: true as const, query },
      { headers: { "Cache-Control": config.cacheControl.oneMinute } },
    )
  }
  const results =
    query === ""
      ? null
      : toPoseSearchCards(
          manifest,
          searchStudioPoses(
            manifest,
            await loadPoseSearchIndex(context, manifest),
            query,
            searchLimit,
          ),
          locale,
        )
  return {
    isUnavailable: false as const,
    query,
    results,
    ...buildPoseIndexPage(manifest, locale),
  }
}

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  "Cache-Control":
    loaderHeaders.get("Cache-Control") ?? config.cacheControl.oneDay,
})

const titleMessage = msg({
  message: "ポーズ資料集（{count}種類）",
  context: "meta",
})
const descriptionMessage = msg({
  message:
    "立つ・歩く・ダンス・格闘・感情表現など{count}種類のポーズを、カテゴリやキーワードで探せるポーズ資料集。気に入ったポーズはそのまま3Dスタジオの人物に当ててAIイラストの構図に使えます。プロンプトに足せるタグ付き。",
  context: "meta",
})
const searchTitleMessage = msg({
  message: "「{query}」のポーズ",
  context: "meta",
})

export const meta: MetaFunction<typeof loader> = ({ data, params }) => {
  if (!data || data.isUnavailable) {
    return createMeta(
      { title: titleMessage, description: descriptionMessage, isIndex: false },
      { count: "" },
      params.lang,
    )
  }
  const count = data.total.toLocaleString("en-US")
  const sample = data.categories[0]
  return createMeta(
    {
      title: data.query ? searchTitleMessage : titleMessage,
      description: descriptionMessage,
      image: sample ? toPoseThumbUrl(sample.id, sample.samples[0] ?? 0) : null,
      // 検索の結果のページは検索に載せない（カテゴリのページを載せる）
      isIndex: data.query === "",
    },
    { count, query: data.query },
    params.lang,
  )
}

export default function PoseLibraryIndex() {
  const data = useLoaderData<typeof loader>()
  const params = useParams()
  const { t } = useLingui()
  const title = t`ポーズ資料集`
  const breadcrumb = (
    <PoseBreadcrumb
      items={[
        { label: t`ホーム`, to: "/" },
        { label: t`画像生成`, to: "/generation" },
        { label: title },
      ]}
    />
  )

  if (data.isUnavailable) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-2 md:p-4">
        {breadcrumb}
        <h1 className="font-bold text-2xl">{title}</h1>
        <p className="text-muted-foreground text-sm">
          {t`ポーズ資料集を読み込めませんでした。時間をおいてもう一度開いてください。`}
        </p>
      </div>
    )
  }

  const categoryById = new Map(data.categories.map((item) => [item.id, item]))
  const query = data.query
  const resultCount = data.results?.length ?? 0
  const total = data.total.toLocaleString("en-US")
  const description = t`モーションキャプチャから作った ${total} 種類のポーズをカテゴリやキーワードで探せます。「スタジオ」で3Dスタジオの人物にそのまま当てて、AIイラストの構図に使えます。「タグ」でプロンプトに足せるタグをコピーできます。`

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-2 md:p-4">
      <AppJsonLdScript
        jsonLd={createPoseLibraryJsonLd({
          lang: params.lang,
          name: title,
          description,
          path: POSE_LIBRARY_PATH,
          parents: [{ name: t`画像生成`, path: "/generation" }],
          categories: data.categories.map((item) => ({
            name: item.name,
            path: toPoseCategoryPath(item.id),
          })),
        })}
      />
      {breadcrumb}
      <header className="flex flex-col gap-3">
        <h1 className="font-bold text-2xl md:text-3xl">{title}</h1>
        <p className="max-w-3xl text-muted-foreground text-sm">{description}</p>
        <PoseSearchForm defaultValue={data.query} />
      </header>

      {data.results !== null && (
        <section className="flex flex-col gap-3" aria-live="polite">
          <h2 className="font-semibold text-lg">
            {data.results.length === 0
              ? t`「${query}」に合うポーズはありませんでした`
              : t`「${query}」のポーズ（${resultCount} 件）`}
          </h2>
          {data.results.length > 0 && (
            <PoseCardGrid>
              {data.results.map((card, index) => (
                <PoseCardItem
                  key={`${card.categoryId}/${card.index}`}
                  card={card}
                  isSearchResult
                  categoryName={categoryById.get(card.categoryId)?.name}
                  isEager={index < 4}
                />
              ))}
            </PoseCardGrid>
          )}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold text-lg">{t`カテゴリから探す`}</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((category, categoryIndex) => {
            const count = category.count.toLocaleString("en-US")
            return (
              <li key={category.id}>
                <Link
                  to={toPoseCategoryPath(category.id)}
                  className="flex flex-col gap-2 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="grid grid-cols-4 gap-1">
                    {category.samples.map((index) => (
                      <PoseThumb
                        key={index}
                        categoryId={category.id}
                        index={index}
                        alt=""
                        isEager={data.results === null && categoryIndex < 2}
                        className="rounded-md"
                      />
                    ))}
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-semibold">{category.name}</h3>
                    <span className="text-muted-foreground text-xs">
                      {t`${count} 種類`}
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <PoseCredits credits={data.credits} />
    </div>
  )
}
