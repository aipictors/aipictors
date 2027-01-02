import type { ApolloCache } from "@apollo/client/index"
import { graphql } from "gql.tada"

const stickerDownloadedFragment = graphql(
  `fragment StickerDownloaded on StickerNode {
    isDownloaded
  }`,
)

/**
 * マイスタンプに追加した・外したことを、取得済みのスタンプに書き戻す。
 * 書き戻さないと、ほかのスタンプのページから戻ったときに前の状態のボタンが出る
 */
export function writeStickerDownloadedCache(
  cache: ApolloCache<unknown>,
  stickerId: string,
  isDownloaded: boolean,
): void {
  cache.writeFragment({
    id: cache.identify({ __typename: "StickerNode", id: stickerId }),
    fragment: stickerDownloadedFragment,
    data: { isDownloaded },
  })
}
