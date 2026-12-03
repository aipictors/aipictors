import { useLingui } from "@lingui/react/macro"
import { loaderClient } from "~/lib/loader-client"
import {
  imageModelCardFragment,
  ImageModelList,
} from "~/routes/($lang)._main.models._index/components/image-model-list"
import { useLoaderData, useSearchParams } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { graphql } from "gql.tada"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { createMeta } from "~/utils/create-meta"
import { META } from "~/config"
import { FolderCogIcon, SparklesIcon, UploadIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { ClientOnly } from "remix-utils/client-only"
import { UserModelCard } from "~/components/user-models/user-model-card"
import { UserModelPickupBanner } from "~/components/user-models/user-model-pickup-banner"
import {
  fetchPublicUserModels,
  fetchUserModelPickupForRender,
} from "~/lib/server/user-models.server"
import { normalizeUserModel } from "~/lib/user-models/client"
import {
  type UserModelBrowserFilters,
  UserModelBrowser,
} from "~/components/user-models/user-model-browser"
import type {
  UserModelBaseModel,
  UserModelKind,
  UserModelRating,
  UserModelSort,
} from "~/lib/user-models/types"

/**
 * モデルの一覧
 */
export async function loader(props: LoaderFunctionArgs) {
  const [resp, userModels, pickup] = await Promise.all([
    loaderClient.query({
      query: imageModelsQuery,
      variables: {
        limit: 64,
        offset: 0,
      },
    }),
    // みんなのモデルの最初のページ（サーバーで描画して検索エンジンにも見えるようにする）
    fetchPublicUserModels(props.context, { sort: "popular", limit: 24 }),
    fetchUserModelPickupForRender(props.context),
  ])

  return {
    imageModels: resp.data.imageModels,
    userModels: userModels.models.map(normalizeUserModel),
    pickup:
      pickup === undefined || pickup === null
        ? pickup
        : { ...pickup, model: normalizeUserModel(pickup.model) },
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control":
    "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.MODELS, undefined, props.params.lang)
}

const parseFilters = (
  searchParams: URLSearchParams,
): Partial<UserModelBrowserFilters> => {
  const kind = searchParams.get("kind")
  const baseModel = searchParams.get("base")
  const sort = searchParams.get("sort")
  const ratings = searchParams.get("ratings")
  return {
    q: searchParams.get("q") ?? "",
    kind:
      kind === "LORA" || kind === "CHECKPOINT" ? (kind as UserModelKind) : null,
    baseModel: baseModel ? (baseModel as UserModelBaseModel) : null,
    sort: sort === "new" ? ("new" as UserModelSort) : "popular",
    ...(ratings
      ? { ratings: ratings.split(",").filter(Boolean) as UserModelRating[] }
      : {}),
  }
}

export default function ModelsPage() {
  const { t } = useLingui()
  const data = useLoaderData<typeof loader>()

  const [searchParams, setSearchParams] = useSearchParams()

  const tab = searchParams.get("tab") === "official" ? "official" : "community"

  const onFiltersChange = (filters: UserModelBrowserFilters) => {
    const next = new URLSearchParams()
    if (filters.q) next.set("q", filters.q)
    if (filters.kind) next.set("kind", filters.kind)
    if (filters.baseModel) next.set("base", filters.baseModel)
    if (filters.sort !== "popular") next.set("sort", filters.sort)
    const ratings = filters.ratings.join(",")
    if (ratings !== "G,R15") next.set("ratings", ratings)
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }

  if (data == null) {
    return null
  }

  return (
    <div className="mx-auto w-full max-w-(--breakpoint-2xl) px-3 py-4 md:px-6 md:py-6">
      <section className="relative mb-6 overflow-hidden rounded-2xl border bg-gradient-to-br from-violet-500/10 via-sky-500/10 to-transparent p-5 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 font-medium text-violet-600 text-xs dark:text-violet-400">
              <SparklesIcon className="size-3.5" />
              {t`みんなのモデルで生成できるようになりました`}
            </p>
            <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
              {t`モデル（LoRA・チェックポイント）`}
            </h1>
            <p className="max-w-xl text-muted-foreground text-sm leading-relaxed">
              {t`みんながアップロードした LoRA・チェックポイントを、そのまま画像生成に使えます。気に入ったモデルを開いて「このモデルで生成」を押すだけ。`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/models/library">
                <FolderCogIcon className="mr-1.5 size-4" />
                {t`モデルライブラリ`}
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/models/train">
                <SparklesIcon className="mr-1.5 size-4" />
                {t`LoRA を学習する`}
              </Link>
            </Button>
            <Button asChild className="rounded-full">
              <Link to="/models/upload">
                <UploadIcon className="mr-1.5 size-4" />
                {t`アップロード`}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <UserModelPickupBanner className="mb-6" initialPickup={data.pickup} />

      <Tabs
        value={tab}
        onValueChange={(value) => {
          const next = new URLSearchParams(searchParams)
          if (value === "official") {
            next.set("tab", "official")
          } else {
            next.delete("tab")
          }
          setSearchParams(next, { replace: true, preventScrollReset: true })
        }}
      >
        <TabsList className="mb-4">
          <TabsTrigger value="community" className="px-4">
            {t({ message: `みんなのモデル`, context: "Community models" })}
          </TabsTrigger>
          <TabsTrigger value="official" className="px-4">
            {t`公式モデル`}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="community">
          <ClientOnly
            fallback={
              <div className="flex min-h-screen flex-col gap-4">
                {/* 読み込み後に出る検索欄と絞り込みの場所（カードがずれないように） */}
                <div aria-hidden="true" className="flex flex-col gap-3">
                  <div className="h-10 rounded-full bg-muted/60" />
                  <div className="h-8 w-2/3 rounded-full bg-muted/40 md:mb-1" />
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                  {data.userModels.map((model) => (
                    <UserModelCard key={model.id} model={model} blurSensitive />
                  ))}
                </div>
              </div>
            }
          >
            {() => (
              <UserModelBrowser
                initialFilters={parseFilters(searchParams)}
                onFiltersChange={onFiltersChange}
              />
            )}
          </ClientOnly>
        </TabsContent>
        <TabsContent value="official">
          <ImageModelList imageModels={data.imageModels} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

const imageModelsQuery = graphql(
  `query ImageModels {
    imageModels {
      ...ImageModelCard
    }
  }`,
  [imageModelCardFragment],
)
