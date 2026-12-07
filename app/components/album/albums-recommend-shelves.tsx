import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { type FragmentOf, graphql, type VariablesOf } from "gql.tada"
import { useContext } from "react"
import {
  PublicAlbumCard,
  PublicAlbumListItemFragment,
} from "~/components/album/public-album-list"
import {
  type AlbumsTypeParam,
  toAlbumsWorkType,
} from "~/components/album/albums-index-params"
import { ShelfTracker } from "~/components/shelf-tracker"
import { AuthContext } from "~/contexts/auth-context"
import { useRecommendTags } from "~/hooks/use-recommend-tags"
import { Link } from "~/lib/app/locale-router"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { isFeaturableSensitiveText } from "~/utils/sensitive-tag-filter"
import { HomeSectionHeading } from "~/routes/($lang)._main._index/components/home-section-heading"

type Album = FragmentOf<typeof PublicAlbumListItemFragment>

type AlbumsWhere = NonNullable<VariablesOf<typeof albumsShelfQuery>["where"]>

const SHELF_LIMIT = 12

/** タグの棚の数 */
const TAG_SHELF_COUNT = 3

/** タグの棚を出す最少の件数（1・2 件だけの棚は出さない） */
const TAG_SHELF_MIN = 3

type Props = {
  isSensitive: boolean
  type: AlbumsTypeParam | null
  ratings: IntrospectionEnum<"AlbumRating">[]
  /** 一覧の URL（?tag= や ?orderBy= を付けて「すべて見る」に使う） */
  toListHref: (params: Record<string, string | null>) => string
}

/**
 * シリーズ一覧の上の、おすすめの棚
 * あなたにおすすめ（いいねの傾向のタグ） → #タグ を含むシリーズ（3 つ） → 新着 → 人気 → タグでさがす
 * 見る人ごとに変わるので、画面で取る（ページの HTML はだれにでも同じ）
 */
