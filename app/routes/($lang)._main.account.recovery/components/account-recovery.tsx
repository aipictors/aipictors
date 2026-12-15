import { useLingui } from "@lingui/react/macro"
import {
  gql,
  useApolloClient,
  useLazyQuery,
  useMutation,
} from "@apollo/client/index"
import { RiGoogleFill, RiTwitterXFill } from "@remixicon/react"
import { useSearchParams } from "@remix-run/react"
import {
  type AuthProvider,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  getAuth,
  signInWithCustomToken,
  signInWithPopup,
  TwitterAuthProvider,
} from "firebase/auth"
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Loader2Icon,
  MailCheckIcon,
  SearchIcon,
} from "lucide-react"
import { Suspense, useContext, useEffect, useRef, useState } from "react"
import { LineLoggedInButton } from "~/components/button/line-logged-in-button"
import { LineLoggedInWithUrlButton } from "~/components/line-logged-in-with-url-button"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { logoutFirebase } from "~/utils/auth-session-backup"
import {
  toSocialLoginErrorMessage,
  writeLastLoginMethod,
} from "~/utils/login-flow"

/** メールをもう一度送れるようになるまでの秒数 */
const RESEND_SECONDS = 60

type Target = {
  userId: string
  login: string
  name: string
  iconUrl: string
  providers: string[]
  maskedEmail: string | null
  canUsePassword: boolean
}

/**
 * アカウントの復旧。メールのリンク（?token=）から来たときはそのままログインする
 */
export function AccountRecovery(): React.ReactNode {
  const [searchParams] = useSearchParams()
  const token = searchParams.get("token")
  if (token) return <RecoveryTokenLogin token={token} />
  return <RecoveryFinder />
}

function ErrorNote(props: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm leading-relaxed"
    >
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p className="min-w-0 break-words">{props.message}</p>
    </div>
  )
}

/**
 * 戻れたあとの案内（次から同じことにならないように）
 */
function RecoveredNote(props: { name: string; login: string }) {
  const { t } = useLingui()
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm leading-relaxed">
        <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        <p className="min-w-0 break-words">
          {t`元のアカウント「${props.name}」に戻りました。`}
        </p>
      </div>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {t`次から迷わないように、いつものログイン方法を増やしておくのがおすすめです。パスワードを設定すると、ユーザーID「${props.login}」とパスワードでもログインできます。`}
      </p>
      <div className="flex flex-col gap-2">
        <Button asChild className="h-11 rounded-xl">
          <Link to={`/users/${props.login}`}>{t`自分のページを見る`}</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl">
          <Link to="/settings/account/login">{t`ログイン方法を確認・追加する`}</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl">
          <Link to="/settings/account/password">{t`パスワードを設定する`}</Link>
        </Button>
      </div>
    </div>
  )
}

