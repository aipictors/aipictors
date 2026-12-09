import { useLingui } from "@lingui/react/macro"
import { Link, useSearchParams } from "@remix-run/react"
import { getAuth, getIdToken } from "firebase/auth"
import {
  ArrowRightIcon,
  BanknoteIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  GlobeIcon,
  IdCardIcon,
  LandmarkIcon,
  Loader2Icon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { PremiumCoinIcon } from "~/components/premium-coin-icon"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Checkbox } from "~/components/ui/checkbox"
import { AuthContext } from "~/contexts/auth-context"
import { useLocale } from "~/hooks/use-locale"
import {
  CREATOR_REWARD_TERMS_VERSION,
  type CreatorRewardEarning,
  type CreatorRewardPayout,
  type CreatorRewardSummary,
  formatCloseDays,
  formatYen,
  isPayoutAccountRequired,
  nextOnboardingReopenHistory,
} from "~/lib/creator-rewards"
import {
  DEFAULT_LOCALE,
  getLocaleConfig,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { PremiumCoinSupportSetting } from "~/routes/($lang).settings/components/premium-coin-support-setting"

const formatDate = (
  sec: number | null | undefined,
  locale: SupportedLocale = DEFAULT_LOCALE,
) =>
  sec
    ? new Date(sec * 1000).toLocaleDateString(
        getLocaleConfig(locale).intlLocale,
        { timeZone: "Asia/Tokyo" },
      )
    : "-"

const REOPEN_STORAGE_KEY = "creator-rewards-onboarding-reopen"

/** 口座の登録画面から戻されたとき（?stripe=refresh）、開き直してよいか。sessionStorage に回数を残す */
const takeOnboardingReopen = () => {
  try {
    const saved = JSON.parse(
      window.sessionStorage.getItem(REOPEN_STORAGE_KEY) ?? "null",
    )
    const next = nextOnboardingReopenHistory(saved, Date.now())
    window.sessionStorage.setItem(
      REOPEN_STORAGE_KEY,
      JSON.stringify(next.history),
    )
    return next.reopen
  } catch {
    return true
  }
}

const authHeaders = async () => {
  const user = getAuth().currentUser
  if (!user) throw new Error("login")
  return {
    authorization: `Bearer ${await getIdToken(user)}`,
    "content-type": "application/json",
  }
}

/**
 * クリエイター報酬（推しの換金）: しくみ・3 ステップ（参加 → 口座の登録 → 自動で振込）・明細。専門用語を使わず、Stripe の名前は安全の説明だけに出す
 */
export function CreatorRewardsPage() {
  const { t: tl } = useLingui()
  const locale = useLocale()
  const authContext = useContext(AuthContext)
  const [searchParams] = useSearchParams()
  const [summary, setSummary] = useState<CreatorRewardSummary | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [hasJapanBank, setHasJapanBank] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  // 口座の登録画面のリンクが切れて戻されたときに、新しいリンクで開き直している途中か / 開き直せなかったか
  const [reopening, setReopening] = useState(false)
  const [reopenFailed, setReopenFailed] = useState(false)
  const stripeParam = searchParams.get("stripe")

  const load = async () => {
    try {
      const res = await fetch("/api/creator-rewards", {
        headers: await authHeaders(),
      })
      const body = (await res.json()) as {
        error: string | null
        data: CreatorRewardSummary
      }
      if (!res.ok || body.error) throw new Error(body.error ?? "load")
      setSummary(body.data)
      setLoadError(false)
    } catch {
      setLoadError(true)
    }
  }

  /** 処理する。登録画面などへ移るときは true */
  const post = async (intent: string): Promise<boolean> => {
    setBusy(intent)
    try {
      const res = await fetch("/api/creator-rewards", {
        method: "POST",
        headers: await authHeaders(),
        body: JSON.stringify({
          intent,
          termsVersion: CREATOR_REWARD_TERMS_VERSION,
          lang: locale,
        }),
      })
      const body = (await res.json()) as {
        error: string | null
        data: { url?: string } | null
      }
      if (!res.ok || body.error) throw new Error(body.error ?? "error")
      if (body.data?.url) {
        window.location.href = body.data.url
        return true
      }
      await load()
      return false
    } catch (e) {
      const code = e instanceof Error ? e.message : ""
      toast.error(
        code === "DISABLED"
          ? tl({
              message: `いまは受け付けを止めています`,
              context: "Currently unavailable",
            })
          : code === "ONBOARDING_NOT_AVAILABLE"
            ? tl`口座の登録は準備中です。報酬の記録は続いています`
            : tl`うまくいきませんでした。時間をおいてもう一度押してください。続くときはお問い合わせからご連絡ください`,
      )
      return false
    } finally {
      setBusy(null)
    }
  }

  useEffect(() => {
    if (authContext.isLoading || authContext.isNotLoggedIn) return
    // 口座の登録画面（Stripe）から戻ってきたときは口座の状態を取り直す
    if (stripeParam === "return") {
      post("refresh")
    } else if (stripeParam === "refresh") {
      // リンクが切れた・2 回目に開いた（スマホでカメラから戻ったときの読み込み直しなど）。新しいリンクで続きから開き直す
      if (takeOnboardingReopen()) {
        setReopening(true)
        post("onboarding").then((moved) => {
          if (!moved) {
            setReopening(false)
            setReopenFailed(true)
            load()
          }
        })
      } else {
        setReopenFailed(true)
        load()
      }
    } else {
      load()
    }
  }, [authContext.isLoading, authContext.isNotLoggedIn])

  if (authContext.isNotLoggedIn) {
    return (
      <Alert>
        <AlertDescription>{tl`ログインしてください`}</AlertDescription>
      </Alert>
    )
  }

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{tl`読み込みに失敗しました`}</AlertDescription>
      </Alert>
    )
  }

  if (!summary || reopening) {
    return (
      <div className="flex flex-col items-center gap-2 py-8">
        <Loader2Icon className="size-6 animate-spin" />
        {reopening && (
          <p className="text-muted-foreground text-sm">
            {tl`登録の画面を開き直しています…`}
          </p>
        )}
      </div>
    )
  }

  const c = summary.config
  const yenPer1000 = c.rateMilliyen // 1 枚あたりのミリ円 = 1,000 枚あたりの円
  const profile = summary.profile
  // 英語の文は日本語と書式が違う（円の書き方・日の区切り）ので、言語ごとに作って同じ変数で埋める
  const isDefaultLocale = locale === DEFAULT_LOCALE
  const closeDaysText = isDefaultLocale
    ? formatCloseDays(c)
    : (c.closeDays ?? [c.closeDay]).join(" and ")
  const holdDays = c.holdDays
  const newAccountDays = c.newAccountDays
  const minYenText = isDefaultLocale
    ? formatYen(c.minYen)
    : `¥${c.minYen.toLocaleString()}`
  const maxYenText = isDefaultLocale
    ? formatYen(c.maxYen)
    : `¥${c.maxYen.toLocaleString()}`
  const newAccountMaxYenText = !c.newAccountMaxYen
    ? ""
    : isDefaultLocale
      ? formatYen(c.newAccountMaxYen)
      : `¥${c.newAccountMaxYen.toLocaleString()}`
  const feeYenText = isDefaultLocale ? formatYen(c.feeYen) : `¥${c.feeYen}`
  const withholdingPercent = (c.withholdingPpm / 10000).toFixed(2)
  // いまどこまで進んでいるか（1: 参加する → 2: 振込先を登録する → 3: あとは待つだけ）
  const step = !summary.joined ? 1 : profile?.payoutReady ? 3 : 2
  const needsMore = !!profile?.requirements?.disabledReason
  // 口座の登録は、報酬が振込の最低額に届いてからお願いする（それまでは任意でいつでも登録できる）
  const accountRequired = isPayoutAccountRequired(summary)

  return (
    <div className="space-y-4">
      {/* しくみを一言で */}
      <section className="overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-sky-500/5 to-transparent p-5">
        <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 text-xs dark:text-emerald-300">
          <BanknoteIcon className="size-4" />
          {tl`収益の受け取り`}
        </p>
        <h2 className="mt-1 font-bold text-xl leading-snug">
          {tl`推してもらったコインが、お金になって振り込まれます`}
        </h2>
        <div className="mt-4 flex items-center justify-center gap-3 rounded-xl bg-background/80 p-4">
          <div className="text-center">
            <PremiumCoinIcon className="mx-auto size-8" />
            <p className="mt-1 font-bold text-lg tabular-nums">1,000</p>
            <p className="text-muted-foreground text-xs">
              {tl`買ったコインで推される`}
            </p>
          </div>
          <ArrowRightIcon className="size-6 shrink-0 text-muted-foreground" />
          <div className="text-center">
            <BanknoteIcon className="mx-auto size-8 text-emerald-600" />
            <p className="mt-1 font-bold text-emerald-700 text-lg tabular-nums dark:text-emerald-300">
              {formatYen(yenPer1000, locale)}
            </p>
            <p className="text-muted-foreground text-xs">
              {tl`あなたの口座へ`}
            </p>
          </div>
        </div>
        <p className="mt-3 text-muted-foreground text-xs leading-5">
          {tl`対象は、あなた（ユーザー）への推しのうち、ファンがお金を払って買ったプレミアムコインの分です（推しはユーザーへの推しだけで、作品への推しはありません）。R18・R18G の作品を公開している方は対象外で、今までどおりコインで受け取ります。すでに記録された報酬・保留中の報酬はそのままです。`}
        </p>
      </section>

      {!summary.joined && <JapanBankOnlyNotice />}

      {!c.enabled && (
        <Alert>
          <AlertDescription>
            {tl`いまは受け付けを止めています`}
          </AlertDescription>
        </Alert>
      )}

      {/* 受け取れるお金 */}
      {(summary.joined || summary.earnings.length > 0) && (
        <section className="space-y-2">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <BalanceTile
              label={tl`確認期間中`}
              hint={tl`推されてから${c.holdDays}日`}
              value={summary.balances.holdingYen}
            />
            <BalanceTile
              label={tl`次の振込に入る`}
              hint={tl`${formatDate(summary.nextCloseAt, locale)} に締め`}
              value={summary.balances.availableYen}
              accent
            />
            <BalanceTile
              label={tl`振込の準備中`}
              value={summary.balances.inPayoutYen}
            />
            <BalanceTile
              label={tl`これまでに振込`}
              value={summary.balances.paidYen}
            />
          </div>
        </section>
      )}

      {/* 3 つのステップ */}
      {c.enabled && (
        <section className="rounded-2xl border bg-card p-4 md:p-5">
          <h3 className="font-bold">{tl`受け取りまでの 3 ステップ`}</h3>
          <ol className="mt-4 space-y-4">
            <StepItem
              n={1}
              state={step > 1 ? "done" : "current"}
              title={tl`参加する（無料）`}
            >
              {step === 1 || profile?.needsNewTerms ? (
                <div className="space-y-3">
                  <p className="text-muted-foreground text-sm leading-6">
                    {profile?.needsNewTerms
                      ? tl`ルール（規約）が新しくなりました。確認して同意してください。`
                      : tl`参加したあとにもらった推しから、お金として記録されます。18歳以上の方が対象です。`}
                  </p>
                  <label
                    htmlFor="creator-rewards-agree"
                    className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm"
                  >
                    <Checkbox
                      id="creator-rewards-agree"
                      className="mt-0.5"
                      checked={agreed}
                      onCheckedChange={(v) => setAgreed(v === true)}
                    />
                    <span>
                      <Link
                        to="/creator-rewards/terms"
                        className="text-blue-500 underline underline-offset-2"
                      >
                        {tl`ルール（クリエイター報酬規約）`}
                      </Link>
                      {tl` を読んで同意します`}
                    </span>
                  </label>
                  {!summary.joined && (
                    <label
                      htmlFor="creator-rewards-japan-bank"
                      className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm"
                    >
                      <Checkbox
                        id="creator-rewards-japan-bank"
                        className="mt-0.5"
                        checked={hasJapanBank}
                        onCheckedChange={(v) => setHasJapanBank(v === true)}
                      />
                      <span>
                        {tl`日本の銀行口座（円）と日本の住所で登録できます`}
                      </span>
                    </label>
                  )}
                  <Button
                    size="lg"
                    className="w-full md:w-auto"
                    disabled={
                      !agreed ||
                      (!summary.joined && !hasJapanBank) ||
                      busy !== null
                    }
                    onClick={() => post("join")}
                  >
                    {busy === "join" && (
                      <Loader2Icon className="mr-1 size-4 animate-spin" />
                    )}
                    {profile?.needsNewTerms
                      ? tl`同意して続ける`
                      : tl`同意して参加する`}
                  </Button>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {tl`参加しています`}
                </p>
              )}
            </StepItem>

            <StepItem
              n={2}
              state={step > 2 ? "done" : step === 2 ? "current" : "todo"}
              title={tl`お金を受け取る口座を登録する`}
            >
              {step === 3 ? (
                <div className="space-y-2">
                  <p className="text-muted-foreground text-sm">
                    {tl`登録が済んでいます`}
                    {profile?.taxKind === "INDIVIDUAL" && tl`（個人）`}
                    {profile?.taxKind === "CORPORATION" && tl`（法人）`}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy !== null}
                    onClick={() => post("dashboard")}
                  >
                    {tl`口座や登録内容を変える`}
                    <ExternalLinkIcon className="ml-1 size-4" />
                  </Button>
                </div>
              ) : step === 2 && summary.onboardingAvailable ? (
                <div className="space-y-3">
                  {reopenFailed && (
                    <Alert>
                      <AlertDescription className="text-sm leading-6">
                        {tl`登録の画面の有効期限が切れたため、こちらに戻りました。入力した内容は残っているので、下の「口座の登録を続ける」から続きを進めてください。`}
                      </AlertDescription>
                    </Alert>
                  )}
                  {accountRequired ? (
                    <Alert>
                      <BanknoteIcon className="size-4" />
                      <AlertDescription className="text-sm leading-6">
                        {tl`振り込める金額（${minYenText} 以上）がたまりました。受け取るために、下のボタンから口座を登録してください。`}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <p className="text-sm leading-6">
                      {tl`口座の登録は、報酬が振込の最低額（${minYenText}）に届いてからで大丈夫です。届いたらこの画面とマイページでご案内します。それまでの分もきちんと記録されます。`}
                    </p>
                  )}
                  <details
                    className="space-y-3 rounded-lg border p-3"
                    open={
                      accountRequired || profile?.hasAccount || reopenFailed
                    }
                  >
                    <summary className="cursor-pointer font-semibold text-sm">
                      {accountRequired
                        ? tl`口座の登録`
                        : tl`今のうちに登録しておく（任意）`}
                    </summary>
                    <div className="mt-3 space-y-3">
                      {needsMore && (
                        <Alert variant="destructive">
                          <AlertDescription>
                            {tl`登録の途中です。下のボタンから続きを入力してください。`}
                          </AlertDescription>
                        </Alert>
                      )}
                      <p className="text-muted-foreground text-sm leading-6">
                        {tl`ボタンを押すと入力の画面に進みます。5〜10分ほどで終わります。`}
                      </p>
                      <div className="rounded-lg bg-muted/50 p-3 text-sm">
                        <p className="font-semibold">{tl`用意するもの`}</p>
                        <ul className="mt-2 space-y-1.5">
                          <NeedItem icon={SmartphoneIcon}>
                            {tl`スマホ（電話番号に確認のメッセージが届きます）`}
                          </NeedItem>
                          <NeedItem icon={LandmarkIcon}>
                            {tl`日本の銀行口座（通帳かキャッシュカードがあると安心）`}
                          </NeedItem>
                          <NeedItem icon={IdCardIcon}>
                            {tl`本人確認の書類（運転免許証・マイナンバーカードなど）`}
                          </NeedItem>
                        </ul>
                      </div>
                      <details
                        className="rounded-lg border p-3 text-sm"
                        open={needsMore}
                      >
                        <summary className="cursor-pointer font-semibold">
                          {tl`書類の写真が「ぼやけている」「読み取れない」と言われたら`}
                        </summary>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground leading-6">
                          <li>
                            {tl`明るい部屋で、書類を暗い色の机の上に置き、真上から撮ってください`}
                          </li>
                          <li>
                            {tl`フラッシュは切り、光が反射して文字が白く飛ばないようにしてください`}
                          </li>
                          <li>
                            {tl`書類の四隅がすべて写るようにし、指で隠さないでください`}
                          </li>
                          <li>
                            {tl`撮ったらピントが合っているか拡大して確かめてください。スクリーンショットや加工した画像は通りません`}
                          </li>
                          <li>
                            {tl`パソコンのカメラはぼやけやすいので、パソコンで進めているときはスマホで撮った写真を使ってください`}
                          </li>
                        </ul>
                      </details>
                      <Button
                        size="lg"
                        className="w-full md:w-auto"
                        disabled={busy !== null}
                        onClick={() => post("onboarding")}
                      >
                        {busy === "onboarding" && (
                          <Loader2Icon className="mr-1 size-4 animate-spin" />
                        )}
                        {profile?.hasAccount
                          ? tl`口座の登録を続ける`
                          : tl`口座を登録する`}
                        <ChevronRightIcon className="ml-1 size-4" />
                      </Button>
                      <p className="flex items-start gap-1.5 text-muted-foreground text-xs leading-5">
                        <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        {tl`入力の画面は、世界中で使われている送金サービス「Stripe（ストライプ）」の安全なページです。英語のロゴが出ても大丈夫です。口座番号は Aipictors には保存されません。`}
                      </p>
                    </div>
                  </details>
                  <ManualPayoutNote />
                </div>
              ) : step === 2 ? (
                <div className="space-y-3">
                  <p className="text-muted-foreground text-sm leading-6">
                    {tl`口座の登録はもうすぐ始まります。それまでの分もきちんと記録され、登録したあとに振り込まれます。`}
                  </p>
                  <ManualPayoutNote />
                </div>
              ) : null}
            </StepItem>

            <StepItem
              n={3}
              state={step === 3 ? "current" : "todo"}
              title={tl`あとは待つだけ`}
            >
              <p className="text-muted-foreground text-sm leading-6">
                {tl`毎月 ${closeDaysText} 日にまとめて、自動で口座に振り込みます。手続きはいりません。`}
              </p>
            </StepItem>
          </ol>
        </section>
      )}

      {(summary.joined || summary.earnings.length > 0) && (
        <>
          <PayoutList payouts={summary.payouts} />
          <EarningList earnings={summary.earnings} />
        </>
      )}

      {/* くわしい条件（たたんでおく） */}
      <details className="group rounded-2xl border bg-card p-4 text-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
          {tl`くわしい条件・よくある質問`}
          <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <dl className="mt-3 space-y-3 leading-6">
          <FaqItem q={tl`いつ振り込まれますか？`}>
            {tl`推されてから ${holdDays} 日の確認期間のあと、毎月 ${closeDaysText} 日にまとめて振り込みます。`}
          </FaqItem>
          <FaqItem q={tl`いくらから振り込まれますか？`}>
            {tl`${minYenText} 以上たまったら振り込みます（それまでは次回に持ち越し）。1か月 ${maxYenText} までです。`}
            {c.newAccountMaxYen && c.newAccountDays
              ? tl`口座を登録してから ${newAccountDays} 日のあいだは、1回 ${newAccountMaxYenText} までです。`
              : ""}
          </FaqItem>
          <FaqItem q={tl`差し引かれるお金はありますか？`}>
            {tl`振込のたびに手数料 ${feeYenText} がかかります。個人の方は、法律で決まった所得税（${withholdingPercent}%）を差し引き、Aipictors が代わりに国へ納めます（源泉徴収）。`}
          </FaqItem>
          <FaqItem q={tl`口座の登録はいつすればいいですか？`}>
            {tl`報酬が ${minYenText} にたまったら、この画面でご案内します。それより前でも、いつでも登録しておけます。`}
          </FaqItem>
          <FaqItem q={tl`本人確認や口座の登録がうまくいかないときは？`}>
            {tl`本人確認（Stripe）がどうしても通らない場合は、運営が個別に振り込みます。換金したいときに、お問い合わせからご連絡ください。`}
          </FaqItem>
          <FaqItem q={tl`口座の情報は安全ですか？`}>
            {tl`口座や本人確認の情報は、世界中のネットショップで使われている送金サービス Stripe が管理します。Aipictors は口座番号を保存しません。`}
          </FaqItem>
          <FaqItem q={tl`コインの残高はどうなりますか？`}>
            {tl`お金として記録された分は、コインの残高には入りません。対象外の推しは、今までどおりコインで受け取ります。`}
          </FaqItem>
        </dl>
        <Link
          to="/creator-rewards/terms"
          className="mt-3 inline-flex min-h-6 items-center text-blue-500 underline-offset-2 hover:underline"
        >
          {tl`クリエイター報酬規約（ルールの全文）`}
        </Link>
      </details>

      <PremiumCoinSupportSetting />

      {summary.joined && (
        <div className="text-right">
          <Button
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={() => {
              if (
                window.confirm(
                  tl`参加をやめると、これからの推しはコインで受け取ります。記録済みのお金はそのまま振り込まれます。やめますか？`,
                )
              ) {
                post("leave")
              }
            }}
          >
            {tl`参加をやめる`}
          </Button>
        </div>
      )}
    </div>
  )
}

