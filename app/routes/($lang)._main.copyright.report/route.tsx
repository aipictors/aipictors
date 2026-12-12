import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { useSearchParams } from "@remix-run/react"
import { CheckCircle2Icon, Loader2Icon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Checkbox } from "~/components/ui/checkbox"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import { Textarea } from "~/components/ui/textarea"
import { config } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: "著作権侵害の申請フォーム",
      enTitle: "Copyright notice form",
      description: "権利者の方の著作権侵害の申し立てフォーム（ログイン不要）",
      enDescription: "Copyright notice form for rights holders (no login needed)",
      isIndex: false,
    },
    undefined,
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

type Role = "owner" | "agent"

/**
 * 権利侵害の申し立て（Copyright Notice）。ログイン不要。送ると受付番号が出る
 */
export default function CopyrightReportPage() {
  const t = useContentText()
  const [search] = useSearchParams()
  const [role, setRole] = useState<Role>("owner")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [rightsHolderName, setRightsHolderName] = useState("")
  const [workDescription, setWorkDescription] = useState("")
  const [proofUrls, setProofUrls] = useState("")
  const [targetUrls, setTargetUrls] = useState(search.get("target") ?? "")
  const [description, setDescription] = useState("")
  const [goodFaith, setGoodFaith] = useState(false)
  const [accurate, setAccurate] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [signature, setSignature] = useState("")
  const [website, setWebsite] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [caseNo, setCaseNo] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    setSending(true)
    try {
      const response = await fetch("/api/copyright/notices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          role,
          name,
          email,
          rightsHolderName,
          workDescription,
          proofUrls: proofUrls.split(/\s*\n\s*/).filter(Boolean),
          targetUrls: targetUrls.split(/\s*\n\s*/).filter(Boolean),
          description,
          signature,
          statements: [
            goodFaith && "good_faith",
            accurate && "accurate",
            authorized && "authorized",
          ].filter(Boolean),
          locale: t.isEnglish ? "en" : "ja",
          website,
        }),
      })
      const json = (await response.json().catch(() => null)) as {
        error?: string | null
        data?: { caseNo?: string } | null
      } | null
      if (!response.ok || !json?.data?.caseNo) {
        setError(
          json?.error ??
            t.pick("送信に失敗しました。時間をおいてもう一度お試しください", "Could not send. Please try again later."),
        )
        return
      }
      setCaseNo(json.data.caseNo)
    } catch {
      setError(t.pick("送信に失敗しました。時間をおいてもう一度お試しください", "Could not send. Please try again later."))
    } finally {
      setSending(false)
    }
  }

  if (caseNo) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2Icon className="size-6 text-green-600" />
              {t.pick("申請を受け付けました", "We received your notice")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-7">
            <p>
              {t.pick("受付番号", "Case number")}:{" "}
              <code className="rounded bg-muted px-2 py-1 font-bold text-base">{caseNo}</code>
            </p>
            <p>
              {t.pick(
                "ご入力のメールアドレスに受付メールをお送りしました（届かないときも、この受付番号で手続きできます）。この番号は控えておいてください。",
                "We sent a receipt to your email address (you can still use this case number if it does not arrive). Please keep it.",
              )}
            </p>
            <div className="space-y-2 rounded-xl border bg-muted/40 p-4">
              <p className="font-bold">{t.pick("本人確認のお願い", "Verifying that you are the rights holder")}</p>
              <p>
                {t.pick(
                  `権利者ご本人の申請で、対象が Civitai から取り込まれたみんなのモデルの場合は、Civitai のご自身のモデルページの説明欄に、受付番号「${caseNo}」を書いてください（プロフィールは自動で読み取れないことがあり、その場合は運営の確認になります）。確認できた時点で、自動で対象のモデルを公開停止にします（復元できる停止です）。確認は申請から 3 日間くり返します。確認後は消してかまいません。`,
                  `If you are the rights holder and the target is a community model imported from Civitai, write the case number "${caseNo}" in the description of one of your own models on Civitai (a profile text may not be readable automatically, in which case staff review it). When we confirm it, we automatically suspend the model (a reversible suspension). We keep checking for 3 days. You may remove it afterwards.`,
                )}
              </p>
              <p>
                {t.pick(
                  "それ以外の申請は、運営が内容を確認します（目安は 5 営業日以内の状況連絡です）。",
                  "Other notices are reviewed by our staff (we aim to update you within 5 business days).",
                )}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/copyright">{t.pick("著作権ポリシーに戻る", "Back to the copyright policy")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const statementsOk = goodFaith && accurate && authorized
  const canSubmit =
    !sending &&
    statementsOk &&
    name.trim() !== "" &&
    email.trim() !== "" &&
    workDescription.trim() !== "" &&
    targetUrls.trim() !== "" &&
    description.trim() !== "" &&
    signature.trim() !== "" &&
    (role === "owner" || rightsHolderName.trim() !== "")

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <h1 className="font-bold text-3xl tracking-tight">
          {t.pick("著作権侵害の申請フォーム", "Copyright notice form")}
        </h1>
        <p className="text-muted-foreground text-sm leading-7">
          {t.pick(
            "権利者の方（または代理の方）が、Aipictors の作品・モデルが自分の著作物を許可なく使っていると考える場合の申請です。ログインは不要です。送る前に、",
            "For rights holders (or their agents) who believe a work or model on Aipictors uses their copyrighted work without permission. No login needed. Before you send, please read the ",
          )}
          <Link to="/copyright" className="text-blue-600 underline dark:text-blue-400">
            {t.pick("著作権ポリシー", "copyright policy")}
          </Link>
          {t.pick("をお読みください。", ".")}
        </p>
      </div>

      <div className="space-y-5">
        <div className="space-y-2">
          <Label>{t.pick("あなたは", "You are")}</Label>
          <RadioGroup value={role} onValueChange={(v) => setRole(v as Role)} className="flex gap-6">
            <div className="flex items-center gap-2">
              <RadioGroupItem value="owner" id="role-owner" />
              <Label htmlFor="role-owner">{t.pick("権利者本人", "The rights holder")}</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="agent" id="role-agent" />
              <Label htmlFor="role-agent">{t.pick("代理人", "An agent")}</Label>
            </div>
          </RadioGroup>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="cr-name">{t.pick("お名前", "Your name")}</Label>
            <Input id="cr-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cr-email">{t.pick("連絡のとれるメールアドレス", "Contact email")}</Label>
            <Input id="cr-email" type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>

        {role === "agent" && (
          <div className="space-y-2">
            <Label htmlFor="cr-holder">{t.pick("権利者の名前", "Rights holder's name")}</Label>
            <Input id="cr-holder" value={rightsHolderName} maxLength={200} onChange={(e) => setRightsHolderName(e.target.value)} />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="cr-work">{t.pick("侵害されたと考える著作物", "The copyrighted work you believe is infringed")}</Label>
          <Textarea
            id="cr-work"
            rows={3}
            maxLength={2000}
            value={workDescription}
            onChange={(e) => setWorkDescription(e.target.value)}
            placeholder={t.pick("作品名・モデル名など。複数ある場合は代表的なものを並べてください", "Title or model name. For several works, list representative ones")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cr-target">{t.pick("侵害していると考える Aipictors の URL（1 行に 1 つ）", "Aipictors URLs you believe infringe (one per line)")}</Label>
          <Textarea
            id="cr-target"
            rows={3}
            value={targetUrls}
            onChange={(e) => setTargetUrls(e.target.value)}
            placeholder="https://www.aipictors.com/models/u/..."
          />
          <p className="text-muted-foreground text-xs">
            {t.pick(
              "みんなのモデルのページ（/models/u/…）は、条件が合えば自動で確認します。投稿作品（/posts/…）は運営が確認します。",
              "Community model pages (/models/u/…) can be verified automatically if the conditions are met. Works (/posts/…) are reviewed by staff.",
            )}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cr-proof">{t.pick("権利者であることが分かる URL（1 行に 1 つ）", "URLs that show you are the rights holder (one per line)")}</Label>
          <Textarea
            id="cr-proof"
            rows={3}
            value={proofUrls}
            onChange={(e) => setProofUrls(e.target.value)}
            placeholder="https://civitai.com/user/..."
          />
          <p className="text-muted-foreground text-xs">
            {t.pick(
              "Civitai・pixiv・X のプロフィールや作品ページなど。Civitai のモデルを取り込まれた場合は、ご自身の Civitai のモデルページの URL を入れてください（受付後に、そこへ受付番号を書いていただきます）。",
              "Your profile or work page on Civitai, pixiv or X. If the model was imported from Civitai, enter the URL of one of your own Civitai model pages (after we receive the notice you will write the case number there).",
            )}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cr-desc">{t.pick("説明（どの点が侵害にあたると考えるか）", "Description (why you believe it infringes)")}</Label>
          <Textarea id="cr-desc" rows={5} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="space-y-3 rounded-xl border p-4">
          <p className="font-bold text-sm">{t.pick("宣誓", "Statements")}</p>
          {[
            [goodFaith, setGoodFaith, "cr-s1", "権利者・代理人・法律の許可を受けていない利用だと、合理的な根拠に基づいて善意で考えています。", "I have a good-faith belief, based on reasonable grounds, that the use is not authorized by the rights holder, its agent or the law."],
            [accurate, setAccurate, "cr-s2", "この申請の内容は正確です。", "The information in this notice is accurate."],
            [authorized, setAuthorized, "cr-s3", "私は権利者本人であるか、権利者のために申請する権限があります。", "I am the rights holder or am authorized to act for the rights holder."],
          ].map(([value, set, id, ja, en]) => (
            <div key={id as string} className="flex items-start gap-2">
              <Checkbox
                id={id as string}
                checked={value as boolean}
                onCheckedChange={(v) => (set as (v: boolean) => void)(v === true)}
              />
              <Label htmlFor={id as string} className="font-normal leading-6">
                {t.pick(ja as string, en as string)}
              </Label>
            </div>
          ))}
          <p className="text-muted-foreground text-xs">
            {t.pick(
              "故意に事実と異なる申請をした場合は、それによって生じた損害について責任を負うことがあります。",
              "If you knowingly make a materially false notice, you may be liable for the damage it causes.",
            )}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cr-sign">{t.pick("電子署名（お名前を入力してください）", "Electronic signature (type your name)")}</Label>
          <Input id="cr-sign" value={signature} maxLength={100} onChange={(e) => setSignature(e.target.value)} />
        </div>

        {/* ボット対策（人には見えない欄。入力があれば保存しない） */}
        <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="cr-website">Website</label>
          <input id="cr-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-700 text-sm dark:bg-red-950/30 dark:text-red-300">
            {error}
          </p>
        )}

        <Button size="lg" disabled={!canSubmit} onClick={() => void submit()}>
          {sending && <Loader2Icon className="mr-2 size-4 animate-spin" />}
          {t.pick("申請を送信する", "Submit notice")}
        </Button>
      </div>
    </div>
  )
}
