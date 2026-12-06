import { Trans, useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useQuery } from "@apollo/client/index"
import { useLoaderData, useSearchParams } from "@remix-run/react"
import { useNavigate } from "~/lib/app/locale-router"
import { graphql } from "gql.tada"
import {
  PublicAlbumList,
  PublicAlbumListItemFragment,
} from "~/components/album/public-album-list"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { ViewerRatingToggle } from "~/components/viewer-rating-toggle"
import { config, META } from "~/config"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { loaderClient } from "~/lib/loader-client"
import { SERVER_SENSITIVE_ALBUMS_RATINGS } from "~/routes/($lang).albums._index/albums-rating"
import { cn } from "~/lib/utils"
import { createSensitiveMeta } from "~/utils/create-sensitive-meta"
import { isSameRatings } from "~/utils/viewer-ratings"

const PER_PAGE = 24

const toPage = (value: string | null) => {
  const page = Number.parseInt(value ?? "0", 10)

  if (!Number.isInteger(page) || page < 0) {
    return 0
  }

  return page
}

export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const page = toPage(url.searchParams.get("page"))

  // だれにでも同じ HTML を返すので R18 だけ。R18G は画面で、見る人の設定と「R18G」ボタンに合わせて取り直す
  const where = {
    ratings: SERVER_SENSITIVE_ALBUMS_RATINGS,
    needsThumbnailImage: true,
    needInspected: false,
  }

  const [albumsResp, countResp] = await Promise.all([
    loaderClient.query({
      query: albumsQuery,
      variables: {
        offset: page * PER_PAGE,
        limit: PER_PAGE,
        where,
      },
    }),
    loaderClient.query({
      query: albumsCountQuery,
      variables: { where },
    }),
  ])

  return {
    albums: albumsResp.data.albums ?? [],
    albumsCount: countResp.data.albumsCount,
    page,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export const meta: MetaFunction = (props) => {
  return createSensitiveMeta(
    META.SENSITIVE_ALBUMS,
    undefined,
    props.params.lang,
  )
}

export default function SensitiveAlbumsIndex() {
  const data = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const { t } = useLingui()
  const [searchParams] = useSearchParams()

  // 見る人の設定で R18G を出す・「R18G」ボタンで隠すときは、その区分で取り直す
  const viewerRatings = useViewerRatings()
  const listRatings = viewerRatings.sensitiveRatings
  const needsViewerList =
    viewerRatings.isReady &&
    !isSameRatings(listRatings, SERVER_SENSITIVE_ALBUMS_RATINGS)
  const viewerWhere = {
    ratings: listRatings,
    needsThumbnailImage: true,
    needInspected: false,
  }
  const { data: viewerAlbumsResp, loading: isAlbumsLoading } = useQuery(
    albumsQuery,
    {
      skip: !needsViewerList,
      errorPolicy: "all",
      variables: {
        offset: data.page * PER_PAGE,
        limit: PER_PAGE,
        where: viewerWhere,
      },
    },
  )
  const { data: viewerCountResp } = useQuery(albumsCountQuery, {
    skip: !needsViewerList,
    errorPolicy: "all",
    variables: { where: viewerWhere },
  })
  const albums =
    needsViewerList && viewerAlbumsResp?.albums
      ? viewerAlbumsResp.albums
      : data.albums
  // 件数の文言は全年齢のシリーズ一覧などと同じ「{0}件」を使う
  const list = {
    albumsCount:
      needsViewerList && viewerCountResp
        ? viewerCountResp.albumsCount
        : data.albumsCount,
  }

  const updateSearchParams = (updates: Record<string, string | null>) => {
    const nextSearchParams = new URLSearchParams(searchParams)

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        nextSearchParams.delete(key)
      } else {
        nextSearchParams.set(key, value)
      }
    }

    navigate(`?${nextSearchParams.toString()}`)
  }

  return (
    <div className="space-y-4">
      <h1 className="font-bold text-2xl md:text-3xl">{t`R18 のシリーズ`}</h1>
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground text-sm">
          <Trans>{list.albumsCount}件</Trans>
        </p>
        {/* 作品の一覧と同じ、R18G をその場で出す・隠すボタン（以前の年齢制限の選択の代わり） */}
        <ViewerRatingToggle mode="sensitive" />
      </div>
      <div className={cn(isAlbumsLoading && "opacity-60 transition-opacity")}>
        <PublicAlbumList albums={albums} />
      </div>
      <ResponsivePagination
        perPage={PER_PAGE}
        maxCount={list.albumsCount}
        currentPage={data.page}
        onPageChange={(page) => {
          updateSearchParams({ page: String(page) })
        }}
      />
    </div>
  )
}

const albumsQuery = graphql(
  `query SensitivePublicAlbums($offset: Int!, $limit: Int!, $where: AlbumsWhereInput) {
    albums(offset: $offset, limit: $limit, where: $where) {
      ...PublicAlbumListItem
    }
  }`,
  [PublicAlbumListItemFragment],
)

const albumsCountQuery = graphql(
  `query SensitivePublicAlbumsCount($where: AlbumsWhereInput) {
    albumsCount(where: $where)
  }`,
)
