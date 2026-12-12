import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { Loader2Icon } from "lucide-react"
import { useCallback, useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  type MarketManualPayoutAdminRequest,
  type MarketProduct,
  type MarketUsers,
  formatMarketDate,
  marketErrorMessage,
  marketGet,
  marketPost,
} from "~/lib/market/market-api"
import { toMarketUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

export const meta: MetaFunction = () => [
  { title: "マーケットの管理 - Aipictors" },
  { name: "robots", content: "noindex" },
]

const BANK_LABELS: Record<string, string> = {
  taxKind: "区分",
  legalName: "氏名",
  legalNameKana: "フリガナ",
  birthDate: "生年月日",
  postalCode: "郵便番号",
  address: "住所",
  phone: "電話",
  bankName: "銀行",
  bankCode: "銀行コード",
  branchName: "支店",
  branchCode: "支店コード",
  accountType: "種類",
  accountNumber: "口座番号",
  accountHolderKana: "名義",
}

function PayoutRequests() {
  const { i18n } = useLingui()
  const [status, setStatus] = useState("REQUESTED")
  const [data, setData] = useState<{
    requests: MarketManualPayoutAdminRequest[]
    users: MarketUsers
  } | null>(null)

  const load = useCallback(() => {
    setData(null)
    marketGet<{
      requests: MarketManualPayoutAdminRequest[]
      users: MarketUsers
    }>({ op: "admin-manual-payouts", status })
      .then(setData)
      .catch((error) => toast.error(marketErrorMessage(error, i18n)))
  }, [status, i18n])
  useEffect(load, [load])

  const act = async (id: string, action: "paid" | "reject") => {
    const note =
      action === "reject"
        ? window.prompt("差し戻しの理由（出品者に表示）")
        : (window.prompt("メモ（任意。振込日など）") ?? "")
    if (action === "reject" && !note) return
    try {
      await marketPost({ op: "admin-manual-payout", id, action, note })
      toast.success(action === "paid" ? "振込済みにしました" : "差し戻しました")
      load()
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {["REQUESTED", "PAID", "REJECTED", "ALL"].map((value) => (
          <Button
            key={value}
            size="sm"
            variant={status === value ? "default" : "outline"}
            onClick={() => setStatus(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {!data ? (
        <Loader2Icon className="size-5 animate-spin" />
      ) : data.requests.length === 0 ? (
        <p className="text-muted-foreground text-sm">なし</p>
      ) : (
        data.requests.map((r) => (
          <div key={r.id} className="space-y-2 rounded-lg border p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                #{r.id} {data.users[r.userId]?.name ?? ""}（{r.userId}）・
                {formatMarketDate(r.createdAt)}・{r.status}
              </p>
              <p>
                報酬 ¥{r.grossYen.toLocaleString()} − 源泉 ¥
                {r.withholdingYen.toLocaleString()} − 手数料 ¥
                {r.feeYen.toLocaleString()} ={" "}
                <span className="font-bold">
                  振込 ¥{r.netYen.toLocaleString()}
                </span>
              </p>
            </div>
            {r.bank ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 rounded bg-muted p-3 text-xs">
                {Object.entries(BANK_LABELS).map(([key, label]) => (
                  <div key={key} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="select-all">{r.bank?.[key] ?? ""}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-destructive text-xs">
                口座を読めませんでした（鍵の設定を確認）
              </p>
            )}
            {r.note && (
              <p className="text-muted-foreground text-xs">メモ: {r.note}</p>
            )}
            {r.status === "REQUESTED" && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => act(r.id, "paid")}>
                  振り込んだ
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => act(r.id, "reject")}
                >
                  差し戻す
                </Button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  )
}

function ReportedProducts() {
  const { i18n } = useLingui()
  const [status, setStatus] = useState("reported")
  const [data, setData] = useState<{
    products: MarketProduct[]
    users: MarketUsers
  } | null>(null)
  const load = useCallback(() => {
    setData(null)
    marketGet<{ products: MarketProduct[]; users: MarketUsers }>({
      op: "admin-products",
      status,
    })
      .then(setData)
      .catch((error) => toast.error(marketErrorMessage(error, i18n)))
  }, [status, i18n])
  useEffect(load, [load])

  const setProductStatus = async (id: string, next: string) => {
    try {
      await marketPost({ op: "admin-product-status", id, status: next })
      load()
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {["reported", "ACTIVE", "HIDDEN", "BANNED"].map((value) => (
          <Button
            key={value}
            size="sm"
            variant={status === value ? "default" : "outline"}
            onClick={() => setStatus(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      {!data ? (
        <Loader2Icon className="size-5 animate-spin" />
      ) : (
        <ul className="divide-y text-sm">
          {data.products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-2">
              {p.coverUrl && (
                <img
                  src={p.coverUrl}
                  alt=""
                  className="size-14 rounded object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <a
                  href={toMarketUrl(`/products/${p.id}`)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold hover:underline"
                >
                  {p.title}
                </a>
                <p className="text-muted-foreground text-xs">
                  {data.users[p.userId]?.name ?? p.userId}・{p.rating}・
                  {p.status}・通報 {p.reportCount ?? 0}・売上 {p.salesCount}
                </p>
              </div>
              <div className="flex gap-1">
                {p.status !== "BANNED" && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setProductStatus(p.id, "BANNED")}
                  >
                    停止
                  </Button>
                )}
                {p.status !== "ACTIVE" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setProductStatus(p.id, "ACTIVE")}
                  >
                    販売に戻す
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** マーケットの運営画面（R-18 の振込申請の処理・通報された商品）。運営だけ */
export default function MarketAdminPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const [tab, setTab] = useState<"payouts" | "products">("payouts")
  if (!auth.isLoggedIn) {
    return <p className="p-8 text-center">{t`ログインしてください`}</p>
  }
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <h1 className="font-bold text-xl">マーケットの管理</h1>
      <div className="flex gap-2 border-b">
        {(
          [
            ["payouts", "R-18 の振込申請"],
            ["products", "商品・通報"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              "border-b-2 px-3 py-2 font-bold text-sm",
              tab === value
                ? "border-primary"
                : "border-transparent text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "payouts" ? <PayoutRequests /> : <ReportedProducts />}
    </div>
  )
}
