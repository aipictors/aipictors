import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { msg } from "@lingui/core/macro"
import { graphql } from "gql.tada"
import { Suspense } from "react"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { config, META } from "~/config"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { loaderClient } from "~/lib/loader-client"
import { ReviewPage } from "~/routes/($lang)._main.review-2026.$user/components/review-page"
import { toYearReviewCardUrl } from "~/lib/year-review-share"
import { createMeta } from "~/utils/create-meta"

/**
 * X などで大きなカード（アイコン・名前・投稿数・もらったいいね）が出るように、OGP を入れる
 */
export async function loader(props: LoaderFunctionArgs) {
  const userId = props.params.user
  if (userId === undefined || !/^\d+$/.test(userId)) {
    throw new Response(null, { status: 404 })
  }
  try {
    const result = await loaderClient.query({
      query: reviewShareQuery,
      variables: { userId },
    })
    const user = result.data?.user
    const review = result.data?.yearReview
    if (!user || !review) return { share: null }
    return {
      share: {
        name: user.name,
        worksCount: review.worksCount,
        likesCount: review.likesCount,
        image: toYearReviewCardUrl({
          userId,
          worksCount: review.worksCount,
          lang: props.params.lang,
        }),
      },
    }
  } catch {
    return { share: null }
  }
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const share = props.data?.share
  if (!share) {
    return createMeta(META.YEAR_REVIEW_2026, undefined, props.params.lang)
  }
  const i18n = getLinguiI18nForLang(props.params.lang)
  const { name, worksCount, likesCount } = share
  const title = i18n._(msg`${name}さんの2026年の振り返り`)
  const description =
    worksCount > 0
      ? i18n._(
          msg`2026年に ${worksCount} 作品を投稿して、${likesCount} 個のいいねをもらいました。Aipictorsであなたの2026年も振り返ろう`,
        )
      : i18n._(msg`Aipictorsであなたの2026年も振り返ろう`)
  return createMeta(
    {
      ...META.YEAR_REVIEW_2026,
      title,
      enTitle: title,
      description,
      enDescription: description,
      image: share.image,
      isIndex: false,
    },
    undefined,
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.short,
})

/**
 * 2026年の振り返り（/review-2026/:ユーザーID）
 */
export default function Review2026() {
  return (
    <Suspense fallback={<AppLoadingPage />}>
      <ReviewPage />
    </Suspense>
  )
}

const reviewShareQuery = graphql(
  `query YearReviewShareMeta($userId: ID!) {
    user(id: $userId) {
      id
      name
    }
    yearReview(userId: $userId, year: 2026) {
      worksCount
      likesCount
    }
  }`,
)