/**
 * アプリから開いた登録画面（Stripe）はブラウザで開くので、戻り先のブラウザではログインしていないことが多い。
 * 設定の「ログインしてください」の代わりに、アプリへ戻ってもらう案内を出す（settings-login-prompt から使う）
 */
export function CreatorRewardsAppReturnNotice(props: {
  stripeParam: string | null
}) {
  const { t: tl } = useLingui()
  const expired = props.stripeParam === "refresh"
  return (
    <Alert className="text-left">
      <SmartphoneIcon className="size-4" />
      <AlertDescription className="space-y-1 text-sm leading-6">
        <p className="font-semibold">
          {expired
            ? tl`登録の画面の有効期限が切れました`
            : tl`入力ありがとうございます`}
        </p>
        <p>
          {expired
            ? tl`Aipictors のアプリに戻り、「収益の受け取り」の画面で「口座の登録を続ける」を押してください。入力した内容は残っていて、続きから進められます。`
            : tl`Aipictors のアプリに戻ってください。登録の状態はアプリの「収益の受け取り」の画面で確かめられます。`}
        </p>
      </AlertDescription>
    </Alert>
  )
}

/**
 * 振込は日本の銀行口座（円）だけ。日本の Stripe からは海外の口座へ送れない（cross-border payouts は米・英・EEA・加・瑞のプラットフォームだけ）。
 * 海外の方は参加しなければ、推しは今までどおりコインで届く（参加するとユーザーへの有料コインの推しが円の報酬になり、口座がないと受け取れない）
 */
