import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { useSearchParams } from "@remix-run/react"
import { CheckCircle2Icon, Loader2Icon } from "lucide-react"
import { useContext, useState } from "react"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Checkbox } from "~/components/ui/checkbox"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Textarea } from "~/components/ui/textarea"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: "異議申し立てフォーム（著作権）",
      enTitle: "Counter-notice form (copyright)",
      description: "著作権の申請で公開停止になったモデルの異議申し立て（ログイン必須）",
      enDescription: "Counter-notice for a model suspended by a copyright notice (login required)",
      isIndex: false,
    },
    undefined,
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/**
 * 異議申し立て（Counter Notice）。ログインしている投稿者のモデルが対象のときだけ受け付ける
 */
export default function CopyrightCounterPage() {
  const t = useContentText()
  const auth = useContext(AuthContext)
  const [search] = useSearchParams()
  const [caseNo, setCaseNo] = useState(search.get("case") ?? "")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [description, setDescription] = useState("")
  const [basis, setBasis] = useState("")
  const [proofUrls, setProofUrls] = useState("")
  const [goodFaith, setGoodFaith] = useState(false)
  const [accurate, setAccurate] = useState(false)
  const [consent, setConsent] = useState(false)
  const [signature, setSignature] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ caseNo: string; deadlineAt: number } | null>(null)

  const submit = async () => {
    setError(null)
    setSending(true)
    try {
      const headers = await getViewerRequestHeaders({ includeJsonContentType: true })
      const response = await fetch("/api/copyright/counters", {
        method: "POST",
        headers,
        body: JSON.stringify({
          caseNo: caseNo.trim(),
          name,
          email,
          description,
          workDescription: basis,
          proofUrls: proofUrls.split(/\s*\n\s*/).filter(Boolean),
          signature,
          statements: [goodFaith && "good_faith", accurate && "accurate", consent && "consent"].filter(Boolean),
          locale: t.isEnglish ? "en" : "ja",
        }),
      })
      const json = (await response.json().catch(() => null)) as {
        error?: string | null
        data?: { caseNo?: string; deadlineAt?: number } | null
      } | null
      if (!response.ok || !json?.data?.caseNo) {
        setError(json?.error ?? t.pick("送信に失敗しました。時間をおいてもう一度お試しください", "Could not send. Please try again later."))
        return
      }
      setDone({ caseNo: json.data.caseNo, deadlineAt: json.data.deadlineAt ?? 0 })
    } catch {
      setError(t.pick("送信に失敗しました。時間をおいてもう一度お試しください", "Could not send. Please try again later."))
    } finally {
      setSending(false)
    }
  }

  if (done) {
    const deadline = done.deadlineAt
      ? new Date(done.deadlineAt * 1000).toLocaleDateString(t.isEnglish ? "en-US" : "ja-JP", { timeZone: "Asia/Tokyo" })
      : null
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2Icon className="size-6 text-green-600" />
              {t.pick("異議申し立てを受け付けました", "We received your counter-notice")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-7">
            <p>
              {t.pick("受付番号", "Case number")}: <code className="rounded bg-muted px-2 py-1 font-bold text-base">{done.caseNo}</code>
            </p>
            <p>
              {t.pick(
                `申請者に異議申し立てがあったことをお伝えします。${deadline ? `${deadline} まで（土日を除く 15 営業日）に` : "土日を除く 15 営業日のあいだに"}、申請者から法的な手続きの連絡がない場合は、停止したモデルを復元します。連絡があった場合は、復元せず、その結果を待ちます。`,
                `We will tell the complainant. If we do not hear of legal action from them${deadline ? ` by ${deadline} (15 business days, excluding weekends)` : " within 15 business days (excluding weekends)"}, we will restore the suspended model. If they report legal action, we will not restore it and will wait for the outcome.`,
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (auth.isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Loader2Icon className="size-5 animate-spin" />
      </div>
    )
  }

  if (auth.isNotLoggedIn) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <h1 className="font-bold text-3xl tracking-tight">{t.pick("異議申し立てフォーム", "Counter-notice form")}</h1>
        <p className="leading-7">
          {t.pick(
            "異議申し立ては、公開停止になったモデルを登録したアカウントで、ログインして送ってください。",
            "Please log in with the account that registered the suspended model to file a counter-notice.",
          )}
        </p>
        <Button asChild>
          <Link to="/login">{t.pick("ログインする", "Log in")}</Link>
        </Button>
      </div>
    )
  }

  const canSubmit =
    !sending &&
    goodFaith && accurate && consent &&
    caseNo.trim() !== "" && name.trim() !== "" && email.trim() !== "" &&
    description.trim() !== "" && basis.trim() !== "" && signature.trim() !== ""

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <h1 className="font-bold text-3xl tracking-tight">{t.pick("異議申し立てフォーム", "Counter-notice form")}</h1>
        <p className="text-muted-foreground text-sm leading-7">
          {t.pick(
            "権利者の申請でモデルが公開停止になり、それが誤りや取り違えによるものだと考える場合の申し立てです。送る前に、",
            "For when your model was suspended because of a rights holder's notice and you believe it was a mistake or misidentification. Before you send, please read the ",
          )}
          <Link to="/copyright" className="text-blue-600 underline dark:text-blue-400">
            {t.pick("著作権ポリシー", "copyright policy")}
          </Link>
          {t.pick("をお読みください。", ".")}
        </p>
      </div>
      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="cn-case">{t.pick("元の申請の受付番号（お知らせに書かれています）", "Case number of the original notice (shown in our notification)")}</Label>
          <Input id="cn-case" value={caseNo} maxLength={40} onChange={(e) => setCaseNo(e.target.value)} placeholder="CR-20261212-ABC234" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cn-name">{t.pick("お名前", "Your name")}</Label>
            <Input id="cn-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cn-email">{t.pick("連絡のとれるメールアドレス", "Contact email")}</Label>
            <Input id="cn-email" type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cn-desc">{t.pick("停止が誤りや取り違えだと考える理由", "Why you believe the suspension was a mistake or misidentification")}</Label>
          <Textarea id="cn-desc" rows={5} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cn-basis">{t.pick("ご自身の権利、または作者などの許諾を示す根拠", "Evidence of your rights or of the author's permission")}</Label>
          <Textarea id="cn-basis" rows={4} maxLength={2000} value={basis} onChange={(e) => setBasis(e.target.value)} placeholder={t.pick("許諾のメール、モデルのライセンスのページなど", "A permission email, the model's license page and so on")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cn-proof">{t.pick("根拠の URL（1 行に 1 つ・任意）", "Evidence URLs (one per line, optional)")}</Label>
          <Textarea id="cn-proof" rows={3} value={proofUrls} onChange={(e) => setProofUrls(e.target.value)} />
        </div>
        <div className="space-y-3 rounded-xl border p-4">
          <p className="font-bold text-sm">{t.pick("宣誓", "Statements")}</p>
          {[
            [goodFaith, setGoodFaith, "cn-s1", "停止・削除は、誤りや取り違えによるものだと善意で考えています。", "I have a good-faith belief that the suspension or removal was a mistake or misidentification."],
            [accurate, setAccurate, "cn-s2", "この申し立ての内容は正確です。", "The information in this counter-notice is accurate."],
            [consent, setConsent, "cn-s3", "申請者に、私の名前とこの申し立ての内容が伝わることに同意します。", "I consent to my name and this counter-notice being shared with the complainant."],
          ].map(([value, set, id, ja, en]) => (
            <div key={id as string} className="flex items-start gap-2">
              <Checkbox id={id as string} checked={value as boolean} onCheckedChange={(v) => (set as (v: boolean) => void)(v === true)} />
              <Label htmlFor={id as string} className="font-normal leading-6">{t.pick(ja as string, en as string)}</Label>
            </div>
          ))}
          <p className="text-muted-foreground text-xs">
            {t.pick("故意に事実と異なる申し立てをした場合は、それによって生じた損害について責任を負うことがあります。", "If you knowingly make a materially false counter-notice, you may be liable for the damage it causes.")}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cn-sign">{t.pick("電子署名（お名前を入力してください）", "Electronic signature (type your name)")}</Label>
          <Input id="cn-sign" value={signature} maxLength={100} onChange={(e) => setSignature(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-700 text-sm dark:bg-red-950/30 dark:text-red-300">
            {error}
          </p>
        )}
        <Button size="lg" disabled={!canSubmit} onClick={() => void submit()}>
          {sending && <Loader2Icon className="mr-2 size-4 animate-spin" />}
          {t.pick("異議を申し立てる", "Submit counter-notice")}
        </Button>
      </div>
    </div>
  )
}
