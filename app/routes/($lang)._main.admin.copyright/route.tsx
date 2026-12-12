import type { MetaFunction } from "@remix-run/cloudflare"
import { Link } from "~/lib/app/locale-router"
import { Loader2Icon, RefreshCwIcon, ScaleIcon } from "lucide-react"
import { useCallback, useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { AdminPageShell } from "~/components/admin-page-shell"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    {
      title: "著作権の申請",
      enTitle: "Copyright claims",
      description: "権利者の申請・異議申し立ての確認",
      enDescription: "Copyright notices and counter-notices",
      isIndex: false,
    },
    undefined,
    props.params.lang,
  )
}

type Claim = {
  caseNo: string
  kind: "notice" | "counter"
  status: string
  parentCaseNo: string | null
  claimantName: string
  claimantEmail: string
  claimantRole: string | null
  rightsHolderName: string | null
  workDescription: string | null
  proofUrls: string[]
  targetUrls: string[]
  targetModelIds: string[]
  description: string
  signature: string
  verification: string
  verificationNote: string | null
  actionTaken: string | null
  staffNote: string | null
  legalActionAt: number | null
  deadlineAt: number | null
  createdAt: number
  updatedAt: number
}

type Detail = {
  claim: Claim
  events: { actor: string; event: string; detail: string | null; createdAt: number }[]
  models: { id: string; name: string; status: string; userId: string; sourceUrl: string | null; sourceCreator: string | null; disabledReason: string | null }[]
}

const TABS: { key: string; label: string }[] = [
  { key: "needs_staff", label: "運営の確認待ち" },
  { key: "verifying", label: "本人確認待ち" },
  { key: "counter_waiting", label: "異議申し立て（期限待ち）" },
  { key: "actioned", label: "対応済み" },
  { key: "all", label: "すべて" },
]

const STATUS_LABEL: Record<string, string> = {
  received: "受付",
  verifying: "本人確認待ち",
  needs_staff: "運営の確認待ち",
  actioned: "公開停止済み",
  counter_filed: "異議あり",
  counter_waiting: "期限待ち",
  restored: "復元済み",
  rejected: "却下",
  closed: "終了",
}

const callAdmin = async <T,>(op: string, body: Record<string, unknown>) => {
  const headers = await getViewerRequestHeaders({ includeJsonContentType: true })
  const response = await fetch(`/api/admin/copyright/${op}`, { method: "POST", headers, body: JSON.stringify(body) })
  const json = (await response.json().catch(() => null)) as { error?: string | null; data?: T } | null
  if (!response.ok || !json || json.error || json.data === undefined) {
    throw new Error(json?.error ?? `HTTP ${response.status}`)
  }
  return json.data
}

const formatTime = (epoch: number) =>
  new Date(epoch * 1000).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tokyo" })

/**
 * 著作権の申請（権利者の申し立て・投稿者の異議申し立て）の確認と操作
 */
