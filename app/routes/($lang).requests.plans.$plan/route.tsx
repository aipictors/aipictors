import { plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useQuery } from "@apollo/client/index"
import { useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Flag,
  Images,
  Pencil,
  RefreshCcw,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  AutoTranslatedInline,
  AutoTranslatedText,
} from "~/components/auto-translated-text"
import {
  RequestShowcaseGrid,
  RequestShowcaseR18Section,
} from "~/components/requests/request-showcase"
import {
  CoinPrice,
  RequestUserChip,
  type RequestUsers,
} from "~/components/requests/request-ui"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { config, META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { Link, useNavigate } from "~/lib/app/locale-router"
import {
  planCategoryLabel,
  planImageUrls,
  type RequestPlan,
  type RequestShowcaseItem,
  requestErrorMessage,
  requestsGet,
  requestsPost,
} from "~/lib/requests-api"
import { fetchRequestsInternal } from "~/lib/server/requests-api.server"
import { cn } from "~/lib/utils"
import { createMeta } from "~/utils/create-meta"

export async function loader({ params, context }: LoaderFunctionArgs) {
  const id = String(params.plan ?? "")
  if (!/^\d+$/.test(id)) throw new Response("Not Found", { status: 404 })
  const data = await fetchRequestsInternal<{
    plan: RequestPlan
    users: RequestUsers
    showcase?: RequestShowcaseItem[]
    showcaseCount?: number
    showcaseR18Count?: number
  }>(context, `/plans/${id}`)
  if (!data?.plan) throw new Response("Not Found", { status: 404 })
  return data
}

export const meta: MetaFunction<typeof loader> = (props) =>
  createMeta(
    META.REQUEST_PLAN,
    {
      title: props.data?.plan.title ?? "",
      description: (props.data?.plan.description ?? "").slice(0, 120),
      image:
        (props.data?.plan ? planImageUrls(props.data.plan)[0] : undefined) ??
        config.defaultOgpImageUrl,
    },
    props.params.lang,
  )

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMinute,
})

