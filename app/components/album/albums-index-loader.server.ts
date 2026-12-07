import {
  ALBUMS_PER_PAGE,
  parseAlbumsIndexParams,
  toAlbumsWhere,
} from "~/components/album/albums-index-params"
import {
  AlbumsIndexCountQuery,
  AlbumsIndexQuery,
} from "~/components/album/albums-index-query"
import { loaderClient } from "~/lib/loader-client"
import {
  SERVER_ALBUMS_RATINGS,
  SERVER_SENSITIVE_ALBUMS_RATINGS,
} from "~/routes/($lang).albums._index/albums-rating"

/**
 * シリーズ一覧のデータ（全年齢の /albums と R18 の /r/albums で同じ作り）
 * だれにでも同じ HTML を返すので、全年齢は全年齢と R-15、R18 は R18 だけ。
 * 一覧の上の「R-15」「R18G」ボタンや閲覧者の設定・フォロー中・お気に入りは画面で取り直す
 */
export async function loadAlbumsIndex(
  request: Request,
  options: { isSensitive?: boolean } = {},
) {
  const isSensitive = options.isSensitive === true
  const params = parseAlbumsIndexParams(new URL(request.url).searchParams)
  const ratings = isSensitive
    ? SERVER_SENSITIVE_ALBUMS_RATINGS
    : SERVER_ALBUMS_RATINGS

  // フォロー中・お気に入りは見る人ごとに違うので、画面で取る
  if (params.followingOnly || params.favoritesOnly) {
    return { ...params, isSensitive, albums: [], albumsCount: 0 }
  }

  const where = toAlbumsWhere(params, ratings)
  const [albumsResp, countResp] = await Promise.all([
    loaderClient.query({
      query: AlbumsIndexQuery,
      variables: {
        offset: params.page * ALBUMS_PER_PAGE,
        limit: ALBUMS_PER_PAGE,
        where,
      },
    }),
    loaderClient.query({
      query: AlbumsIndexCountQuery,
      variables: { where },
    }),
  ])

  return {
    ...params,
    isSensitive,
    albums: albumsResp.data.albums ?? [],
    albumsCount: countResp.data.albumsCount,
  }
}

export type AlbumsIndexData = Awaited<ReturnType<typeof loadAlbumsIndex>>
