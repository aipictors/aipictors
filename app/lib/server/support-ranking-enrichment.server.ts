import { graphql } from "gql.tada"
import { loaderClient } from "~/lib/loader-client"

type SupportRankingItemWithUser = {
  rank: number
  userId: string
  coinAmount: number
  ptAmount: number
  freePtAmount: number
  premiumPtAmount: number
  transferCount: number
  isAnonymous?: boolean
  iconUrl?: string | null
  userName?: string | null
  userLogin?: string | null
}

const ANONYMOUS_SUPPORT_USER_ID = "__anonymous__"

export async function enrichSupportRankingItems<
  T extends SupportRankingItemWithUser,
>(items: T[]): Promise<T[]> {
  const uniqueUserIds = Array.from(
    new Set(
      items
        .filter(
          (item) =>
            item.isAnonymous !== true &&
            item.userId !== ANONYMOUS_SUPPORT_USER_ID,
        )
        .map((item) => item.userId),
    ),
  )

  const userMap = await loadSupportUsers(uniqueUserIds)

  return items.map((item) => {
    if (
      item.isAnonymous === true ||
      item.userId === ANONYMOUS_SUPPORT_USER_ID
    ) {
      return {
        ...item,
        userId: ANONYMOUS_SUPPORT_USER_ID,
        iconUrl: null,
        userName: "匿名",
        userLogin: null,
      }
    }

    const user = userMap.get(item.userId)

    return {
      ...item,
      iconUrl: user?.iconUrl ?? item.iconUrl ?? null,
      userName: user?.name ?? item.userName ?? null,
      userLogin: user?.login ?? item.userLogin ?? null,
    }
  })
}

/** 推した人のユーザー（読めなかった人は null） */
const loadSupportUsers = async (userIds: string[]) => {
  const users = await Promise.all(
    userIds.map(async (userId) => {
      try {
        const response = await loaderClient.query({
          query: supportRankingUserQuery,
          variables: { userId },
          fetchPolicy: "no-cache",
        })

        return [userId, response.data.user] as const
      } catch {
        return [userId, null] as const
      }
    }),
  )
  return new Map(users)
}

type ReceivedTransfer = {
  senderUserId: string
  isAnonymous?: boolean
}

/**
 * 受け取り履歴の 1 件ごとに、推してくれた人の名前・アイコン・ログイン名を足す（匿名の推しは null のまま）
 */
export async function enrichReceivedTransfers<T extends ReceivedTransfer>(
  items: T[],
): Promise<
  (T & {
    senderName: string | null
    senderIconUrl: string | null
    senderLogin: string | null
  })[]
> {
  const isAnonymous = (item: T) =>
    item.isAnonymous === true || item.senderUserId === ANONYMOUS_SUPPORT_USER_ID
  const userMap = await loadSupportUsers(
    Array.from(
      new Set(
        items
          .filter((item) => !isAnonymous(item))
          .map((item) => String(item.senderUserId)),
      ),
    ),
  )
  return items.map((item) => {
    const user = isAnonymous(item)
      ? null
      : userMap.get(String(item.senderUserId))
    return {
      ...item,
      isAnonymous: isAnonymous(item),
      senderName: user?.name ?? null,
      senderIconUrl: user?.iconUrl ?? null,
      senderLogin: user?.login ?? null,
    }
  })
}

const supportRankingUserQuery = graphql(
  `query SupportRankingUser($userId: ID!) {
    user(id: $userId) {
      id
      login
      name
      iconUrl
    }
  }`,
)
