import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { ImageIcon } from "lucide-react"
import { useContext } from "react"
import {
  MarketProductCard,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import { Skeleton } from "~/components/ui/skeleton"
import { AuthContext } from "~/contexts/auth-context"
import type { MarketProduct, MarketRating } from "~/lib/market/market-api"
import { cn } from "~/lib/utils"

/** 見本のカード用: 自分の投稿作品（全年齢・R-15 だけ）の新しいもの */
export function useMyWorkSamples(limit: number) {
  const auth = useContext(AuthContext)
  const { data, loading } = useQuery(myWorkSamplesQuery, {
    skip: !auth.userId,
    variables: {
      limit,
      where: {
        userId: auth.userId ?? "",
        ratings: ["G", "R15"],
        orderBy: "DATE_CREATED",
        sort: "DESC",
        isNowCreatedAt: true,
      },
    },
  })
  const products: MarketProduct[] = (data?.works ?? []).map((work) => ({
    id: `sample-${work.id}`,
    userId: auth.userId ?? "",
    title: work.title,
    description: "",
    category: "ILLUSTRATION",
    rating: (work.rating ?? "G") as MarketRating,
    priceCoins: 0,
    tags: [],
    coverUrl: work.largeThumbnailImageURL || work.smallThumbnailImageURL,
    sampleUrls: [],
    fileCount: 0,
    fileBytes: 0,
    status: "ACTIVE",
    salesCount: 0,
    favoriteCount: 0,
    publishedAt: null,
    createdAt: 0,
    updatedAt: 0,
  }))
  return { products, loading: loading && !data }
}

/**
 * 「ショップはこう並びます」の見本。名前・アイコン・紹介文と、投稿作品の画像を商品のカードの形で並べる
 * （実際に出品する商品ではないので「見本」を付け、価格は伏せる）
 */
export function MarketShopPreview(props: { bio: string; className?: string }) {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const { products, loading } = useMyWorkSamples(6)
  const userId = auth.userId ?? ""
  const users = {
    [userId]: {
      id: userId,
      login: auth.login ?? "",
      name: auth.displayName ?? "",
      iconUrl: auth.avatarPhotoURL ?? null,
    },
  }
  return (
    <div
      className={cn("space-y-4 rounded-xl border bg-card p-4", props.className)}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-bold text-sm">{t`ショップの見え方（見本）`}</p>
        <span className="text-muted-foreground text-[11px]">
          {t`投稿作品の画像で仮に並べています`}
        </span>
      </div>
      <div className="flex items-start gap-3 rounded-lg bg-muted/40 p-3">
        <MarketUserAvatar user={users[userId]} size={44} className="border" />
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-bold text-sm">
            {t`${auth.displayName ?? ""}さんのマーケット`}
          </p>
          <p className="line-clamp-3 whitespace-pre-wrap text-muted-foreground text-xs leading-relaxed">
            {props.bio || t`（紹介文がここに出ます）`}
          </p>
        </div>
      </div>
      {loading ? (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
            <Skeleton key={index} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-6 text-center text-muted-foreground text-xs">
          <ImageIcon className="size-5" />
          {t`作品を投稿すると、ここに見本が並びます`}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
          {products.map((product) => (
            <MarketProductCard
              key={product.id}
              product={product}
              users={users}
              preview
              previewPriceLabel="—"
            />
          ))}
          {/* 作品が少ないときは、残りを空の枠で埋めて並び方を見せる */}
          {Array.from(
            { length: Math.max(0, 3 - products.length) },
            (_, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 形だけの枠
                key={index}
                className="flex aspect-square items-center justify-center rounded-xl border border-dashed text-center text-muted-foreground text-[11px]"
              >
                {t`次の商品`}
              </div>
            ),
          )}
        </div>
      )}
    </div>
  )
}

const myWorkSamplesQuery = graphql(
  `query MarketMyWorkSamples($limit: Int!, $where: WorksWhereInput) {
    works(offset: 0, limit: $limit, where: $where) {
      id
      title
      rating
      smallThumbnailImageURL
      largeThumbnailImageURL
    }
  }`,
)
