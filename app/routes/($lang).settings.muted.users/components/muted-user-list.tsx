import { useLingui } from "@lingui/react/macro"
import { useMutation, useSuspenseQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { UserXIcon } from "lucide-react"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { SettingsEmptyState } from "~/routes/($lang).settings/components/settings-section"
import { MutedUser } from "~/routes/($lang).settings.muted.users/components/muted-user"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

export function MutedUserList() {
  const { t } = useLingui()
  const appContext = useContext(AuthContext)

  const { data = null, refetch } = useSuspenseQuery(viewerMutedUsersQuery, {
    skip: appContext.isLoading,
    variables: { offset: 0, limit: 128 },
  })

  const [mutation] = useMutation(unmuteUserMutation)

  const handleUnmute = async (userID: string) => {
    await mutation({
      variables: {
        input: {
          userId: userID,
        },
      },
    })
    await refetch()
  }

  return (
    <>
      {data?.viewer?.mutedUsers.length === 0 && (
        <SettingsEmptyState
          icon={<UserXIcon />}
          title={t`ミュートしているユーザはいません`}
          description={t`ユーザーページの「…」からミュートすると、ここに並びます。`}
        />
      )}
      <div className="space-y-2">
        {data?.viewer?.mutedUsers.map((user) => (
          <MutedUser
            key={user.id}
            name={user.name}
            login={user.login}
            iconImageURL={withIconUrlFallback(user.iconUrl)}
            onClick={() => handleUnmute(user.id)}
          />
        ))}
      </div>
    </>
  )
}

const viewerMutedUsersQuery = graphql(
  `query ViewerMutedUsers($offset: Int!, $limit: Int!) {
    viewer {
      id
      mutedUsers(offset: $offset, limit: $limit) {
        id
        nanoid
        login
        name
        iconUrl
        isFollowee
        isFollower
        iconUrl
      }
    }
  }`,
)

const _userSettingQuery = graphql(
  `query UserSetting {
    userSetting {
      isShowingMutedUsersComments
      isShowingMutedUsersWorks
    }
  }`,
)

const unmuteUserMutation = graphql(
  `mutation UnmuteUser($input: UnmuteUserInput!) {
    unmuteUser(input: $input) {
      id
      isMuted
    }
  }`,
)

const _updateUserSettingMutation = graphql(`
  mutation UpdateUserSetting($input: UpdateUserSettingInput!) {
    updateUserSetting(input: $input) {
      isShowingMutedUsersComments
      isShowingMutedUsersWorks
    }
  }
`)