export function JapanBankOnlyNotice() {
  const { t } = useLingui()
  return (
    <Alert>
      <GlobeIcon className="size-4" />
      <AlertDescription className="space-y-1 text-sm leading-6">
        <p className="font-semibold">
          {t`振込先は日本の銀行口座（円）だけです`}
        </p>
        <p className="text-muted-foreground">
          {t`海外にお住まいで日本の口座がない方は、参加しないでください。参加しなければ、推しはこれまでどおりコインで受け取れます。推し・リクエスト・プランはコインなので、どの国からでも使えます。`}
        </p>
      </AlertDescription>
    </Alert>
  )
}

/**
 * 本人確認（Stripe）がどうしても通らない人へ。運営が個別に振り込む（オーナーの方針）
 */
function ManualPayoutNote() {
  const { t } = useLingui()
  return (
    <div className="rounded-lg border border-dashed p-3 text-sm leading-6">
      <p className="font-semibold">{t`本人確認や口座の登録ができないときは`}</p>
      <p className="text-muted-foreground">
        {t`カメラの写真が通らない、登録の画面に進めないなどで、どうしても登録できない場合は、運営が個別に振り込みます。換金したいときに、お問い合わせからご連絡ください。`}{" "}
        <Link
          to="/support/chat"
          className="text-blue-500 underline underline-offset-2"
        >
          {t`お問い合わせ`}
        </Link>
      </p>
    </div>
  )
}