export function AlbumsRecommendShelves(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const workType = toAlbumsWorkType(props.type)
  const tags = useRecommendTags({
    isSensitive: props.isSensitive,
    workType: workType ?? "WORK",
    shelfCount: TAG_SHELF_COUNT,
  })
  const baseWhere: AlbumsWhere = {
    ratings: props.ratings,
    ...(workType && { workType }),
    sort: "DESC",
    needsThumbnailImage: true,
    needInspected: false,
  }
  const personalTags = tags.viewerTags.slice(0, 8)
  const personal = useAlbumsShelf(
    { ...baseWhere, tagNames: personalTags, orderBy: "LIKES_COUNT" },
    !authContext.isLoggedIn || personalTags.length === 0,
  )
  const tag0 = tags.shelfTags[0]
  const tag1 = tags.shelfTags[1]
  const tag2 = tags.shelfTags[2]
  const tagShelves = [
    { tag: tag0, result: useTagShelf(baseWhere, tag0?.name) },
    { tag: tag1, result: useTagShelf(baseWhere, tag1?.name) },
    { tag: tag2, result: useTagShelf(baseWhere, tag2?.name) },
  ]
  const newest = useAlbumsShelf({ ...baseWhere, orderBy: "DATE_CREATED" })
  const popular = useAlbumsShelf({ ...baseWhere, orderBy: "LIKES_COUNT" })

  const prefix = props.isSensitive ? "r18_albums" : "albums"
  // 上の棚に出したシリーズは下の棚で繰り返さない（ただし棚が空にならないように 4 件は残す）
  // R18 では、題名が未成年を連想させるシリーズを選んで見せる棚に出さない（一覧には残る）
  const shown = new Set<string>()
  const pick = (allAlbums: Album[], min = 1) => {
    const albums = props.isSensitive
      ? allAlbums.filter((album) => isFeaturableSensitiveText(album.title))
      : allAlbums
    if (albums.length < min) return []
    const fresh = albums.filter((album) => !shown.has(album.id))
    const list = fresh.length >= 4 ? fresh : albums
    for (const album of list) shown.add(album.id)
    return list
  }

  const typeLabel =
    props.type === "novel"
      ? t`小説のシリーズ`
      : props.type === "column"
        ? t`コラムのシリーズ`
        : t`シリーズ`

  return (
    <div className="space-y-6">
      {personalTags.length > 0 && (
        <AlbumsShelf
          name={`${prefix}_personal`}
          title={t`あなたにおすすめの${typeLabel}`}
          description={t`いいねした作品によく付いているタグから選びました`}
          albums={pick(personal.albums)}
          isLoading={personal.isLoading}
        />
      )}
      {tagShelves.map(({ tag, result }) =>
        tag ? (
          <AlbumsShelf
            key={tag.name}
            name={`${prefix}_tag`}
            title={
              tag.isPersonal
                ? t`#${tag.name} を含むあなたにおすすめの${typeLabel}`
                : t`#${tag.name} の${typeLabel}`
            }
            link={props.toListHref({ tag: tag.name, page: null })}
            albums={pick(result.albums, TAG_SHELF_MIN)}
            isLoading={result.isLoading}
          />
        ) : null,
      )}
      <AlbumsShelf
        name={`${prefix}_new`}
        title={t`新着の${typeLabel}`}
        link={props.toListHref({ orderBy: "DATE_CREATED", page: null })}
        albums={pick(newest.albums)}
        isLoading={newest.isLoading}
      />
      <AlbumsShelf
        name={`${prefix}_popular`}
        title={t`人気の${typeLabel}`}
        link={props.toListHref({ orderBy: "LIKES_COUNT", page: null })}
        albums={pick(popular.albums)}
        isLoading={popular.isLoading}
      />
      {tags.chipTags.length > 0 && (
        <section className="space-y-2.5">
          <HomeSectionHeading title={t`タグでさがす`} />
          <ul className="flex flex-wrap gap-2">
            {tags.chipTags.map((tag) => (
              <li key={tag}>
                <Link
                  to={props.toListHref({ tag, page: null })}
                  className="block rounded-full bg-muted px-3 py-1 text-sm hover:bg-muted/70"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function useAlbumsShelf(where: AlbumsWhere, skip = false) {
  const { data, loading } = useQuery(albumsShelfQuery, {
    skip,
    variables: { offset: 0, limit: SHELF_LIMIT, where },
    fetchPolicy: "cache-first",
    errorPolicy: "all",
    ssr: false,
  })
  return { albums: data?.albums ?? [], isLoading: !skip && loading }
}

function useTagShelf(baseWhere: AlbumsWhere, tag: string | undefined) {
  return useAlbumsShelf(
    { ...baseWhere, tagNames: tag ? [tag] : [], orderBy: "LIKES_COUNT" },
    tag === undefined,
  )
}

/** 横に流すシリーズの棚（読み込み中は同じ高さの枠を出し、空なら出さない） */
function AlbumsShelf(props: {
  name: string
  title: string
  description?: string
  link?: string
  albums: Album[]
  isLoading: boolean
}) {
  const { t } = useLingui()
  if (!props.isLoading && props.albums.length === 0) return null
  return (
    <ShelfTracker name={props.name}>
      <section className="space-y-2.5">
        <HomeSectionHeading
          title={props.title}
          description={props.description}
          link={props.link}
          linkLabel={t`すべて見る`}
        />
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
          {props.albums.length === 0
            ? Array.from({ length: 4 }, (_, i) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: 中身のない仮の枠
                  key={i}
                  className="h-64 w-44 shrink-0 animate-pulse rounded-2xl border bg-muted/50 sm:w-56"
                />
              ))
            : props.albums.map((album) => (
                <div
                  key={album.id}
                  className="w-44 shrink-0 snap-start sm:w-56"
                >
                  <PublicAlbumCard album={album} />
                </div>
              ))}
        </div>
      </section>
    </ShelfTracker>
  )
}

const albumsShelfQuery = graphql(
  `query AlbumsShelf($offset: Int!, $limit: Int!, $where: AlbumsWhereInput) {
    albums(offset: $offset, limit: $limit, where: $where) {
      ...PublicAlbumListItem
    }
  }`,
  [PublicAlbumListItemFragment],
)
