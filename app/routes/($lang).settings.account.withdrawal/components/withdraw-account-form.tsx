import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { isApolloError } from "@apollo/client/errors"
import { useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { AlertTriangle } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { LeaveSurveyFields } from "~/components/leave-survey-fields"
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { logoutFirebase } from "~/utils/auth-session-backup"
import type { LeaveSurveyAnswer } from "~/utils/leave-survey"
import { resetCookieLoginToken } from "~/utils/reset-cookie-login-token"

export function WithdrawAccountForm(props: {
  /** 退会の理由（任意。選ばなくても退会できる） */
  answer: LeaveSurveyAnswer
  onAnswerChange: (answer: LeaveSurveyAnswer) => void
  /** 退会の直前に呼ぶ（理由のアンケートを送る。失敗しても退会は続ける） */
  beforeWithdraw?: () => Promise<void>
}) {
  const { t } = useLingui()
  const { data, loading: isUserLoading } = useQuery(viewerUserQuery)

  const [loginPrefixInput, setLoginPrefixInput] = useState("")

  const [mutation, { loading }] = useMutation(withdrawAccountMutation)

  const accountLogin = data?.viewer?.user?.login ?? ""
  // アプリで買ったプランは Apple / Google が管理しているので、退会しても止まらない
  const storeProvider = data?.viewer?.currentPass?.paymentProvider
  const isStorePass =
    storeProvider === "APP_STORE" || storeProvider === "GOOGLE_PLAY"
  const requiredPrefix = accountLogin.slice(0, Math.min(accountLogin.length, 6))
  const isPrefixMatched =
    requiredPrefix.length > 0 && loginPrefixInput.trim() === requiredPrefix
  const canStartWithdrawal = !isUserLoading && isPrefixMatched

  const handleWithdraw = async () => {
    try {
      await props.beforeWithdraw?.().catch(() => undefined)
      await mutation()
      resetCookieLoginToken()

      try {
        await logoutFirebase()
      } catch {
        // Firebase セッションが残っていても、ローカル側の退会処理は完了している。
      }

      window.location.assign("/")
    } catch (error) {
      if (error instanceof Error && isApolloError(error)) {
        toast(toDisplayErrorMessage(error))
        return
      }

      toast(t`退会処理に失敗しました`)
    }
  }

  return (
    <div className="space-y-6">
      {isStorePass && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" />
          <AlertTitle>
            {t`アプリで購入したプランは、先にストアで解約してください`}
          </AlertTitle>
          <AlertDescription>
            {storeProvider === "APP_STORE"
              ? t`このプランは iPhone アプリ（App Store）で購入されたため、退会しても自動では解約されません。［設定］→［Apple ID］→［サブスクリプション］から解約してから退会してください。`
              : t`このプランは Android アプリ（Google Play）で購入されたため、退会しても自動では解約されません。Google Play ストアの［お支払いと定期購入］→［定期購入］から解約してから退会してください。`}
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
        <p className="font-semibold text-foreground">
          {t`退会すると元に戻せません`}
        </p>
        <p className="text-muted-foreground">
          {t`退会すると、アカウント情報は削除され、作品は非公開になります。スタンプ履歴は残りますが、どのユーザのものかは表示されなくなります。ウェブで加入中の有料プランは退会と同時に解約され、以降の請求は発生しません。`}
        </p>
        <p className="text-muted-foreground">
          {t`同じSNS連携を使って再登録する場合は、新しいアカウントとして作成されます。`}
        </p>
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <div className="space-y-2">
          <p className="font-medium text-sm">{t`現在のアカウントID`}</p>
          <Input readOnly value={accountLogin} placeholder={t`読み込み中`} />
        </div>

        <div className="space-y-2">
          <p className="font-medium text-sm">
            {t`確認のため、アカウントIDの先頭6文字を入力してください`}
          </p>
          <Input
            value={loginPrefixInput}
            onChange={(event) => setLoginPrefixInput(event.target.value.trim())}
            maxLength={6}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={
              loginPrefixInput.length > 0 && !isPrefixMatched
                ? "border-red-500 focus-visible:ring-red-500"
                : ""
            }
            placeholder={t`先頭6文字を入力`}
          />
          <p className="text-muted-foreground text-xs">
            {t`アカウントIDが6文字未満の場合は、その全文字を入力してください。`}
          </p>
        </div>
      </div>

      <details className="rounded-lg border p-4">
        <summary className="cursor-pointer font-medium text-sm">
          {t`よければ理由を教えてください（任意）`}
        </summary>
        <div className="pt-3">
          <LeaveSurveyFields
            kind="account"
            value={props.answer}
            onChange={props.onAnswerChange}
          />
        </div>
      </details>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            className="w-full"
            variant="destructive"
            disabled={loading || !canStartWithdrawal}
          >
            {t`退会する`}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t`本当に退会しますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`退会後は、アカウント情報を元に戻せません。作品は非公開になり、ログインも解除されます。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={loading}
              onClick={handleWithdraw}
            >
              {t`退会する`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const viewerUserQuery = graphql(
  `query WithdrawAccountViewerUser {
    viewer {
      id
      user {
        id
        login
      }
      currentPass {
        id
        paymentProvider
      }
    }
  }`,
)

const withdrawAccountMutation = graphql(
  `mutation WithdrawAccount {
    withdrawAccount
  }`,
)
