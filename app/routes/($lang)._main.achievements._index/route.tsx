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
import {
  toAchievementCardLang,
  toAchievementShareCardUrl,
} from "~/lib/achievements/achievement-share"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { loaderClient } from "~/lib/loader-client"
import { AchievementsPage } from "~/routes/($lang)._main.achievements._index/components/achievements-page"
import { createMeta } from "~/utils/create-meta"

/**
 * ?user=ID のときは、X などで大きなカード（アイコン・名前・実績レベル・達成数）が出るようにする
 */
export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const userId = url.searchParams.get("user")
  const highlight = url.searchParams.get("highlight")
  if (userId === null || !/^\d+$/.test(userId)) {
    return { share: null }
  }
  try {
    const result = await loaderClient.query({
      query: achievementShareQuery,
      variables: { userId },
    })
    const user = result.data?.user
    const summary = result.data?.achievementSummary
    if (!user || !summary) {
      return { share: null }
    }
    // ページの言語（/en/… など）に合わせて、カードの文言と実績名を英語にする
    const lang = toAchievementCardLang(props.params.lang)
    const highlightItem =
      highlight === null
        ? null
        : (summary.featured.find((item) => item.key === highlight) ?? null)
    const highlightName =
      highlightItem === null
        ? null
        : lang === "en"
          ? highlightItem.enName
          : highlightItem.name
    return {
      share: {
        name: user.name,
        level: summary.level,
        unlockedCount: summary.unlockedCount,
        totalCount: summary.totalCount,
        highlightName,
        image: toAchievementShareCardUrl({
          userId,
          unlockedCount: summary.unlockedCount,
          highlight,
          lang,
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
    return createMeta(META.ACHIEVEMENTS, undefined, props.params.lang)
  }
  const i18n = getLinguiI18nForLang(props.params.lang)
  const { name, level, unlockedCount, totalCount, highlightName } = share
  const title = i18n._(
    msg`${name}さんの実績 Lv.${level}（${unlockedCount}/${totalCount}）`,
  )
  const description = highlightName
    ? i18n._(
        msg`${name}さんが実績「${highlightName}」を達成しました！投稿・いいね・毎日のログインでバッジを集めよう`,
      )
    : i18n._(
        msg`${name}さんは実績を ${unlockedCount} 個達成しています。投稿・いいね・毎日のログインでバッジを集めよう`,
      )
  return createMeta(
    {
      ...META.ACHIEVEMENTS,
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
 * 実績（?user=ユーザーID で他の人の実績、?highlight=キー でその実績を開く）
 */
export default function Achievements() {
  return (
    <Suspense fallback={<AppLoadingPage />}>
      <AchievementsPage />
    </Suspense>
  )
}

const achievementShareQuery = graphql(
  `query AchievementShareMeta($userId: ID!) {
    user(id: $userId) {
      id
      name
    }
    achievementSummary(userId: $userId) {
      level
      unlockedCount
      totalCount
      featured {
        key
        name
        enName
      }
    }
  }`,
)
