import { useLingui } from "@lingui/react/macro"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { Button } from "~/components/ui/button"
import { useMutation, useQuery } from "@apollo/client/index"
import { toast } from "sonner"
import { Loader2Icon } from "lucide-react"
import { graphql } from "gql.tada"

type Props = {
  workId: string
  ownerUserId: string
  isRecommended: boolean
}

export function RecommendButton(props: Props) {
  const { t, i18n } = useLingui()

  const authContext = useContext(AuthContext)

  const { data: pass } = useQuery(viewerCurrentPassQuery, {
    skip: authContext.isNotLoggedIn || authContext.isLoading,
  })

  const passData = pass?.viewer?.currentPass

  const isSubscriptionUser =
    passData?.type === "LITE" ||
    passData?.type === "STANDARD" ||
    passData?.type === "PREMIUM"

  const isLitePlanUser = passData?.type === "LITE"

  const [isRecommended, setIsRecommended] = useState(props.isRecommended)

  useEffect(() => {
    setIsRecommended(props.isRecommended)
  }, [props.isRecommended])

  const [deleteRecommend, { loading: isDeleting }] = useMutation(
    deleteRecommendedWorkMutation,
  )

  const [createRecommend, { loading: isCreating }] = useMutation(
    createRecommendedWorkMutation,
  )

  const onDeleteRecommend = async () => {
    try {
      await deleteRecommend({
        variables: {
          input: {
            workId: props.workId,
          },
        },
      })
      setIsRecommended(false)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
    }
  }

  const onCreateRecommend = async () => {
    if (authContext.isNotLoggedIn) {
      toast(t`ログインしてください`)
      return
    }
    if (!isSubscriptionUser) {
      toast(
        t`作品を推薦して、注目度をアップできます！Aipictors＋ユーザのみ対応しています`,
      )
      return
    }

    if (isLitePlanUser && props.ownerUserId !== authContext.userId) {
      toast(t`ライトプランユーザは自身の作品のみ推薦できます`)
      return
    }

    try {
      await createRecommend({
        variables: {
          input: {
            workId: props.workId,
          },
        },
      })
      setIsRecommended(true)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
    }
  }

  return (
    <>
      {isRecommended ? (
        <Button
          key={props.workId}
          onClick={onDeleteRecommend}
          variant={"secondary"}
        >
          {isDeleting ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <p className="font-bold">{t`推薦済み`}</p>
          )}
        </Button>
      ) : (
        <Button
          key={props.workId}
          onClick={onCreateRecommend}
          variant={"secondary"}
        >
          {isCreating ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <p className="font-bold">{t`推薦`}</p>
          )}
        </Button>
      )}
    </>
  )
}

const createRecommendedWorkMutation = graphql(
  `mutation CreateRecommendedWork($input: CreateRecommendedWorkInput!) {
    createRecommendedWork(input: $input) {
      id
    }
  }`,
)

const deleteRecommendedWorkMutation = graphql(
  `mutation DeleteRecommendedWork($input: DeleteRecommendedWorkInput!) {
    deleteRecommendedWork(input: $input)
  }`,
)

const viewerCurrentPassQuery = graphql(
  `query ViewerCurrentPass {
    viewer {
      id
      currentPass {
        id
        type
      }
    }
  }`,
)
