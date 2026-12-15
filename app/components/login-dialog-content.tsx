import { useLingui } from "@lingui/react/macro"
import { gql, useMutation } from "@apollo/client/index"
import { RiGoogleFill, RiTwitterXFill } from "@remixicon/react"
import { Link } from "~/lib/app/locale-router"
import {
  GoogleAuthProvider,
  getAuth,
  signInWithCustomToken,
  TwitterAuthProvider,
} from "firebase/auth"
import { graphql } from "gql.tada"
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  LifeBuoyIcon,
  Loader2Icon,
  MailCheckIcon,
} from "lucide-react"
import { Suspense, useEffect, useState } from "react"
import { toast } from "sonner"
import { LineLoggedInButton } from "~/components/button/line-logged-in-button"
import { LineLoggedInWithUrlButton } from "~/components/line-logged-in-with-url-button"
import { PasswordLoginForm } from "~/components/password-login-form"
import { SocialLoginButton } from "~/components/social-login-button"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { cn } from "~/lib/utils"
import type { FormLogin } from "~/types/form-login"
import {
  isInAppBrowser,
  type LoginMethod,
  readLastLoginMethod,
  writeLastLoginMethod,
} from "~/utils/login-flow"

/** 確認メールをもう一度送れるようになるまでの秒数 */
const RESEND_SECONDS = 60

function LastUsedBadge() {
  const { t } = useLingui()
  return (
    <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-medium text-[10px] text-sky-700 dark:text-sky-300">
      {t`前回`}
    </span>
  )
}

/**
 * ログインと新規登録（どちらも同じ入口。はじめての方はそのまま登録になる）
 */