function StepItem(props: {
  n: number
  state: "done" | "current" | "todo"
  title: string
  children?: React.ReactNode
}) {
  return (
    <li className="flex gap-3">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full font-bold text-sm",
          props.state === "done" && "bg-emerald-600 text-white",
          props.state === "current" &&
            "bg-primary text-primary-foreground ring-4 ring-primary/20",
          props.state === "todo" && "bg-muted text-muted-foreground",
        )}
      >
        {props.state === "done" ? <CheckIcon className="size-4" /> : props.n}
      </span>
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <p
          className={cn(
            "font-semibold",
            props.state === "todo" && "text-muted-foreground",
          )}
        >
          {props.title}
        </p>
        {props.state !== "todo" && props.children}
      </div>
    </li>
  )
}

function NeedItem(props: {
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  const Icon = props.icon
  return (
    <li className="flex items-start gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span>{props.children}</span>
    </li>
  )
}

function FaqItem(props: { q: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-semibold">{props.q}</dt>
      <dd className="text-muted-foreground">{props.children}</dd>
    </div>
  )
}

function BalanceTile(props: {
  label: string
  value: number
  hint?: string
  accent?: boolean
}) {
  const locale = useLocale()
  return (
    <div
      className={cn(
        "rounded-xl border p-3",
        props.accent && "border-emerald-500/40 bg-emerald-500/5",
      )}
    >
      <div className="text-muted-foreground text-xs">{props.label}</div>
      <div className="font-bold text-lg tabular-nums">
        {formatYen(props.value, locale)}
      </div>
      {props.hint && (
        <div className="text-[11px] text-muted-foreground">{props.hint}</div>
      )}
    </div>
  )
}

function PayoutList(props: { payouts: CreatorRewardPayout[] }) {
  const locale = useLocale()
  const { t: tl } = useLingui()
  const label: Record<CreatorRewardPayout["status"], string> = {
    AWAITING_APPROVAL: tl({ message: `確認中`, context: "Under review" }),
    READY: tl`振込予定`,
    SENDING: tl`送金中`,
    SENT: tl`送金済み`,
    FAILED: tl`失敗`,
    CANCELED: tl`取り消し`,
  }
  if (props.payouts.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{tl`振込の記録`}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {props.payouts.map((p) => (
          <div key={p.id} className="space-y-1 border-b pb-2 last:border-0">
            <div className="flex items-center justify-between">
              <span>{p.period}</span>
              <Badge variant="secondary">{label[p.status]}</Badge>
            </div>
            <div className="grid grid-cols-2 text-muted-foreground text-xs">
              <span>{tl({ message: `報酬`, context: "Rewards" })}</span>
              <span className="text-right">
                {formatYen(p.grossYen, locale)}
              </span>
              <span>{tl`所得税（源泉徴収）`}</span>
              <span className="text-right">
                -{formatYen(p.withholdingYen, locale)}
              </span>
              <span>{tl`振込手数料`}</span>
              <span className="text-right">-{formatYen(p.feeYen, locale)}</span>
              <span className="font-bold text-foreground">{tl`振込額`}</span>
              <span className="text-right font-bold text-foreground">
                {formatYen(p.netYen, locale)}
              </span>
            </div>
            {p.sentAt && (
              <div className="text-muted-foreground text-xs">
                {tl`送金日`}: {formatDate(p.sentAt, locale)}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function EarningList(props: { earnings: CreatorRewardEarning[] }) {
  const locale = useLocale()
  const { t: tl } = useLingui()
  const label: Record<CreatorRewardEarning["status"], string> = {
    HOLDING: tl`確認期間中`,
    HELD: tl`次の振込に入る`,
    IN_PAYOUT: tl`振込の準備中`,
    PAID: tl`振込済み`,
    REVERSED: tl({ message: `取り消し`, context: "Reversed" }),
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{tl`もらった推しの明細`}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {props.earnings.length === 0 ? (
          <p className="text-muted-foreground">{tl`まだ報酬はありません`}</p>
        ) : (
          <div className="divide-y">
            {props.earnings.map((e) => (
              <div key={e.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <div>
                    {e.kind === "CLAWBACK"
                      ? tl`返金による差し引き`
                      : e.kind === "REQUEST"
                        ? tl`有料リクエスト`
                        : // 過去に作品から送られた推しも、あなた（ユーザー）への推しとして出す
                          tl`推し`}
                    <span className="ml-2 text-muted-foreground text-xs">
                      {e.coins.toLocaleString()}{" "}
                      {tl({ message: `コイン`, context: "coins" })}
                    </span>
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {formatDate(e.createdAt, locale)}
                    {e.status === "HOLDING" &&
                      tl` ・ ${formatDate(e.availableAt, locale)} に確認期間が終わります`}
                    {e.expectedCloseAt &&
                      tl` ・ 振込予定 ${formatDate(e.expectedCloseAt, locale)}（最短）`}
                  </div>
                </div>
                <Badge variant="outline">{label[e.status]}</Badge>
                <span className="w-20 text-right font-medium">
                  {formatYen(e.amountYen, locale)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
