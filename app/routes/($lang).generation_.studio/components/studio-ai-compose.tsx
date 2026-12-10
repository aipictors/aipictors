import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, SparklesIcon } from "lucide-react"
import { useCallback, useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { LazyLoginDialogContent } from "~/components/lazy-login-dialog-content"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import {
  type StudioComposeBlueprint,
  studioComposeBlueprintKey,
  studioComposeMaxText,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import { notifyCoinsChanged } from "~/utils/fetch-coin-summary-shared"

/** 今日の回数と 1 回のコイン（値はサーバーが決める。aipictors-api の studioComposeSettings） */
export type StudioComposeUsage = {
  limit: number
  used: number
  remaining: number
  costCoins: number
  planType?: string
}

type ComposeError =
  | "login"
  | "limit"
  | "coins"
  | "too_long"
  | "empty"
  | "failed"

/**
 * 「AIで構図」: 文章を /api/studio/compose に送って、構図の設計図を受け取る
 */
export function useStudioCompose() {
  const { i18n } = useLingui()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<ComposeError | null>(null)
  const [usage, setUsage] = useState<StudioComposeUsage | null>(null)
  const authContext = useContext(AuthContext)

  // 今日の残りの回数（表示だけ。押したときの確認はサーバーがする）
  useEffect(() => {
    if (!authContext.isLoggedIn) return
    let isCancelled = false
    void (async () => {
      try {
        const headers = await getViewerRequestHeaders()
        const response = await fetch("/api/studio/compose", { headers })
        const json = (await response.json().catch(() => null)) as {
          data?: StudioComposeUsage | null
        } | null
        if (!isCancelled && response.ok && json?.data) setUsage(json.data)
      } catch {
        // 読めなくても使える
      }
    })()
    return () => {
      isCancelled = true
    }
  }, [authContext.isLoggedIn])

  const compose = useCallback(
    async (
      text: string,
      aspect: number,
    ): Promise<StudioComposeBlueprint | null> => {
      setIsLoading(true)
      setError(null)
      try {
        const headers = await getViewerRequestHeaders({
          includeJsonContentType: true,
        })
        const response = await fetch("/api/studio/compose", {
          method: "POST",
          headers,
          body: JSON.stringify({ text, aspect, locale: i18n.locale }),
        })
        const json = (await response.json().catch(() => null)) as {
          code?: ComposeError
          data?: {
            blueprint?: StudioComposeBlueprint
            usage?: StudioComposeUsage
          } | null
        } | null
        if (json?.data?.usage) setUsage(json.data.usage)
        if (response.ok && json?.data?.blueprint) {
          notifyCoinsChanged()
          return json.data.blueprint
        }
        setError(
          response.status === 401
            ? "login"
            : response.status === 429
              ? "limit"
              : response.status === 402
                ? "coins"
                : (json?.code ?? "failed"),
        )
        return null
      } catch {
        setError("failed")
        return null
      } finally {
        setIsLoading(false)
      }
    },
    [i18n.locale],
  )

  return { compose, isLoading, error, usage, setError }
}

/** 失敗したときの言葉 */
const useErrorMessage = () => {
  const { t } = useLingui()
  return (error: ComposeError | null, usage: StudioComposeUsage | null) => {
    switch (error) {
      case null:
        return null
      case "login":
        return t`AIで構図を使うにはログインが必要です`
      case "limit":
        return usage
          ? t`今日のAIで構図は上限（${usage.limit}回）に達しました。明日また使えます。プランを上げると1日に使える回数が増えます`
          : t`今日のAIで構図は上限に達しました。明日また使えます`
      case "coins":
        return usage
          ? t`コインが足りません（AIで構図は1回${usage.costCoins}コイン）`
          : t`コインが足りません`
      case "too_long":
        return t`${studioComposeMaxText}文字以内で書いてください`
      case "empty":
        return t`作りたい場面を書いてください`
      default:
        return t`構図を作れませんでした（コインは使っていません）。少し書き方を変えるか、時間をおいてもう一度お試しください`
    }
  }
}

type FormProps = {
  /** 生成する画像の幅 / 高さ */
  aspect: number
  onComposed: (blueprint: StudioComposeBlueprint, text: string) => void
  /** 入口のバー（1 行）か、ダイアログの中（複数行） */
  variant: "bar" | "dialog"
  className?: string
}

/**
 * 「AIで構図」の入力（作りたい場面の文章 → ボタン）。生成中・失敗・回数の表示つき
 */
export function StudioAiComposeForm(props: FormProps) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [text, setText] = useState("")
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const { compose, isLoading, error, usage, setError } = useStudioCompose()
  const toMessage = useErrorMessage()
  const message = toMessage(error, usage)
  const placeholder = t`作りたい場面を文章で（例: 夕方の教室で窓際の机に座って振り返る女の子、少し俯瞰、手前に猫）`

  const submit = async () => {
    if (isLoading) return
    if (authContext.isNotLoggedIn) {
      setIsLoginOpen(true)
      return
    }
    const value = text.trim()
    if (value === "") {
      setError("empty")
      return
    }
    const blueprint = await compose(value, props.aspect)
    if (blueprint !== null) props.onComposed(blueprint, value)
  }

  const isBar = props.variant === "bar"
  const button = (
    <button
      type="submit"
      disabled={isLoading}
      className={cn(
        "flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-4 font-semibold text-sm text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-70",
        isBar ? "h-10" : "h-11 w-full",
      )}
      data-testid="ai-compose-submit"
    >
      {isLoading ? (
        <Loader2Icon className="size-4 animate-spin" />
      ) : (
        <SparklesIcon className="size-4" />
      )}
      {isLoading ? t`構図を作っています…` : t`AIで構図を作る`}
      {!isLoading && usage !== null ? (
        <span className="rounded-full bg-white/20 px-1.5 font-medium text-[11px] tabular-nums">
          {t`${usage.costCoins}コイン`}
        </span>
      ) : null}
    </button>
  )

  return (
    <>
      <form
        className={cn("w-full", props.className)}
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
        data-testid={`ai-compose-${props.variant}`}
      >
        {isBar ? (
          <div className="flex flex-col gap-1.5 rounded-2xl border border-violet-300/60 bg-gradient-to-r from-fuchsia-500/10 to-violet-500/10 p-1.5 md:flex-row md:items-center">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-background px-2.5">
              <span className="flex shrink-0 items-center gap-1 font-bold text-violet-600 text-xs dark:text-violet-300">
                <SparklesIcon className="size-4" />
                {/* スマホは入力欄を広く取るため、名前は下のボタンに任せてアイコンと「新機能」だけ */}
                <span className="hidden md:inline">{t`AIで構図`}</span>
                <span className="rounded bg-violet-500 px-1 font-semibold text-[9px] text-white leading-4">
                  {t({ message: "新機能", context: "New feature badge" })}
                </span>
              </span>
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={studioComposeMaxText}
                placeholder={placeholder}
                aria-label={t`AIで構図: 作りたい場面`}
                className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground/80 md:text-sm"
                data-testid="ai-compose-input"
              />
            </label>
            {button}
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={studioComposeMaxText}
              rows={4}
              placeholder={placeholder}
              aria-label={t`AIで構図: 作りたい場面`}
              className="w-full resize-none rounded-xl border bg-background p-3 text-base outline-none focus:ring-2 focus:ring-violet-400 md:text-sm"
              data-testid="ai-compose-input"
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>
                {t`人数・ポーズ・場所・物・アングル（俯瞰・煽り・顔アップなど）を書くと、そのとおりに置きます`}
              </span>
              <span className="shrink-0 pl-2 tabular-nums">
                {text.length}/{studioComposeMaxText}
              </span>
            </div>
            {button}
          </div>
        )}
        {message !== null ? (
          <p
            className="mt-1.5 px-1 text-destructive text-xs"
            role="alert"
            data-testid="ai-compose-error"
          >
            {message}
          </p>
        ) : usage !== null && !isLoading ? (
          <p
            className="mt-1 px-1 text-[11px] text-muted-foreground"
            data-testid="ai-compose-usage"
          >
            {t`1回${usage.costCoins}コイン・今日あと${usage.remaining}回`}
          </p>
        ) : null}
        {(error === "coins" || error === "limit") && (
          <Link
            to="/plus#plans"
            className="mt-1 inline-block px-1 font-medium text-violet-600 text-xs underline dark:text-violet-300"
            data-testid="ai-compose-plans-link"
          >
            {t`プランを見る・コインを買う`}
          </Link>
        )}
      </form>
      {/* フォームの外に置く（ログインのフォームの送信がこのフォームに伝わらないように） */}
      <Dialog open={isLoginOpen} onOpenChange={setIsLoginOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t({ message: "ログイン", context: "Login" })}
            </DialogTitle>
            <DialogDescription>
              {t`AIで構図を使うにはログインが必要です`}
            </DialogDescription>
          </DialogHeader>
          <LazyLoginDialogContent />
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * 生成画面・かんたん入口の入口（生成のしかたの切り替えのすぐ下）。作った設計図を持って 3Dスタジオを開く。
 * カメラはスタジオで画像サイズに合わせ直すので、ここの縦横比は AI への目安だけ
 */
export function GenerationAiComposeBar(props: { className?: string }) {
  const { t } = useLingui()
  const navigate = useNavigate()
  return (
    <StudioAiComposeForm
      variant="bar"
      aspect={0.75}
      className={props.className}
      onComposed={(blueprint) => {
        try {
          sessionStorage.setItem(
            studioComposeBlueprintKey,
            JSON.stringify(blueprint),
          )
        } catch {
          toast(
            t`構図を作れませんでした。少し書き方を変えるか、時間をおいてもう一度お試しください`,
          )
          return
        }
        navigate("/generation/studio")
      }}
    />
  )
}

/**
 * 3Dスタジオの「AIで構図」ボタン（押すと文章を書くダイアログ）
 */
export function StudioAiComposeButton(props: {
  aspect: number
  onComposed: (blueprint: StudioComposeBlueprint) => void
  className?: string
}) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-3 font-semibold text-white text-xs shadow-md ring-1 ring-white/20 hover:opacity-90",
          props.className,
        )}
        data-testid="studio-ai-compose-button"
      >
        <SparklesIcon className="size-4" />
        {t`AIで構図`}
      </button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          className="max-w-lg"
          data-testid="studio-ai-compose-dialog"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-1.5">
              <SparklesIcon className="size-5 text-violet-500" />
              {t`AIで構図`}
            </DialogTitle>
            <DialogDescription>
              {t`作りたい場面を文章で書くと、AIが人物・ポーズ・家具・背景・カメラを置いたシーンを作ります。作ったあとも自由に動かせます`}
            </DialogDescription>
          </DialogHeader>
          <StudioAiComposeForm
            variant="dialog"
            aspect={props.aspect}
            onComposed={(blueprint) => {
              setIsOpen(false)
              props.onComposed(blueprint)
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