export default function AdminCopyright() {
  const auth = useContext(AuthContext)
  const [tab, setTab] = useState("needs_staff")
  const [list, setList] = useState<{ claims: Claim[]; counts: Record<string, number> } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [note, setNote] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  const loadList = useCallback(async () => {
    setBusy(true)
    try {
      setList(await callAdmin("list", tab === "all" ? {} : { status: tab }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "読み込みに失敗しました")
    } finally {
      setBusy(false)
    }
  }, [tab])

  const loadDetail = useCallback(async (caseNo: string) => {
    try {
      setDetail(await callAdmin("claim", { caseNo }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "読み込みに失敗しました")
    }
  }, [])

  useEffect(() => {
    if (auth.isLoading || auth.isNotLoggedIn) return
    void loadList()
  }, [auth.isLoading, auth.isNotLoggedIn, loadList])

  useEffect(() => {
    if (selected) void loadDetail(selected)
  }, [selected, loadDetail])

  const act = async (action: string, confirmText?: string) => {
    if (!detail) return
    if (confirmText && !window.confirm(confirmText)) return
    setBusy(true)
    try {
      await callAdmin("action", { caseNo: detail.claim.caseNo, action, note, message })
      toast.success("反映しました")
      setNote("")
      setMessage("")
      await Promise.all([loadDetail(detail.claim.caseNo), loadList()])
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "操作に失敗しました")
    } finally {
      setBusy(false)
    }
  }

  const c = detail?.claim

  return (
    <AdminPageShell
      title="著作権の申請"
      description="権利者の申請と投稿者の異議申し立て。Civitai の本人確認が取れたモデルは自動で公開停止になります。ここでは運営の確認待ちのものを処理します"
      icon={ScaleIcon}
    >
      <div className="space-y-4 text-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((item) => (
            <Button key={item.key} size="sm" variant={tab === item.key ? "default" : "outline"} onClick={() => { setTab(item.key); setSelected(null); setDetail(null) }}>
              {item.label}
              {item.key !== "all" && (list?.counts[item.key] ?? 0) > 0 && <Badge variant="secondary" className="ml-1.5">{list?.counts[item.key]}</Badge>}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => void loadList()}>
            {busy ? <Loader2Icon className="size-4 animate-spin" /> : <RefreshCwIcon className="size-4" />}
          </Button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-2">
            {list?.claims.length === 0 && <p className="rounded-2xl border border-white/10 p-6 text-center text-slate-400 text-sm">ありません</p>}
            {list?.claims.map((item) => (
              <button key={item.caseNo} type="button" onClick={() => setSelected(item.caseNo)} className={cn("w-full rounded-2xl border p-3 text-left transition", selected === item.caseNo ? "border-sky-400/60 bg-sky-500/10" : "border-white/10 bg-white/5 hover:bg-white/10")}>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-medium">{item.caseNo}</span>
                  <Badge variant="outline">{STATUS_LABEL[item.status] ?? item.status}</Badge>
                  <span className="ml-auto text-slate-400">{formatTime(item.createdAt)}</span>
                </div>
                <p className="mt-1 line-clamp-1 font-medium text-sm">{item.claimantName}（{item.kind === "counter" ? "異議" : item.claimantRole === "agent" ? "代理人" : "権利者"}）</p>
                <p className="mt-0.5 line-clamp-2 text-slate-400 text-xs">{item.description}</p>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            {!c && <p className="py-10 text-center text-slate-400 text-sm">左から選んでください</p>}
            {c && detail && (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold font-mono">{c.caseNo}</span>
                  <Badge variant="outline">{STATUS_LABEL[c.status] ?? c.status}</Badge>
                  <Badge variant="outline">{c.kind === "counter" ? "異議申し立て" : "権利侵害の申し立て"}</Badge>
                  {c.parentCaseNo && <button type="button" className="text-sky-300 text-xs underline" onClick={() => setSelected(c.parentCaseNo)}>元: {c.parentCaseNo}</button>}
                </div>
                <dl className="space-y-1 text-slate-300 text-xs leading-6">
                  <div>申立人: {c.claimantName} &lt;{c.claimantEmail}&gt; {c.rightsHolderName && `（権利者: ${c.rightsHolderName}）`}署名: {c.signature}</div>
                  <div>本人確認: {c.verification}{c.verificationNote ? `（${c.verificationNote}）` : ""}</div>
                  {c.actionTaken && <div>対応: {c.actionTaken}</div>}
                  {c.deadlineAt && <div>異議の期限: {formatTime(c.deadlineAt)}</div>}
                  {c.legalActionAt && <div className="text-amber-300">法的手続きの連絡あり: {formatTime(c.legalActionAt)}</div>}
                </dl>
                <div>
                  <p className="font-bold text-xs text-slate-400">{c.kind === "counter" ? "根拠" : "侵害されたと考える著作物"}</p>
                  <p className="whitespace-pre-wrap">{c.workDescription}</p>
                </div>
                <div>
                  <p className="font-bold text-xs text-slate-400">説明</p>
                  <p className="whitespace-pre-wrap">{c.description}</p>
                </div>
                <div>
                  <p className="font-bold text-xs text-slate-400">対象の URL</p>
                  <ul className="space-y-0.5">{c.targetUrls.map((url) => <li key={url}><a className="break-all text-sky-300 underline" href={url} target="_blank" rel="noreferrer">{url}</a></li>)}</ul>
                </div>
                {c.proofUrls.length > 0 && (
                  <div>
                    <p className="font-bold text-xs text-slate-400">権利者であることの URL</p>
                    <ul className="space-y-0.5">{c.proofUrls.map((url) => <li key={url}><a className="break-all text-sky-300 underline" href={url} target="_blank" rel="noreferrer">{url}</a></li>)}</ul>
                    <p className="mt-1 text-slate-400 text-xs">受付番号 {c.kind === "notice" ? c.caseNo : c.parentCaseNo} が書かれているか、作者名が取り込み元と合うかを見てください。</p>
                  </div>
                )}
                {detail.models.length > 0 && (
                  <div>
                    <p className="font-bold text-xs text-slate-400">対象のモデル</p>
                    <ul className="space-y-1">
                      {detail.models.map((m) => (
                        <li key={m.id} className="rounded-lg border border-white/10 p-2 text-xs">
                          <Link to={`/models/u/${m.id}`} target="_blank" className="font-medium underline">{m.name}</Link>
                          <Badge variant="outline" className="ml-2">{m.status}</Badge>
                          <span className="ml-2 text-slate-400">登録者 #{m.userId}・取り込み元の作者 {m.sourceCreator ?? "—"}</span>
                          {m.sourceUrl && <a className="ml-2 text-sky-300 underline" href={m.sourceUrl} target="_blank" rel="noreferrer">取り込み元</a>}
                          {m.disabledReason && <span className="ml-2 text-slate-400">理由: {m.disabledReason}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="font-bold text-xs text-slate-400">経過</p>
                  <ul className="space-y-0.5 text-xs text-slate-300">
                    {detail.events.map((e, i) => <li key={`${e.createdAt}-${i}`}>{formatTime(e.createdAt)} {e.actor} {e.event}{e.detail ? `: ${e.detail}` : ""}</li>)}
                  </ul>
                </div>
                {c.staffNote && <p className="text-slate-300 text-xs">運営メモ: {c.staffNote}</p>}

                <div className="space-y-2 border-white/10 border-t pt-3">
                  <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="運営メモ（記録に残ります）" />
                  <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="申立人へのメール本文（空なら送りません。署名は自動で付きます）" />
                  <div className="flex flex-wrap gap-2">
                    {c.kind === "notice" && <Button size="sm" disabled={busy} onClick={() => void act("suspend", "対象のモデルを公開停止にします。よろしいですか？")}>モデルを公開停止にする</Button>}
                    {c.kind === "notice" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("reverify")}>もう一度自動確認</Button>}
                    {c.kind === "counter" && <Button size="sm" disabled={busy} onClick={() => void act("restore", "停止したモデルを復元します。よろしいですか？")}>モデルを復元する</Button>}
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("legal_action", "申立人から法的手続きの連絡があったことを記録します（期限が来ても復元されません）")}>法的手続きの連絡あり</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("note")}>メモ・メール送信のみ</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("reject", "この申請を却下します。よろしいですか？")}>却下</Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act("close")}>終了</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminPageShell>
  )
}
