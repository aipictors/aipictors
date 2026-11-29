import { useLingui } from "@lingui/react/macro"
import { isApolloError } from "@apollo/client/errors"
import { useMutation, useSuspenseQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { AuthContext } from "~/contexts/auth-context"
import { isValidUserLogin } from "~/utils/is-valid-user-login"

const isValidLogin = isValidUserLogin

export function AccountLoginForm() {
  const appContext = useContext(AuthContext)
  const { t } = useLingui()

  const { data = null } = useSuspenseQuery(viewerUserQuery, {
    skip: appContext.isLoading,
  })

  const [userId, setUserId] = useState("")
  const [mutation, { loading }] = useMutation(updateAccountLoginMutation)

  const handleSubmit = async () => {
    if (!isValidLogin(userId)) {
      toast(t`ユーザIDは半角英字を含み、英数字・「_」「-」のみ使用可能です`)
      return
    }

    try {
      await mutation({
        variables: {
          input: { login: userId },
        },
      })
      setUserId("")
      // トークンに保持している login を新しいユーザIDに更新する
      await appContext.refresh()
      toast(t`ユーザIDを変更しました`)
    } catch (error) {
      if (error instanceof Error && isApolloError(error)) {
        toast(t`ユーザIDの変更に失敗しました`)
      }
    }
  }

  const isIdValid = userId === "" || isValidLogin(userId)

  return (
    <div className="w-full space-y-4">
      <div className="space-y-2">
        <p>{t`現在のユーザID`}</p>
        <Input
          readOnly
          value={data?.viewer?.user?.login}
          placeholder={t`ユーザID`}
        />
      </div>

      <div className="space-y-2">
        <p>{t`新しいユーザID`}</p>
        <Input
          value={userId}
          placeholder={t`ユーザID`}
          onChange={(e) => setUserId(e.target.value)}
          /* 無効時は枠線を赤くするなど UI で即時フィードバック */
          className={!isIdValid ? "border-red-500 focus:ring-red-500" : ""}
          /* ブラウザ側でも最低限の制約を掛ける */
          pattern="[A-Za-z0-9_-]+"
          title={t`半角英字を含み、英数字・アンダースコア・ハイフンのみ使用可`}
        />
      </div>

      <Button
        disabled={loading || !isValidLogin(userId)}
        onClick={handleSubmit}
      >
        {t`変更を保存`}
      </Button>
    </div>
  )
}

const viewerUserQuery = graphql(/* GraphQL */ `
  query ViewerUser {
    viewer {
      id
      user {
        id
        login
      }
    }
  }
`)

const updateAccountLoginMutation = graphql(/* GraphQL */ `
  mutation UpdateAccountLogin($input: UpdateAccountLoginInput!) {
    updateAccountLogin(input: $input) {
      id
      login
    }
  }
`)
