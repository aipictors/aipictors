import { useLingui } from "@lingui/react/macro"
import { useApolloClient, useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { LoaderIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button, type ButtonProps } from "~/components/ui/button"

type Props = {
  id: string
  isBlocked: boolean
  onChange?: (nextValue: boolean) => void
} & Pick<ButtonProps, "variant">

export function UserBlockButton(props: Props) {
  const { t } = useLingui()
  const apolloClient = useApolloClient()
  const [block, { loading: isBlockLoading }] = useMutation(blockUserMutation)
  const [unBlock, { loading: isUnBlockLoading }] =
    useMutation(unBlockUserMutation)

  const [isLoading, setIsLoading] = useState(false)

  const isBlocked = props.isBlocked

  const updateBlockedState = (nextValue: boolean) => {
    props.onChange?.(nextValue)
    apolloClient.cache.modify({
      id: apolloClient.cache.identify({ __typename: "UserNode", id: props.id }),
      fields: {
        isBlocked() {
          return nextValue
        },
      },
    })
  }

  const blockUser = async () => {
    setIsLoading(true)
    updateBlockedState(true)
    try {
      await block({
        variables: {
          input: {
            userId: props.id,
          },
        },
      })
      toast(t`ユーザーをブロックしました`)
    } catch {
      updateBlockedState(false)
      toast(t`ブロックの設定に失敗しました`)
    } finally {
      setIsLoading(false)
    }
  }

  const unBlockUser = async () => {
    setIsLoading(true)
    updateBlockedState(false)
    try {
      await unBlock({
        variables: {
          input: {
            userId: props.id,
          },
        },
      })
      toast(t`ユーザーのブロックを解除しました`)
    } catch {
      updateBlockedState(true)
      toast(t`ブロックの設定に失敗しました`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button
      variant={props.variant ?? "secondary"}
      onClick={isBlocked ? unBlockUser : blockUser}
    >
      {isLoading || isBlockLoading || isUnBlockLoading ? (
        <span className="ml-2 animate-spin">
          <LoaderIcon />
        </span>
      ) : isBlocked ? (
        t`ブロック解除`
      ) : (
        t`ブロック`
      )}
    </Button>
  )
}

const blockUserMutation = graphql(
  `mutation blockUser($input: BlockUserInput!) {
    blockUser(input: $input) {
      id
      isBlocked
    }
  }`,
)

const unBlockUserMutation = graphql(
  `mutation unBlockUser($input: UnblockUserInput!) {
    unblockUser(input: $input) {
      id
      isBlocked
    }
  }`,
)
