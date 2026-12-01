import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { useLoaderData, useParams, useRevalidator } from "@remix-run/react"
import { graphql } from "gql.tada"
import { ChevronRightIcon, PlusIcon } from "lucide-react"
import { useContext } from "react"
import { SensitiveToggle } from "~/components/sensitive/sensitive-toggle"
import { Button } from "~/components/ui/button"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { loaderClient } from "~/lib/loader-client"
import { createUserTabMeta } from "~/routes/($lang)._main.users.$user/user-tab-meta"
import {
  UserAlbumList,
  UserAlbumListItemFragment,
} from "~/routes/($lang)._main.users.$user.albums/components/user-album-list"
import { CreateAlbumDialog } from "~/routes/($lang).my._index/components/create-album-dialog"

export async function loader(props: LoaderFunctionArgs) {
  if (props.params.user === undefined) {
    throw new Response(null, { status: 404 })
  }

  const userIdResp = await loaderClient.query({
    query: userIdQuery,
    variables: {
      userId: decodeURIComponent(props.params.user),
    },
  })

  if (userIdResp.data.user === null) {
    throw new Response(null, { status: 404 })
  }

  const [albumsResp, r18AlbumsCountResp] = await Promise.all([
    loaderClient.query({
      query: userAlbumsQuery,
      variables: {
        offset: 0,
        limit: 32,
        where: {
          ownerUserId: userIdResp.data.user.id,
          ratings: ["G", "R15"],
          needInspected: false,
          // 作品がすべて削除・非公開のシリーズは除く（タブの数字と同じ条件）
          hasWorks: true,
        },
      },
    }),
    // R18 の作品を 1 つでも入れたシリーズは R18 になり、全年齢のページには出ない。
    // ダッシュボードには出るのでシリーズが消えたように見えていた。数を取って R18 のページへ案内する
    loaderClient.query({
      query: userR18AlbumsCountQuery,
      variables: { userId: userIdResp.data.user.id },
    }),
  ])

  return {
    ownerLogin: decodeURIComponent(props.params.user),
    albums: albumsResp.data.albums,
    r18AlbumsCount: r18AlbumsCountResp.data.r18AlbumsCount,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

export default function UserAlbums() {
  const authContext = useContext(AuthContext)
  const params = useParams()
  const revalidator = useRevalidator()
  const data = useLoaderData<typeof loader>()
  const { t } = useLingui()

  const ownerLogin = params.user
    ? decodeURIComponent(params.user)
    : data.ownerLogin
  const isOwnAlbumsPage =
    authContext.isLoggedIn && authContext.login === ownerLogin

  const albums = data.albums

  if (albums === null) {
    return
  }

  return (
    <UserAlbumList
      albums={albums}
      notice={
        data.r18AlbumsCount > 0 && (
          <SensitiveToggle
            targetUrl={`/r/users/${ownerLogin}/albums`}
            renderTrigger={({ onToggle }) => (
              <button
                type="button"
                onClick={onToggle}
                className="flex w-fit items-center gap-1 text-muted-foreground text-xs hover:text-foreground hover:underline"
              >
                {t`R18 のシリーズ ${data.r18AlbumsCount} 件は R18 のページで見られます`}
                <ChevronRightIcon className="size-3.5" />
              </button>
            )}
          />
        )
      }
      action={
        isOwnAlbumsPage && (
          <CreateAlbumDialog
            refetch={() => {
              revalidator.revalidate()
            }}
          >
            <Button size="sm" className="gap-1.5 rounded-full">
              <PlusIcon className="size-4" />
              {t`シリーズを作成`}
            </Button>
          </CreateAlbumDialog>
        )
      }
    />
  )
}

export const userAlbumsQuery = graphql(
  `query UserAlbums($offset: Int!, $limit: Int!, $where: AlbumsWhereInput!) {
    albums(offset: $offset, limit: $limit, where: $where) {
      ...UserAlbumListItem
    }
  }`,
  [UserAlbumListItemFragment],
)

const userR18AlbumsCountQuery = graphql(
  `query UserR18AlbumsCount($userId: ID!) {
    r18AlbumsCount: albumsCount(where: { ownerUserId: $userId, ratings: [R18, R18G], isSensitive: true, needInspected: false, hasWorks: true })
  }`,
)

const userIdQuery = graphql(
  `query UserId($userId: ID!) {
    user(id: $userId) {
      id
    }
  }`,
)

export const meta = createUserTabMeta("シリーズ", "Series")
