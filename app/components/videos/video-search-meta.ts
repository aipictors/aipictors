import { META, type MetaData } from "~/config"
import type { VideoSearchData } from "~/components/videos/video-search-loader.server"

/**
 * 動画を探すページのメタ情報
 * 条件なしの 1 ページ目と 2 ページ目以降だけを検索エンジンに載せる（条件つきは同じ動画の並べ替えなので載せない）
 */
export const toVideoSearchMeta = (
  data: VideoSearchData | undefined,
  options: { isSensitive?: boolean } = {},
): MetaData => {
  const base = META[options.isSensitive ? "SENSITIVE_VIDEOS" : "VIDEOS"] ?? {}
  const isDefaultList =
    data === undefined ||
    (data.q === "" &&
      data.tag === "" &&
      data.tool === null &&
      data.period === "all" &&
      data.length === "all" &&
      data.sort === "popular")

  return {
    ...base,
    pageNumber: (data?.page ?? 0) + 1,
    image: data?.works[0]?.smallThumbnailImageURL || undefined,
    isIndex: isDefaultList,
  }
}