function RecoveryTokenLogin(props: { token: string }) {
  const { t } = useLingui()
  const handledRef = useRef<string | null>(null)
  const client = useApolloClient()
  const [error, setError] = useState<string | null>(null)
  const [recovered, setRecovered] = useState<{
    name: string
    login: string
  } | null>(null)
  const [loginWithToken] = useMutation(loginWithAccountRecoveryTokenDocument)

  useEffect(() => {
    // トークンは一度しか使えないので、再描画で二度送らない
    if (handledRef.current === props.token) return
    handledRef.current = props.token
    loginWithToken({ variables: { input: { token: props.token } } })
      .then(async (result) => {
        const customToken = result.data?.loginWithAccountRecoveryToken?.token
        if (typeof customToken !== "string") {
          setError(t`ログインに失敗しました。もう一度メールを送ってください。`)
          return
        }
        // 今ログインしている別のアカウントから抜けてから入る
        await logoutFirebase()
        await signInWithCustomToken(getAuth(), customToken)
        writeLastLoginMethod("email")
        await client.clearStore().catch(() => {})
        const viewer = await client.query({
          query: recoveryViewerDocument,
          fetchPolicy: "network-only",
        })
        const user = viewer.data?.viewer?.user
        setRecovered({ name: user?.name ?? "", login: user?.login ?? "" })
      })
      .catch((reason) => {
        setError(
          reason instanceof Error
            ? reason.message
            : t`ログインに失敗しました。もう一度メールを送ってください。`,
        )
      })
  }, [client, loginWithToken, props.token, t])

  if (recovered) {
    return <RecoveredNote name={recovered.name} login={recovered.login} />
  }

  if (error) {
    return (
      <div className="space-y-3">
        <ErrorNote message={error} />
        <Button asChild variant="outline" className="h-11 w-full rounded-xl">
          <Link to="/account/recovery">{t`はじめからやり直す`}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3 py-10 text-muted-foreground text-sm"
    >
      <Loader2Icon className="size-6 animate-spin" />
      {t`元のアカウントにログインしています…`}
    </div>
  )
}

function RecoveryFinder() {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const client = useApolloClient()
  const [identifier, setIdentifier] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [resendSeconds, setResendSeconds] = useState(0)
  const [signingIn, setSigningIn] = useState<string | null>(null)
  const [recovered, setRecovered] = useState(false)

  const [findTarget, { loading: isFinding }] = useLazyQuery(
    accountRecoveryTargetDocument,
    { fetchPolicy: "network-only" },
  )
  const [sendEmail, { loading: isSending }] = useMutation(
    sendAccountRecoveryEmailDocument,
  )

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendSeconds])

  const onFind = async () => {
    setError(null)
    setNotFound(false)
    setTarget(null)
    setSentTo(null)
    if (identifier.trim() === "") {
      setError(t`作品のURLか、ユーザーIDを入力してください。`)
      return
    }
    try {
      const result = await findTarget({
        variables: { identifier: identifier.trim() },
      })
      if (result.error) throw result.error
      const found = result.data?.accountRecoveryTarget ?? null
      if (found === null) {
        setNotFound(true)
        return
      }
      setTarget(found)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t`探せませんでした。`)
    }
  }

  const onSendEmail = async () => {
    if (target === null) return
    setError(null)
    try {
      const result = await sendEmail({
        variables: { input: { userId: target.userId } },
      })
      setSentTo(result.data?.sendAccountRecoveryEmail ?? target.maskedEmail)
      setResendSeconds(RESEND_SECONDS)
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : t`メールを送れませんでした。`,
      )
    }
  }

  /**
   * SNS で入り直す。選んだ SNS のアカウントが探しているアカウントにつながっていなければ、ログインを取り消して伝える
   */
  const onSocialLogin = async (
    method: "google" | "x",
    provider: AuthProvider,
  ) => {
    if (target === null || signingIn !== null) return
    setError(null)
    setSigningIn(method)
    try {
      const result = await signInWithPopup(
        getAuth(),
        provider,
        browserPopupRedirectResolver,
      )
      const isNewUser = getAdditionalUserInfo(result)?.isNewUser === true
      await client.clearStore().catch(() => {})
      const viewer = await client.query({
        query: recoveryViewerDocument,
        fetchPolicy: "network-only",
      })
      const userId = viewer.data?.viewer?.user?.id ?? null
      if (userId === target.userId) {
        writeLastLoginMethod(method)
        setRecovered(true)
        return
      }
      await logoutFirebase()
      setError(
        isNewUser
          ? t`選んだアカウントでは、以前にAipictorsへログインしたことがないようです。元のアカウントで使っていたアカウントを選んでください。`
          : t`選んだアカウントは、別のAipictorsのアカウントにつながっていました。元のアカウントで使っていたアカウントを選んでください。`,
      )
    } catch (reason) {
      setError(toSocialLoginErrorMessage(reason, i18n))
    } finally {
      setSigningIn(null)
    }
  }

  if (recovered && target) {
    return <RecoveredNote name={target.name} login={target.login} />
  }

  const login = target?.login ?? ""
  const maskedEmail = target?.maskedEmail ?? ""
  const emailStep = target !== null && target.providers.length > 0 ? 2 : 1
  const isCurrent =
    target !== null &&
    authContext.isLoggedIn &&
    authContext.userId === target.userId

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm leading-relaxed">
        {t`Google・X・メール・ユーザーIDなど、以前と違う方法でログインすると、新しいアカウントができてしまいます。元のアカウントの作品のURLか、ユーザーIDを入れると、以前のログイン方法を確かめて戻れます。`}
      </p>

      <form
        noValidate
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          void onFind()
        }}
      >
        <label htmlFor="recovery-identifier" className="font-medium text-xs">
          {t`元のアカウントの作品のURL・プロフィールのURL・ユーザーID`}
        </label>
        <Input
          id="recovery-identifier"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="https://www.aipictors.com/posts/123456"
          autoCapitalize="none"
          autoComplete="off"
          className="h-12 rounded-xl text-base md:text-sm"
          disabled={isFinding}
        />
        <Button
          type="submit"
          className="h-12 w-full rounded-xl font-semibold"
          disabled={isFinding}
        >
          {isFinding ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <>
              <SearchIcon className="size-4" />
              {t`元のアカウントを探す`}
            </>
          )}
        </Button>
      </form>

      {error && <ErrorNote message={error} />}

      {notFound && (
        <ErrorNote
          message={t`アカウントが見つかりませんでした。作品のページのURL（https://www.aipictors.com/posts/…）をそのまま貼ってお試しください。`}
        />
      )}

      {target && (
        <div className="space-y-4 rounded-xl border p-4">
          <div className="flex items-center gap-3">
            {target.iconUrl ? (
              <img
                src={target.iconUrl}
                alt=""
                width={48}
                height={48}
                className="size-12 shrink-0 rounded-full border object-cover"
              />
            ) : (
              <div className="size-12 shrink-0 rounded-full border bg-muted" />
            )}
            <div className="min-w-0">
              <p className="truncate font-bold">{target.name}</p>
              <p className="truncate text-muted-foreground text-xs">
                @{target.login}
              </p>
            </div>
          </div>

          {isCurrent ? (
            <p className="text-sm">{t`いま、このアカウントにログインしています。`}</p>
          ) : (
            <>
              <p className="text-sm leading-relaxed">
                {t`このアカウントで合っていれば、次のどれかで本人確認をすると戻れます。`}
              </p>

              {target.providers.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium text-xs">
                    {t`1. 以前のログインに使っていたSNSで入り直す`}
                  </p>
                  {target.providers.includes("google") && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-xl"
                      disabled={signingIn !== null}
                      onClick={() =>
                        onSocialLogin("google", new GoogleAuthProvider())
                      }
                    >
                      {signingIn === "google" ? (
                        <Loader2Icon className="size-4 animate-spin" />
                      ) : (
                        <RiGoogleFill className="size-4" />
                      )}
                      {t`Googleでログインする`}
                    </Button>
                  )}
                  {target.providers.includes("x") && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full rounded-xl"
                      disabled={signingIn !== null}
                      onClick={() =>
                        onSocialLogin("x", new TwitterAuthProvider())
                      }
                    >
                      {signingIn === "x" ? (
                        <Loader2Icon className="size-4 animate-spin" />
                      ) : (
                        <RiTwitterXFill className="size-4" />
                      )}
                      {t`Xでログインする`}
                    </Button>
                  )}
                  {target.providers.includes("line") && (
                    <Suspense
                      fallback={
                        <LineLoggedInButton
                          disabled={true}
                          onClick={() => {}}
                        />
                      }
                    >
                      <LineLoggedInWithUrlButton text={t`LINEでログインする`} />
                    </Suspense>
                  )}
                  {target.providers.includes("apple") && (
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {t`このアカウントは「Appleでサインイン」で作られています。iPhoneのAipictorsアプリから、Appleでサインインしてください。`}
                    </p>
                  )}
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {t`以前と同じSNSのアカウントを選んでください。別のアカウントを選んだときは、ログインせずにお知らせします。`}
                  </p>
                </div>
              )}

              {target.maskedEmail && (
                <div className="space-y-2">
                  <p className="font-medium text-xs">
                    {t`${emailStep}. 登録メールアドレスに届くリンクで入る`}
                  </p>
                  {sentTo ? (
                    <div className="space-y-2 rounded-xl border bg-muted/40 p-3 text-sm">
                      <p className="flex items-center gap-2 font-semibold">
                        <MailCheckIcon className="size-5 shrink-0 text-emerald-600" />
                        {t`メールを送りました`}
                      </p>
                      <p className="break-words text-muted-foreground text-xs leading-relaxed">
                        {t`${sentTo} に届いたメールのリンクを30分以内に開くと、このアカウントにログインできます。届かないときは迷惑メールのフォルダも見てください。`}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 rounded-lg"
                        disabled={resendSeconds > 0 || isSending}
                        onClick={onSendEmail}
                      >
                        {resendSeconds > 0
                          ? t`もう一度送る（${resendSeconds}秒後）`
                          : t`もう一度送る`}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      className="h-11 w-full rounded-xl"
                      disabled={isSending}
                      onClick={onSendEmail}
                    >
                      {isSending ? (
                        <Loader2Icon className="size-4 animate-spin" />
                      ) : (
                        t`${maskedEmail} にリンクを送る`
                      )}
                    </Button>
                  )}
                </div>
              )}

              {target.canUsePassword && (
                <div className="space-y-2">
                  <p className="font-medium text-xs">
                    {t`パスワードを覚えているとき`}
                  </p>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {t`ログイン画面の「ユーザーIDとパスワードでログイン」で、ユーザーID「${login}」と、以前のパスワードを入れてください。`}
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 w-full rounded-xl"
                  >
                    <Link to="/login">{t`ログイン画面へ`}</Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <p className="text-center text-muted-foreground text-xs leading-relaxed">
        {t`どの方法でも戻れないときは、`}
        <Link to="/support/chat" className="underline">
          {t`お問い合わせ`}
        </Link>
        {t`から元のアカウントのURLを添えてご相談ください。運営が確認します。`}
      </p>
    </div>
  )
}

const accountRecoveryTargetDocument = gql`
  query AccountRecoveryTarget($identifier: String!) {
    accountRecoveryTarget(identifier: $identifier) {
      userId
      login
      name
      iconUrl
      providers
      maskedEmail
      canUsePassword
    }
  }
`

const sendAccountRecoveryEmailDocument = gql`
  mutation SendAccountRecoveryEmail($input: SendAccountRecoveryEmailInput!) {
    sendAccountRecoveryEmail(input: $input)
  }
`

const loginWithAccountRecoveryTokenDocument = gql`
  mutation LoginWithAccountRecoveryToken(
    $input: LoginWithAccountRecoveryTokenInput!
  ) {
    loginWithAccountRecoveryToken(input: $input) {
      token
    }
  }
`

const recoveryViewerDocument = gql`
  query AccountRecoveryViewer {
    viewer {
      id
      user {
        id
        login
        name
      }
    }
  }
`
