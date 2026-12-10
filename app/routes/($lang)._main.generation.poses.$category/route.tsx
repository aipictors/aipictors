import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  type HeadersFunction,
  type LoaderFunctionArgs,
  type MetaFunction,
  redirect,
} from "@remix-run/cloudflare"
import { useLoaderData, useParams } from "@remix-run/react"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { LinkPagination } from "~/components/link-pagination"
import {
  PoseBreadcrumb,
  PoseCardGrid,
  PoseCardItem,
  PoseCredits,
  PoseSearchForm,
} from "~/components/pose-library/pose-library-parts"
import { config } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import {
  loadPoseCategoryChunk,
  loadPoseManifest,
} from "~/lib/pose-library/pose-library.server"
import { createPoseLibraryJsonLd } from "~/lib/pose-library/pose-library-json-ld"
import { buildPoseCategoryPage } from "~/lib/pose-library/pose-library-pages"
import {
  isPoseCategoryId,
  POSE_LIBRARY_PATH,
  POSES_PER_PAGE,
  parsePosePageParam,
  toPoseCategoryPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import { cn } from "~/lib/utils"
import { createMeta } from "~/utils/create-meta"

/**
 * ポーズ資料集のカテゴリ（/generation/poses/:category?page=2）。1 ページ 60 件。
 * 7,000 の個別のページは作らない（名前・タグが部品の組み合わせで重なり、薄いページが大量にできるため）。
 * カードに id="pose-<番号>" を付け、検索の結果からはそこに飛ぶ
 */
export async function loader({ params, request, context }: LoaderFunctionArgs) {
  const categoryId = params.category
  if (!isPoseCategoryId(categoryId)) {
    throw new Response(null, { status: 404 })
  }
  const url = new URL(request.url)
  const page = parsePosePageParam(url.searchParams.get("page"))
  if (page === null) {
    // ?page=1・数でない値は 1 ページ目（canonical と同じ URL）に
    const prefix = params.lang ? `/${params.lang}` : ""
    throw redirect(`${prefix}${toPoseCategoryPath(categoryId)}`, 301)
  }
  const manifest = await loadPoseManifest(context)
  if (manifest === null) {
    throw new Response(null, {
      status: 503,
      headers: { "Retry-After": "600" },
    })
  }
  const chunk = await loadPoseCategoryChunk(context, manifest, categoryId)
  const result =
    chunk === null
      ? null
      : buildPoseCategoryPage(
          manifest,
          categoryId,
          chunk,
          page,
          toLocaleFromLang(params.lang),
        )
  if (result === null) {
    throw new Response(null, { status: 404 })
  }
  return result
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

const titleMessage = msg({
  message: "{category}のポーズ資料（{count}種類）",
  context: "meta",
})
const descriptionMessage = msg({
  message:
    "{category}のポーズ{count}種類の一覧（{page}ページ目）。気に入ったポーズはそのまま3Dスタジオの人物に当ててAIイラストの構図に使えます。プロンプトに足せるタグ付き。",
  context: "meta",
})

export const meta: MetaFunction<typeof loader> = ({ data, params }) => {
  if (!data) {
    return createMeta({ isIndex: false }, undefined, params.lang)
  }
  const first = data.cards[0]
  return createMeta(
    {
      title: titleMessage,
      description: descriptionMessage,
      pageNumber: data.page + 1,
      image: first ? toPoseThumbUrl(first.categoryId, first.index) : null,
    },
    {
      category: data.category.name,
      count: data.category.count.toLocaleString("en-US"),
      page: String(data.page + 1),
    },
    params.lang,
  )
}

export default function PoseLibraryCategory() {
  const data = useLoaderData<typeof loader>()
  const params = useParams()
  const { t } = useLingui()
  const libraryTitle = t`ポーズ資料集`
  const categoryName = data.category.name
  const count = data.category.count.toLocaleString("en-US")
  const title = t`${categoryName}のポーズ`
  const description = t`${categoryName}のポーズ ${count} 種類。「スタジオ」で3Dスタジオの人物にそのまま当てて、AIイラストの構図に使えます。「タグ」でプロンプトに足せるタグをコピーできます。`
  const path = toPoseCategoryPath(data.category.id, data.page)
  const pageNumber = data.page + 1

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-2 md:p-4">
      <AppJsonLdScript
        jsonLd={createPoseLibraryJsonLd({
          lang: params.lang,
          name: title,
          description,
          path,
          parents: [
            { name: t`画像生成`, path: "/generation" },
            { name: libraryTitle, path: POSE_LIBRARY_PATH },
          ],
          cards: data.cards,
        })}
      />
      <PoseBreadcrumb
        items={[
          { label: t`ホーム`, to: "/" },
          { label: t`画像生成`, to: "/generation" },
          { label: libraryTitle, to: POSE_LIBRARY_PATH },
          { label: categoryName },
        ]}
      />
      <header className="flex flex-col gap-3">
        <h1 className="font-bold text-2xl md:text-3xl">
          {title}
          {data.page > 0 && (
            <span className="ml-2 font-normal text-base text-muted-foreground">
              {t`${pageNumber} ページ目`}
            </span>
          )}
        </h1>
        <p className="max-w-3xl text-muted-foreground text-sm">{description}</p>
        <PoseSearchForm />
        <nav aria-label={t`カテゴリ`} className="flex flex-wrap gap-1.5">
          {data.categories.map((item) => (
            <Link
              key={item.id}
              to={toPoseCategoryPath(item.id)}
              aria-current={item.id === data.category.id ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition-colors",
                item.id === data.category.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-muted",
              )}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </header>

      <PoseCardGrid>
        {data.cards.map((card, index) => (
          <PoseCardItem key={card.index} card={card} isEager={index < 4} />
        ))}
      </PoseCardGrid>

      <LinkPagination
        currentPage={data.page}
        totalCount={data.category.count}
        perPage={POSES_PER_PAGE}
        toHref={(page) => toPoseCategoryPath(data.category.id, page)}
      />

      <PoseCredits credits={data.credits} />
    </div>
  )
}