export function LoginDialogContent(): React.ReactNode {
  const { t } = useLingui()
  const [email, setEmail] = useState("")
  const [sentEmail, setSentEmail] = useState<string | null>(null)
  const [resendSeconds, setResendSeconds] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  /** パスワードで入れなかった（ID の勘違い・SNS で作ったアカウントのことが多いので、復旧ページを案内する） */
  const [isPasswordFailed, setIsPasswordFailed] = useState(false)
  const [isInApp, setIsInApp] = useState(false)
  const [lastMethod, setLastMethod] = useState<LoginMethod | null>(null)
  const [isPasswordOpen, setIsPasswordOpen] = useState(false)
  const [isUrlCopied, setIsUrlCopied] = useState(false)

  const [mutation, { loading: isLoading }] = useMutation(
    loginWithPasswordMutation,
  )
  const [sendEmailAuthLinkMutation, { loading: isSendingEmailLink }] =
    useMutation(sendEmailAuthLinkMutationDocument)

  // ブラウザでしか分からないものは表示のあとで読む（サーバーの HTML とずらさない）
  useEffect(() => {
    setIsInApp(isInAppBrowser(navigator.userAgent))
    const last = readLastLoginMethod()
    setLastMethod(last)
    if (last === "password") setIsPasswordOpen(true)
  }, [])

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendSeconds])

  const onLogin = async (form: FormLogin) => {
    setErrorMessage(null)
    setIsPasswordFailed(false)
    try {
      const result = await mutation({
        variables: {
          input: {
            login: form.login,
            password: form.password,
          },
        },
      })
      const token = result.data?.loginWithPassword.token ?? null
      if (token === null) {
        setErrorMessage(t`ログインに失敗しました。`)
        return
      }
      await signInWithCustomToken(getAuth(), token)
      writeLastLoginMethod("password")
      toast(t`ログインしました。`)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t`ログインに失敗しました。`,
      )
      setIsPasswordFailed(true)
    }
  }

  const onSendEmailLink = async () => {
    const normalizedEmail = email.trim()
    setErrorMessage(null)

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setErrorMessage(t`メールアドレスを正しく入力してください。`)
      return
    }

    try {
      await sendEmailAuthLinkMutation({
        variables: {
          input: {
            email: normalizedEmail,
          },
        },
      })
      writeLastLoginMethod("email")
      setSentEmail(normalizedEmail)
      setResendSeconds(RESEND_SECONDS)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t`メールを送れませんでした。`,
      )
    }
  }

  const onCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setIsUrlCopied(true)
    } catch {
      toast(t`コピーできませんでした。`)
    }
  }

  const badgeFor = (method: LoginMethod) =>
    lastMethod === method ? <LastUsedBadge /> : undefined

  return (
    <div className="space-y-4">
      {/* ログインと新規登録が同じボタンなので、前と違う方法を選ぶと黙って別のアカウントができる。先にそれを伝える */}
      <div className="space-y-1 rounded-xl bg-muted/60 p-3 text-xs leading-relaxed">
        <p className="font-semibold text-foreground">
          {lastMethod
            ? t`前回と同じ方法（「前回」の印）でログインしてください`
            : t`前に使ったことがある方は、前と同じ方法でログインしてください`}
        </p>
        <p className="text-muted-foreground">
          {t`違う方法を選ぶと、別の新しいアカウントが作られます。はじめての方は、どの方法からでもそのまま登録できます。`}
        </p>
      </div>

      {isInApp && (
        <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed">
          <p>
            {t`アプリ内のブラウザでは Google などでログインできないことがあります。うまくいかないときは、この画面を Safari や Chrome で開いてください。`}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded-lg bg-background text-xs"
            onClick={onCopyUrl}
          >
            {isUrlCopied ? (
              <CheckIcon className="size-3.5" />
            ) : (
              <CopyIcon className="size-3.5" />
            )}
            {isUrlCopied ? t`コピーしました` : t`URLをコピー`}
          </Button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm leading-relaxed"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 space-y-1">
            <p className="break-words">{errorMessage}</p>
            {isPasswordFailed && (
              <p className="text-muted-foreground text-xs">
                {t`GoogleやXなどで作ったアカウントにはパスワードがありません。`}
                <Link
                  to="/account/recovery"
                  className="ml-1 font-medium text-foreground underline"
                >
                  {t`元のアカウントを探す`}
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <SocialLoginButton
          disabled={isLoading}
          method="google"
          provider={new GoogleAuthProvider()}
          buttonText={t`Googleで続ける`}
          icon={<RiGoogleFill className="size-4" />}
          badge={badgeFor("google")}
          onError={setErrorMessage}
        />
        <SocialLoginButton
          disabled={isLoading}
          method="x"
          provider={new TwitterAuthProvider()}
          buttonText={t`Xで続ける`}
          icon={<RiTwitterXFill className="size-4" />}
          badge={badgeFor("x")}
          onError={setErrorMessage}
        />
        <Suspense
          fallback={<LineLoggedInButton disabled={true} onClick={() => {}} />}
        >
          <LineLoggedInWithUrlButton
            text={t`LINEで続ける`}
            badge={badgeFor("line")}
          />
        </Suspense>
      </div>

      <div className="flex items-center gap-3 text-muted-foreground text-xs">
        <span className="h-px flex-1 bg-border" />
        {t`または`}
        <span className="h-px flex-1 bg-border" />
      </div>

      {sentEmail ? (
        <div className="space-y-3 rounded-xl border bg-muted/40 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <MailCheckIcon className="size-5 shrink-0 text-emerald-600" />
            {t`確認メールを送りました`}
          </p>
          <p className="break-words text-muted-foreground text-xs leading-relaxed">
            {t`${sentEmail} に届いたメールのリンクを開くと、ログインできます。届かないときは迷惑メールのフォルダも見てください。`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-lg"
              disabled={resendSeconds > 0 || isSendingEmailLink}
              onClick={onSendEmailLink}
            >
              {resendSeconds > 0
                ? t`もう一度送る（${resendSeconds}秒後）`
                : t`もう一度送る`}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 rounded-lg"
              onClick={() => setSentEmail(null)}
            >
              {t`アドレスを変える`}
            </Button>
          </div>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault()
            void onSendEmailLink()
          }}
        >
          <div className="flex items-center justify-between">
            <label htmlFor="login-email" className="font-medium text-xs">
              {t`メールアドレスで続ける（パスワードは不要です）`}
            </label>
            {badgeFor("email")}
          </div>
          <Input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            disabled={isLoading || isSendingEmailLink}
            className="h-12 rounded-xl text-base md:text-sm"
          />
          <Button
            type="submit"
            variant={lastMethod === "email" ? "default" : "secondary"}
            className="h-12 w-full rounded-xl font-semibold"
            disabled={isLoading || isSendingEmailLink}
          >
            {isSendingEmailLink ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              t`確認メールを送る`
            )}
          </Button>
        </form>
      )}

      <div className="border-t pt-2">
        <button
          type="button"
          aria-expanded={isPasswordOpen}
          onClick={() => setIsPasswordOpen((value) => !value)}
          className="flex h-10 w-full items-center justify-between rounded-lg text-muted-foreground text-sm hover:text-foreground"
        >
          <span className="flex items-center gap-2">
            {t`ユーザーIDとパスワードでログイン`}
            {badgeFor("password")}
          </span>
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform",
              isPasswordOpen && "rotate-180",
            )}
          />
        </button>
        {isPasswordOpen && (
          <div className="pt-2">
            <PasswordLoginForm onSubmit={onLogin} isLoading={isLoading} />
          </div>
        )}
      </div>

      <Link
        to="/account/recovery"
        className="flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-colors hover:bg-muted"
      >
        <LifeBuoyIcon className="size-5 shrink-0 text-sky-600" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">
            {t`前のアカウントに入れない・作品が見当たらない`}
          </span>
          <span className="block text-muted-foreground text-xs">
            {t`作品のURLから元のアカウントを探して、本人確認をして戻れます`}
          </span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
      </Link>

      <p className="text-center text-[11px] text-muted-foreground leading-relaxed">
        {t`続けると`}
        <Link to="/terms" target="_blank" className="underline">
          {t({ message: `利用規約`, context: "Terms" })}
        </Link>
        {t`と`}
        <Link to="/privacy" target="_blank" className="underline">
          {t`プライバシーポリシー`}
        </Link>
        {t`に同意したものとします。`}
      </p>
    </div>
  )
}

const loginWithPasswordMutation = graphql(
  `mutation LoginWithPassword($input: LoginWithPasswordInput!) {
    loginWithPassword(input: $input) {
      token
    }
  }`,
)

const sendEmailAuthLinkMutationDocument = gql`
  mutation SendEmailAuthLink($input: SendEmailAuthLinkInput!) {
    sendEmailAuthLink(input: $input)
  }
`
