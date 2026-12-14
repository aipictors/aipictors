import { useLingui } from "@lingui/react/macro"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  RequestUserChip,
  type RequestUsers,
} from "~/components/requests/request-ui"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import {
  formatCoins,
  formatDateTime,
  type RequestPlan,
  requestErrorMessage,
  requestsGet,
  requestsPost,
} from "~/lib/requests-api"

type AdminPlan = RequestPlan & {
  reportCount: number
  openReportCount: number
  moderatedReason: string | null
  /** Aipictors のユーザー ID か「discord:<Discord のユーザー ID>」 */
  moderatedBy: string | null
  moderatedAt: number | null
}

type AdminPlanReport = {
  id: string
  plan_id: string
  reporter_user_id: string
  reason: string
  status: string
  created_at: number
}

type AdminPlanList = {
  plans: AdminPlan[]
  reports: AdminPlanReport[]
  users: RequestUsers
}

const FILTERS = [
  { value: "reported", label: "未対応の通報あり" },
  { value: "active", label: "公開中" },
  { value: "moderated", label: "運営が削除" },
  { value: "all", label: "すべて" },
]

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "公開",
  HIDDEN: "非公開",
  DELETED: "削除済み",
}

/** 有料リクエストのプラン: 通報の確認・運営による削除（理由は作者に通知）・削除の取り消し */
export function AdminPlans() {
  const { i18n } = useLingui()
  const [filter, setFilter] = useState("reported")
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")
  const [list, setList] = useState<AdminPlanList | null>(null)

  const load = useCallback(async () => {
    try {
      setList(
        await requestsGet<AdminPlanList>({
          op: "admin-plans",
          filter,
          q: search,
        }),
      )
    } catch (e) {
      toast.error(requestErrorMessage(e, i18n))
    }
  }, [filter, search])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={filter === f.value ? "default" : "secondary"}
            className="rounded-full"
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
        <form
          className="ml-auto flex gap-1"
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(query.trim())
          }}
        >
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="プラン ID・ユーザー ID・タイトル"
            className="h-8 w-56"
          />
          <Button size="sm" type="submit" variant="secondary">
            検索
          </Button>
        </form>
      </div>

      {!list ? (
        <p className="text-muted-foreground text-sm">読み込み中...</p>
      ) : list.plans.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          該当するプランはありません
        </p>
      ) : (
        <div className="space-y-2">
          {list.plans.map((plan) => (
            <AdminPlanCard
              key={plan.id}
              plan={plan}
              users={list.users}
              reports={list.reports.filter((r) => r.plan_id === plan.id)}
              onChanged={load}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function AdminPlanCard(props: {
  plan: AdminPlan
  users: RequestUsers
  reports: AdminPlanReport[]
  onChanged: () => void
}) {
  const { i18n } = useLingui()
  const { plan } = props
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)

  const act = async (action: "delete" | "restore" | "resolve_reports") => {
    if (action === "delete" && !reason.trim()) {
      toast.error("理由を書いてください（作者に通知されます）")
      return
    }
    const label =
      action === "delete"
        ? "削除して作者に通知"
        : action === "restore"
          ? "削除を取り消し（受付は止めたまま）"
          : "通報を対応済みに"
    if (!window.confirm(`プラン #${plan.id} を${label}しますか？`)) return
    setBusy(true)
    try {
      await requestsPost({
        op: "admin-plan-action",
        id: plan.id,
        action,
        reason,
      })
      toast.success(`${label}しました`)
      setReason("")
      props.onChanged()
    } catch (e) {
      toast.error(requestErrorMessage(e, i18n))
    } finally {
      setBusy(false)
    }
  }

  const moderator = plan.moderatedBy?.startsWith("discord:")
    ? `Discord ${plan.moderatedBy.slice("discord:".length)}`
    : plan.moderatedBy
      ? (props.users[plan.moderatedBy]?.name ?? plan.moderatedBy)
      : null

  return (
    <Card>
      <CardContent className="space-y-2 p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground text-xs">#{plan.id}</span>
          <span className="rounded-full bg-muted px-2 text-xs">
            {STATUS_LABELS[plan.status] ?? plan.status}
          </span>
          {plan.status === "DELETED" ? (
            <span className="font-bold">{plan.title}</span>
          ) : (
            <Link
              to={`/requests/plans/${plan.id}`}
              className="font-bold underline"
              target="_blank"
            >
              {plan.title}
            </Link>
          )}
          <span>{formatCoins(plan.priceCoins)} コイン</span>
          {plan.allowsR18 && <span className="text-rose-500 text-xs">R18</span>}
          {plan.openReportCount > 0 && (
            <span className="rounded-full bg-rose-500 px-2 text-white text-xs">
              未対応の通報 {plan.openReportCount}
            </span>
          )}
          {(plan.activeCount ?? 0) > 0 && (
            <span className="text-amber-600 text-xs">
              進行中の依頼 {plan.activeCount}
            </span>
          )}
          <span className="ml-auto text-muted-foreground text-xs">
            {formatDateTime(plan.updatedAt)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          作者 <RequestUserChip user={props.users[plan.userId]} />
          <span className="text-muted-foreground">ID {plan.userId}</span>
        </div>
        <p className="line-clamp-3 whitespace-pre-wrap text-muted-foreground text-xs">
          {plan.description}
        </p>
        {plan.moderatedAt !== null && (
          <p className="rounded-md bg-rose-50 p-2 text-xs dark:bg-rose-950">
            {formatDateTime(plan.moderatedAt)} に運営が削除（{moderator}）
            <br />
            理由: {plan.moderatedReason}
          </p>
        )}
        {props.reports.length > 0 && (
          <div className="space-y-1 rounded-md bg-muted p-2 text-xs">
            {props.reports.slice(0, 10).map((r) => (
              <p key={r.id} className="whitespace-pre-wrap">
                <span className="text-muted-foreground">
                  {formatDateTime(r.created_at)} 通報者 {r.reporter_user_id}
                  {r.status === "OPEN" ? "（未対応）" : "（対応済み）"}:
                </span>{" "}
                {r.reason}
              </p>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {plan.status !== "DELETED" && (
            <>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                placeholder="削除の理由（作者への通知に載ります）"
                className="h-8 max-w-sm"
              />
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => act("delete")}
              >
                削除して通知
              </Button>
            </>
          )}
          {plan.status === "DELETED" && plan.moderatedAt !== null && (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => act("restore")}
            >
              削除を取り消す
            </Button>
          )}
          {plan.openReportCount > 0 && plan.status !== "DELETED" && (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => act("resolve_reports")}
            >
              問題なし（通報を対応済みに）
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