export default function RequestPlanPage() {
  const {
    plan,
    users,
    showcase = [],
    showcaseCount = 0,
    showcaseR18Count = 0,
  } = useLoaderData<typeof loader>()
  const auth = useContext(AuthContext)
  const { t: tl, i18n } = useLingui()
  const creator = users[plan.userId]
  const [imageIndex, setImageIndex] = useState(0)
  const images = planImageUrls(plan)
  const isOwner = auth.userId === plan.userId
  const full =
    plan.activeCount !== undefined && plan.activeCount >= plan.maxActive
  // ページはみんなに同じものをキャッシュしているので、ブロックの関係はログインしてから確かめる
  const [viewerBlocked, setViewerBlocked] = useState(false)
  useEffect(() => {
    if (!auth.isLoggedIn || isOwner) return
    let cancelled = false
    requestsGet<{ viewerBlocked?: boolean }>({ op: "plan", id: plan.id })
      .then((result) => {
        if (!cancelled) setViewerBlocked(result.viewerBlocked === true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [auth.isLoggedIn, isOwner, plan.id])
  const canRequest = plan.isAccepting && !full && !isOwner && !viewerBlocked
  const { deliveryDays, imageCount } = plan

  const report = async () => {
    const reason = window.prompt(tl`通報の理由を書いてください`)
    if (!reason) return
    try {
      await requestsPost({ op: "report-plan", id: plan.id, reason })
      toast.success(tl`通報しました。運営が確認します`)
    } catch (error) {
      toast.error(requestErrorMessage(error, i18n))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 pt-4 pb-40 md:px-6 md:pb-12">
      <Link
        to="/requests"
        className="flex w-fit items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        {tl`プランを探す`}
      </Link>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1.1fr_1fr]">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
            {images[imageIndex] ? (
              <img
                src={images[imageIndex]}
                alt=""
                className="size-full object-contain"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <Images className="size-10 text-muted-foreground opacity-40" />
              </div>
            )}
          </div>
          {plan.sampleImageUrls.length === 0 && images.length > 0 && (
            <p className="text-muted-foreground text-xs">
              {tl`見本の画像がないため、クリエイターの投稿作品を表示しています`}
            </p>
          )}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((url, i) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  className={cn(
                    "size-16 shrink-0 overflow-hidden rounded-xl border-2",
                    i === imageIndex
                      ? "border-foreground"
                      : "border-transparent opacity-70",
                  )}
                >
                  <img src={url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-muted px-3 py-1 font-bold text-xs">
              {planCategoryLabel(plan.category, i18n)}
            </span>
            {plan.allowsR18 && (
              <span className="rounded-full bg-rose-500 px-2.5 py-1 font-bold text-white text-xs">
                {tl`R18可`}
              </span>
            )}
            {plan.premiumOnly && (
              <span className="rounded-full bg-fuchsia-600 px-2.5 py-1 font-bold text-white text-xs">
                {tl`プレミアムコインのみ`}
              </span>
            )}
            {plan.status === "HIDDEN" && (
              <span className="rounded-full bg-foreground px-2.5 py-1 font-bold text-background text-xs">
                {tl({ message: `非公開`, context: "Hidden" })}
              </span>
            )}
          </div>
          <h1 className="font-bold text-xl leading-snug md:text-2xl">
            <AutoTranslatedInline text={plan.title} />
          </h1>
          <RequestUserChip user={creator} size="md" />
          <CoinPrice coins={plan.priceCoins} className="text-3xl" />

          <dl className="grid grid-cols-2 gap-2 text-sm">
            <Spec
              icon={<CalendarClock className="size-4" />}
              label={tl({ message: `納期`, context: "Delivery" })}
              value={tl`${plural(deliveryDays, { other: `承諾から ${deliveryDays} 日` })}`}
            />
            <Spec
              icon={<Images className="size-4" />}
              label={tl({ message: `枚数`, context: "Images" })}
              value={tl`${plural(imageCount, { other: `${imageCount} 枚` })}`}
            />
            <Spec
              icon={<RefreshCcw className="size-4" />}
              label={tl`修正`}
              value={tl`${plan.revisionCount} 回まで`}
            />
            <Spec
              icon={<Users className="size-4" />}
              label={tl({ message: `受付`, context: "Slots" })}
              value={
                plan.isAccepting
                  ? tl`${plan.activeCount ?? 0} / ${plan.maxActive} 件`
                  : tl`停止中`
              }
            />
          </dl>

          <div className="hidden md:block">
            <RequestActions
              planId={plan.id}
              canRequest={canRequest}
              isOwner={isOwner}
              full={full}
              isAccepting={plan.isAccepting}
              blocked={viewerBlocked}
            />
          </div>

          <section className="rounded-2xl bg-muted/50 p-4">
            <h2 className="mb-2 font-bold text-sm">{tl`プランの内容`}</h2>
            <AutoTranslatedText
              text={plan.description}
              className="whitespace-pre-wrap break-words text-sm leading-relaxed"
              toggleClassName="mt-2"
            />
          </section>

          {(showcase.length > 0 || showcaseR18Count > 0) && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-sm">
                  {tl`このプランの実績（${showcaseCount + showcaseR18Count}）`}
                </h2>
                {showcaseCount > showcase.length && (
                  <Link
                    to={`/requests/showcase?planId=${plan.id}`}
                    className="flex items-center text-muted-foreground text-sm hover:text-foreground"
                  >
                    {tl`すべて見る`}
                    <ChevronRight className="size-4" />
                  </Link>
                )}
              </div>
              {showcase.length > 0 && (
                <RequestShowcaseGrid items={showcase} users={users} />
              )}
              <RequestShowcaseR18Section
                count={showcaseR18Count}
                planId={plan.id}
                users={users}
              />
            </section>
          )}

          <section className="flex flex-col gap-1.5 rounded-2xl border p-4 text-muted-foreground text-xs">
            <p className="flex items-center gap-1.5 font-bold text-foreground text-sm">
              <ShieldCheck className="size-4" />
              {tl`安心のしくみ`}
            </p>
            <p>
              {tl`・コインは申し込みのときに預かり、取引が完了するまでクリエイターには渡りません。`}
            </p>
            <p>
              {tl`・お断り・3 日以内に返事がない・納期を過ぎたときは、コインが全額戻ります。`}
            </p>
            <p>{tl`・納品から 7 日たつと自動で受け取り完了になります。`}</p>
            <Link to="/requests/terms" className="w-fit underline">
              {tl`有料リクエスト規約`}
            </Link>
          </section>

          {!isOwner && auth.isLoggedIn && (
            <PlanModeratorDelete planId={plan.id} />
          )}

          {!isOwner && auth.isLoggedIn && (
            <button
              type="button"
              onClick={report}
              className="flex w-fit items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
            >
              <Flag className="size-3.5" />
              {tl`このプランを通報`}
            </button>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[var(--aip-tabbar-h,0px)] z-30 border-t bg-background/95 px-3 py-2.5 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <CoinPrice coins={plan.priceCoins} className="text-xl" />
          <div className="flex-1">
            <RequestActions
              planId={plan.id}
              canRequest={canRequest}
              isOwner={isOwner}
              full={full}
              isAccepting={plan.isAccepting}
              blocked={viewerBlocked}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

const planViewerQuery = graphql(`
  query RequestPlanViewer {
    viewer {
      id
      isModerator
    }
  }
`)

/**
 * 運営（モデレーター）だけに出す: 理由を付けてプランを削除する。理由は作者への通知にそのまま載る。
 * 進行中の依頼はそのまま続く。戻すときは /admin/requests の「プラン」から
 */
function PlanModeratorDelete(props: { planId: string }) {
  const { i18n } = useLingui()
  const navigate = useNavigate()
  const { data } = useQuery(planViewerQuery)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  if (!data?.viewer?.isModerator) return null

  const submit = async () => {
    const text = reason.trim()
    if (!text) return toast.error("理由を書いてください")
    if (!window.confirm("このプランを削除して、作者に理由を通知しますか？"))
      return
    setBusy(true)
    try {
      await requestsPost({ op: "delete-plan", id: props.planId, reason: text })
      toast.success("プランを削除して作者に通知しました")
      navigate("/requests")
    } catch (error) {
      toast.error(requestErrorMessage(error, i18n))
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-fit items-center gap-1 text-rose-600 text-xs hover:underline"
      >
        <Trash2 className="size-3.5" />
        運営としてこのプランを削除
      </button>
    )
  }
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-rose-300 p-3 text-sm dark:border-rose-900">
      <p className="font-bold text-rose-600">運営としてプランを削除</p>
      <p className="text-muted-foreground text-xs">
        理由は作者への通知にそのまま載ります。進行中の依頼は続きます。管理画面（有料リクエスト
        → プラン）から戻せます。
      </p>
      <Textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        placeholder="例: 他の方の作品を見本の画像に使っているため"
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={busy || !reason.trim()}
          onClick={submit}
        >
          削除して作者に通知
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          やめる
        </Button>
      </div>
    </section>
  )
}

function Spec(props: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border px-3 py-2">
      <span className="text-muted-foreground">{props.icon}</span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted-foreground">{props.label}</dt>
        <dd className="truncate font-bold">{props.value}</dd>
      </div>
    </div>
  )
}

function RequestActions(props: {
  planId: string
  canRequest: boolean
  isOwner: boolean
  full: boolean
  isAccepting: boolean
  blocked?: boolean
}) {
  const { t } = useLingui()
  if (props.isOwner) {
    return (
      <Button
        asChild
        variant="secondary"
        className="h-12 w-full rounded-full font-bold"
      >
        <Link to={`/requests/my-plans?edit=${props.planId}`}>
          <Pencil className="mr-1 size-4" />
          {t`プランを編集する`}
        </Link>
      </Button>
    )
  }
  if (!props.canRequest) {
    return (
      <Button disabled className="h-12 w-full rounded-full font-bold">
        {props.blocked
          ? t`ブロックしているため依頼できません`
          : props.full
            ? t({
                message: `受付上限に達しています`,
                context: "No slots available",
              })
            : t({ message: `受付停止中`, context: "Not accepting requests" })}
      </Button>
    )
  }
  return (
    <Button asChild className="h-12 w-full rounded-full font-bold text-base">
      <Link to={`/requests/new?plan=${props.planId}`}>
        {t`このプランで依頼する`}
      </Link>
    </Button>
  )
}
