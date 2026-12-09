import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { useLoaderData, useParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import { UserOpenRequestAwardsSection } from "~/components/requests/user-open-request-awards-section"
import { UserRequestPlansSection } from "~/components/requests/user-request-plans-section"
import { SimilarStyleCreatorsSection } from "~/components/style-creators/style-creators-shelf"
import { UserModelCard } from "~/components/user-models/user-model-card"
import { config } from "~/config"
import { ParamsError } from "~/errors/params-error"
import { Link } from "~/lib/app/locale-router"
import { loaderClient } from "~/lib/loader-client"
import { fetchPublicUserModels } from "~/lib/server/user-models.server"
import { normalizeUserModel } from "~/lib/user-models/client"
import {
  HomeNovelsWorkListItemFragment,
  HomeNovelsWorksSection,
} from "~/routes/($lang)._main._index/components/home-novels-works-section"
import { HomeWorkFragment } from "~/routes/($lang)._main._index/components/home-work-section"
import {
  UserPickupContents,
  UserPickupFragment,
} from "~/routes/($lang)._main.users.$user._index/components/user-pickup-contents"
import { UserSupportRankingSection } from "~/routes/($lang)._main.users.$user._index/components/user-support-ranking-section"
import {
  UserWorksGrid,
  UserWorksSection,
} from "~/routes/($lang)._main.users.$user._index/components/user-works-gallery"

export async function loader(props: LoaderFunctionArgs) {
  if (props.params.user === undefined) {
    throw new Response(null, { status: 404 })
  }

  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  const userIdResp = await loaderClient.query({
    query: userIdQuery,
    variables: {
      userId: decodeURIComponent(props.params.user),
    },
  })

  if (userIdResp.data.user === null) {
    throw new Response(null, { status: 404 })
  }

  const userModelsPromise = fetchPublicUserModels(props.context, {
    userId: userIdResp.data.user.id,
    sort: "popular",
    limit: 8,
  })

  const userResp = await loaderClient.query({
    query: combinedUserAndWorksQuery,
    variables: {
      offset: 0,
      limit: 16,
      userId: userIdResp.data.user.id,
      portfolioWhere: {
        userId: userIdResp.data.user.id,
        ratings: ["G", "R15"],
        orderBy: "LIKES_COUNT",
        isNowCreatedAt: true,
      },
      novelWhere: {
        userId: userIdResp.data.user.id,
        workType: "NOVEL",
        ratings: ["G", "R15"],
        orderBy: "LIKES_COUNT",
        isNowCreatedAt: true,
      },
      columnWhere: {
        userId: userIdResp.data.user.id,
        workType: "COLUMN",
        ratings: ["G", "R15"],
        orderBy: "LIKES_COUNT",
        isNowCreatedAt: true,
      },
      videoWhere: {
        userId: userIdResp.data.user.id,
        workType: "VIDEO",
        ratings: ["G", "R15"],
        orderBy: "LIKES_COUNT",
        isNowCreatedAt: true,
      },
    },
  })

  const userModels = await userModelsPromise

  return {
    userModels: userModels.models.map(normalizeUserModel),
    works: userResp.data.works,
    user: userResp.data.user,
    userId: userIdResp.data.user.id,
    novelWorks: userResp.data.novelWorks,
    columnWorks: userResp.data.columnWorks,
    videoWorks: userResp.data.videoWorks,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

export default function UserLayout() {
  const params = useParams<"user">()

  const { t } = useLingui()

  if (params.user === undefined) {
    throw new ParamsError()
  }

  const data = useLoaderData<typeof loader>()

  const isDataReady = data !== null && data.user !== null

  if (!isDataReady) {
    return null
  }

  if (!data.user) {
    return null
  }

  // 作品はサーバーで取得したものを使う（以前は表示後にブラウザで 4 種類とも取り直していた）
  const works = data.works
  const novelWorks = data.novelWorks
  const columnWorks = data.columnWorks
  const videoWorks = data.videoWorks

  const basePath = `/users/${encodeURIComponent(params.user)}`

  // 注目・最新と同じ絵が続かないようにする
  const shownWorkIds = new Set(
    [...(data.user.featuredWorks ?? []), ...(data.user.works ?? [])].map(
      (work) => work.id,
    ),
  )
  const popularWorks = works.filter((work) => !shownWorkIds.has(work.id))
  const hasContents =
    shownWorkIds.size > 0 ||
    works.length > 0 ||
    novelWorks.length > 0 ||
    columnWorks.length > 0 ||
    videoWorks.length > 0 ||
    data.userModels.length > 0

  return (
    <div className="flex w-full flex-col justify-center pb-10">
      <div className="w-full space-y-10">
        <UserRequestPlansSection userId={data.user.id} />
        <UserOpenRequestAwardsSection userId={data.user.id} />
        <UserPickupContents
          userPickupWorks={data.user.featuredWorks ?? []}
          userNewWorks={data.user.works ?? []}
          userId={data.user.id}
          worksLink={`${basePath}/posts`}
        />
        {popularWorks.length > 0 && (
          <UserWorksSection
            title={t`人気の作品`}
            link={`${basePath}/posts`}
            hasGridLayoutToggle
          >
            <UserWorksGrid works={popularWorks} />
          </UserWorksSection>
        )}
        {novelWorks.length !== 0 && (
          <HomeNovelsWorksSection
            title={t({ message: "小説", context: "Novels" })}
            works={novelWorks}
            isCropped={false}
          />
        )}
        {columnWorks.length !== 0 && (
          <HomeNovelsWorksSection
            title={t`コラム`}
            works={columnWorks}
            isCropped={false}
          />
        )}
        {videoWorks.length !== 0 && (
          <UserWorksSection title={t`動画`} link={`${basePath}/videos`}>
            <UserWorksGrid works={videoWorks} />
          </UserWorksSection>
        )}
        {data.userModels.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg">
                {t`公開しているモデル・LoRA`}
              </h2>
              <Link
                to={`${basePath}/models`}
                className="inline-flex min-h-6 items-center text-muted-foreground text-sm hover:text-foreground"
              >
                {t`すべて見る`}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {data.userModels.slice(0, 4).map((model) => (
                <UserModelCard key={model.id} model={model} />
              ))}
            </div>
          </section>
        )}
        {!hasContents && (
          <p className="py-12 text-center text-muted-foreground text-sm">
            {t`まだ作品がありません`}
          </p>
        )}
        {/* この作家が好きな人へ（似た絵柄の作家。お題以外の作品が少ない人は出ない） */}
        <SimilarStyleCreatorsSection userId={data.user.id} />
        <UserSupportRankingSection
          targetUserId={data.user.id}
          targetUserLogin={decodeURIComponent(params.user)}
        />
      </div>
    </div>
  )
}

const userIdQuery = graphql(
  `query UserId($userId: ID!) {
    user(id: $userId) {
      id
    }
  }`,
)

const combinedUserAndWorksQuery = graphql(
  `query CombinedUserAndWorks(
    $userId: ID!,
    $offset: Int!,
    $limit: Int!,
    $portfolioWhere: WorksWhereInput!,
    $novelWhere: WorksWhereInput!,
    $columnWhere: WorksWhereInput!,
    $videoWhere: WorksWhereInput!
  ) {
    user(id: $userId) {
      id
      ...UserPickup
    }
    works(offset: $offset, limit: $limit, where: $portfolioWhere) {
      ...HomeWork
    }
    novelWorks: works(offset: $offset, limit: $limit, where: $novelWhere) {
      ...HomeNovelsWorkListItem
    }
    columnWorks: works(offset: $offset, limit: $limit, where: $columnWhere) {
      ...HomeWork
    }
    videoWorks: works(offset: $offset, limit: $limit, where: $videoWhere) {
      ...HomeWork
    }
  }`,
  [HomeWorkFragment, HomeNovelsWorkListItemFragment, UserPickupFragment],
)
