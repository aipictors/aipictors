import { graphql } from "gql.tada"
import { PublicAlbumListItemFragment } from "~/components/album/public-album-list"

export const AlbumsIndexQuery = graphql(
  `query PublicAlbums($offset: Int!, $limit: Int!, $where: AlbumsWhereInput) {
    albums(offset: $offset, limit: $limit, where: $where) {
      ...PublicAlbumListItem
    }
  }`,
  [PublicAlbumListItemFragment],
)

export const AlbumsIndexCountQuery = graphql(
  `query PublicAlbumsCount($where: AlbumsWhereInput) {
    albumsCount(where: $where)
  }`,
)
